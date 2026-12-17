import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CoachHeader } from "@/components/coach/coach-header";
import { Catalog } from "@/components/challenge/catalog";
import { ManageForm } from "@/components/challenge/manage-form";
import {
  box,
  field,
  type Task,
  type Schedule,
  type Player,
} from "@/lib/challenge/model";
export const metadata = { title: "ניהול אתגר | STATIC LAB" };
type Person = Player & {
  user_id: string;
  name: string;
  total: number;
  monthly: number;
};
type Check = {
  id: string;
  user_id: string;
  challenge_id: string;
  challenge_date: string;
  anomaly_flags: string[];
  proof_media_path: string | null;
  proof_expires_at: string;
  verification_status: string;
  target_used: number | null;
  logged_value: number | null;
};
const flags: Record<string, string> = {
  fast_completion: "דיווח סמוך לסיום הטיימר",
  late_night_rush: "דיווח מהיר בסוף היום ברצף",
  sudden_rep_jump: "עלייה ביחס לדיווחים קודמים",
  consistent_max_cap: "חמישה דיווחים בתקרה",
};
const actions: Record<string, string> = {
  points_edit: "עדכון נקודות",
  hearts_edit: "עדכון לבבות",
  rep_edit: "תיקון דיווח",
  manual_reinstate: "חזרה ידנית",
  proof_approved: "אישור סרטון",
  proof_rejected: "דחיית סרטון",
  challenge_edit: "עריכת משימה",
  settings_edit: "עדכון הגדרות",
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; user?: string }>;
}) {
  const p = await requireCoach(),
    db = await createClient(),
    { data, error } = await db.rpc("activation_coach_view");
  if (error) throw Error("לא ניתן לטעון את ניהול האתגר");
  const people: Person[] = data.players ?? [],
    checks: Check[] = data.checks ?? [],
    tasks: Task[] = data.tasks ?? [],
    schedule: Schedule[] = data.schedule ?? [],
    settings = data.settings,
    today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jerusalem",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  const name = (id: string) =>
    people.find((p) => p.user_id === id)?.name ?? "מתאמן";
  const queue = await Promise.all(
    checks
      .filter(
        (c) =>
          c.verification_status === "proof_submitted" &&
          c.proof_media_path &&
          Date.parse(c.proof_expires_at) > Date.now(),
      )
      .map(async (c) => ({
        ...c,
        url: (
          await db.storage
            .from("challenge-proofs")
            .createSignedUrl(
              c.proof_media_path!,
              Math.max(
                1,
                Math.min(
                  300,
                  Math.floor(
                    (Date.parse(c.proof_expires_at) - Date.now()) / 1000,
                  ),
                ),
              ),
            )
        ).data?.signedUrl,
      })),
  );
  const filter = await searchParams;
  const logs =
    filter.date &&
    people.some((p) => p.user_id === filter.user) &&
    /^\d{4}-\d\d-\d\d$/.test(filter.date)
      ? ((
          await db
            .from("daily_challenge_completions")
            .select(
              "id,user_id,challenge_id,challenge_date,target_used,logged_value",
            )
            .eq("challenge_date", filter.date)
            .eq("user_id", filter.user!)
        ).data ?? [])
      : checks;
  return (
    <>
      <CoachHeader fullName={p.full_name} />
      <main
        dir="rtl"
        className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8"
      >
        <header>
          <p className="font-semibold text-primary">
            אזור המאמן · אקטיביישן יומי
          </p>
          <h1 className="text-3xl font-black">ניהול אתגר</h1>
        </header>
        <section className={box}>
          <h2 className="text-xl font-bold">מעקב מתאמנים</h2>
          {!people.length && <p>עדיין אין מתאמנים פעילים.</p>}
          {people.map((p) => (
            <details key={p.user_id} className="border-b py-3">
              <summary>
                <strong>{p.name}</strong> ·{" "}
                {p.status === "active"
                  ? "פעיל"
                  : `בסבב חזרה ${p.recovery_streak}/4`}{" "}
                · {p.hearts}/4 לבבות · {p.monthly} נק׳ החודש · {p.total} סה״כ ·
                דיווח אחרון: {p.last_completed_date ?? "—"}
              </summary>
              <Link
                className="text-primary underline"
                href={`/coach/trainees/${p.user_id}`}
              >
                סרטוני האימון האחרונים
              </Link>
              {checks
                .filter(
                  (c) => c.user_id === p.user_id && c.anomaly_flags.length > 0,
                )
                .map((c) => (
                  <p key={c.id} className="text-amber-400">
                    {c.challenge_date} ·{" "}
                    {c.anomaly_flags.map((f) => flags[f]).join(" · ")}
                  </p>
                ))}
              <ManageForm op="points" id={p.user_id} label="שמירת שינוי" reason>
                <label>
                  פעולה
                  <select name="op" className={field}>
                    <option value="points">הוספה או הפחתה</option>
                    <option value="total">קביעת סך נקודות</option>
                    <option value="hearts">קביעת לבבות (0–4)</option>
                  </select>
                </label>
                <label>
                  ערך
                  <input
                    name="value"
                    required
                    type="number"
                    className={field}
                  />
                </label>
              </ManageForm>
              <ManageForm
                op="reinstate"
                id={p.user_id}
                label="החזר למשחק ידנית"
                reason
              />
            </details>
          ))}
        </section>
        <section className={box}>
          <h2 className="text-xl font-bold">סרטונים לאימות · {queue.length}</h2>
          {!queue.length && <p>אין סרטונים הממתינים לבדיקה.</p>}
          {queue.map((c) => (
            <article className="border-b py-4" key={c.id}>
              <strong>
                {name(c.user_id)} · {c.challenge_date}
              </strong>
              <p>
                נמחק אוטומטית בעוד{" "}
                {Math.ceil(
                  (Date.parse(c.proof_expires_at) - Date.now()) / 3600000,
                )}{" "}
                שעות
              </p>
              {c.url ? (
                <video
                  preload="none"
                  className="max-h-72 max-w-full"
                  src={c.url}
                  controls
                  playsInline
                />
              ) : (
                <p>לא ניתן לטעון את הסרטון. רעננו את הדף.</p>
              )}
              <ManageForm op="approve" id={c.id} label="אשר ומחק סרטון" />
              <ManageForm op="reject" id={c.id} label="דחה ואפס נקודות">
                <label>
                  <input name="deduct" type="checkbox" value="true" /> הפחת גם
                  לב אחד
                </label>
                <label>
                  סיבה
                  <input
                    name="reason"
                    className={field}
                    required
                    maxLength={500}
                  />
                </label>
              </ManageForm>
            </article>
          ))}
        </section>
        <details className={box}>
          <summary className="font-bold">תיקון דיווחים</summary>
          <form className="flex flex-wrap gap-2 py-4">
            <label>
              תאריך
              <input
                className={field}
                name="date"
                type="date"
                required
                defaultValue={filter.date}
              />
            </label>
            <label>
              מתאמן
              <select className={field} name="user" defaultValue={filter.user}>
                {people.map((p) => (
                  <option key={p.user_id} value={p.user_id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button>חיפוש דיווח</button>
          </form>
          {logs
            .filter((c) => c.target_used != null)
            .map((c) => (
              <ManageForm
                key={c.id}
                id={c.id}
                op="reps"
                label="תיקון דיווח"
                reason
              >
                <label>
                  {name(c.user_id)} · {c.challenge_date} ·{" "}
                  {tasks.find((t) => t.id === c.challenge_id)?.title_he}
                  <input
                    className={field}
                    name="value"
                    type="number"
                    min={0}
                    max={100000}
                    required
                    defaultValue={c.logged_value ?? 0}
                  />
                </label>
              </ManageForm>
            ))}
        </details>
        <Catalog tasks={tasks} schedule={schedule} today={today} />
        <details className={box}>
          <summary className="font-bold">הגדרות המשחק</summary>
          <ManageForm op="settings" label="שמירת הגדרות" reason>
            <label>
              הסתברות לאימות (0–1)
              <input
                className={field}
                name="probability"
                type="number"
                step="0.01"
                min="0"
                max="1"
                required
                defaultValue={settings.spot_check_probability}
              />
            </label>
            <label>
              לבבות בחזרה
              <input
                className={field}
                name="hearts"
                type="number"
                min="1"
                max="4"
                required
                defaultValue={settings.hearts_on_recovery}
              />
            </label>
            <label>
              שמירת סרטון בשעות
              <input
                className={field}
                name="hours"
                type="number"
                min="1"
                max="48"
                required
                defaultValue={settings.proof_retention_hours}
              />
            </label>
            <label>
              תחילת המשחק
              <input
                className={field}
                name="start"
                type="date"
                required
                defaultValue={settings.game_start_date}
              />
            </label>
          </ManageForm>
        </details>
        <details className={box}>
          <summary className="font-bold">יומן שינויים</summary>
          {(data.logs ?? []).map(
            (l: {
              id: string;
              created_at: string;
              action_type: string;
              reason_he: string;
              target_user_id: string;
            }) => (
              <p key={l.id} className="py-2">
                {new Date(l.created_at).toLocaleString("he-IL", {
                  timeZone: "Asia/Jerusalem",
                })}{" "}
                · {actions[l.action_type]}{" "}
                {l.target_user_id && name(l.target_user_id)} · {l.reason_he}
              </p>
            ),
          )}
        </details>
      </main>
    </>
  );
}
