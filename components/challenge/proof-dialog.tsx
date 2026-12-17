"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { primary, secondary } from "@/lib/challenge/model";
const formats: Record<string, string> = {
  "video/webm": "webm",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
};
export function ProofDialog({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    preview = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    rec = useRef<MediaRecorder | null>(null),
    generation = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    router = useRouter();
  const [clip, setClip] = useState<Blob | null>(null),
    [url, setUrl] = useState(""),
    [phase, setPhase] = useState(""),
    [error, setError] = useState("");
  function stop() {
    clearTimeout(timer.current);
    if (rec.current?.state === "recording") rec.current.stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }
  useEffect(() => {
    dialog.current?.showModal();
    return () => {
      generation.current++;
      stop();
    };
  }, []);
  useEffect(() => {
    if (!clip) {
      setUrl("");
      return;
    }
    const u = URL.createObjectURL(clip);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [clip]);
  async function record() {
    stop();
    const token = ++generation.current;
    setClip(null);
    setError("");
    setPhase("permission");
    try {
      if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      )
        throw Error();
      const media = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "environment",
        },
      });
      if (generation.current !== token) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      if (preview.current) {
        preview.current.srcObject = media;
        void preview.current.play().catch(() => {});
      }
      const mimeType = ["video/webm", "video/mp4"].find((m) =>
        MediaRecorder.isTypeSupported(m),
      );
      if (!mimeType) throw Error();
      const r = new MediaRecorder(media, {
        mimeType,
        videoBitsPerSecond: 500000,
      });
      rec.current = r;
      const chunks: BlobPart[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        if (generation.current !== token) return;
        setClip(new Blob(chunks, { type: mimeType }));
        if (preview.current) preview.current.srcObject = null;
        setPhase("");
      };
      r.start();
      setPhase("recording");
      timer.current = setTimeout(stop, 15000);
    } catch {
      stop();
      if (token === generation.current) {
        setPhase("");
        setError("לא ניתן לפתוח מצלמה. אפשר לצרף סרטון קצר מהמכשיר.");
      }
    }
  }
  async function upload() {
    if (!clip) return;
    const token = generation.current;
    setError("");
    setPhase("upload");
    try {
      const ext = formats[clip.type];
      if (!ext || clip.size > 4194304 || !clip.size)
        throw Error("יש לבחור סרטון עד 4 מ״ב בפורמט נתמך.");
      const db = createClient();
      const path = await db.rpc("activation_reserve", { ext });
      if (path.error) throw Error("לא ניתן להכין העלאה.");
      const saved = await db.storage
        .from("challenge-proofs")
        .upload(path.data, clip, { contentType: clip.type, upsert: false });
      if (
        saved.error &&
        !["409", "400"].includes(
          String("statusCode" in saved.error ? saved.error.statusCode : ""),
        )
      )
        throw Error("ההעלאה נכשלה. נסו שוב.");
      const result = await db.rpc("activation_attach");
      if (result.error) throw Error("הסרטון לא נקלט. נסו שוב לפני סוף היום.");
      router.refresh();
      if (token === generation.current) close();
    } catch (e) {
      if (token === generation.current) {
        setPhase("");
        setError(e instanceof Error ? e.message : "ההעלאה נכשלה");
      }
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-labelledby="proof-title"
      className="fixed inset-0 m-auto w-[min(92vw,30rem)] rounded-xl border bg-card p-6 text-card-foreground backdrop:bg-background/80"
    >
      <div className="flex flex-col gap-4">
        <h2 id="proof-title" className="text-2xl font-black">
          בדיקת אמינות קצרה!
        </h2>
        <p>
          צלם 10–15 שניות מהתרגיל (או מהסט האחרון) כדי לנעול את הנקודות שלך.
          הסרטון נמחק אוטומטית תוך 48 שעות.
        </p>
        <video
          ref={preview}
          src={url || undefined}
          className={
            url || phase === "recording"
              ? "aspect-video w-full rounded-md bg-background"
              : "hidden"
          }
          controls={!!url}
          muted
          playsInline
        />
        <button
          className={secondary}
          disabled={phase === "permission" || phase === "upload"}
          onClick={phase === "recording" ? stop : record}
        >
          {phase === "permission"
            ? "ממתינים להרשאת מצלמה"
            : phase === "recording"
              ? "עצירת צילום"
              : clip
                ? "צילום מחדש"
                : "פתיחת מצלמה"}
        </button>
        <label>
          או בחירת סרטון קצר (עד 4 מ״ב)
          <input
            className="block w-full"
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            capture="environment"
            disabled={!!phase}
            onChange={(e) => {
              setClip(e.target.files?.[0] ?? null);
              setError("");
            }}
          />
        </label>
        <p role="status">
          {error ||
            (phase === "recording"
              ? "הצילום ייעצר אוטומטית לאחר 15 שניות."
              : "")}
        </p>
        <button
          className={primary}
          disabled={!clip || !!phase}
          onClick={upload}
        >
          {phase === "upload" ? "מעלה ומאמת את הסרטון…" : "שליחת הסרטון"}
        </button>
        <button className={secondary} onClick={close}>
          סגירה
        </button>
      </div>
    </dialog>
  );
}
