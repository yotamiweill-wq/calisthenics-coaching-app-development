"use client";
import { useEffect, useState, useTransition } from "react";
import { Heart, Flame, Camera } from "lucide-react";
import { playerAction } from "@/lib/challenge/actions";
import {
  box,
  field,
  primary,
  secondary,
  categories,
  dateLabel,
  type Task,
  type Schedule,
  type Session,
  type Player,
  type Rank,
  type History,
} from "@/lib/challenge/model";
import { ProofDialog } from "./proof-dialog";
export function DailyGame({
  task,
  day,
  session,
  state,
  board,
  history,
  total,
  monthly,
}: {
  task: Task;
  day: Schedule;
  session: Session | null;
  state: Player;
  board: Rank[];
  history: History[];
  total: number;
  monthly: number;
}) {
  const [now, clock] = useState(0),
    [value, setValue] = useState(""),
    [note, setNote] = useState(""),
    [message, setMessage] = useState(""),
    [pending, run] = useTransition();
  const today = history.find((h) => h.challenge_date === day.challenge_date),
    needsProof = today?.verification_status === "pending_proof",
    [proof, showProof] = useState(!!needsProof);
  useEffect(() => {
    if (needsProof) showProof(true);
  }, [needsProof]);
  useEffect(() => {
    if (!session || today) return;
    clock(Date.now());
    const id = setInterval(() => clock(Date.now()), 500);
    return () => clearInterval(id);
  }, [session, today]);
  const recovery = state.status === "eliminated",
    target = day.effective_target_for_15,
    unit = task.input_mode === "seconds" ? "שניות" : "חזרות",
    remaining = session
      ? Math.max(
          0,
          Math.ceil(
            (Date.parse(session.started_at) +
              session.required_seconds * 1000 -
              (now || Date.parse(session.started_at))) /
              1000,
          ),
        )
      : 0;
  const act = (op: "start" | "submit" | "privacy", v: number | null = null) =>
    run(async () => {
      try {
        setMessage(await playerAction(op, v, note));
      } catch {
        setMessage("החיבור נכשל. נסו שוב.");
      }
    });
  return (
    <main dir="rtl" className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-8">
      <header>
        <p className="font-semibold text-primary">
          {dateLabel(day.challenge_date)} · סבב {day.cycle_number}
        </p>
        <h1 className="text-3xl font-black">אתגר אקטיביישן יומי</h1>
      </header>
      <section
        aria-label="מצב המשחק"
        className={`${box} flex flex-wrap items-center justify-between gap-4`}
      >
        <span
          className="flex gap-1 text-primary"
          aria-label={`${state.hearts} מתוך 4 לבבות`}
        >
          {Array.from({ length: 4 }, (_, i) => (
            <Heart
              key={i}
              size={20}
              fill={i < state.hearts ? "currentColor" : "none"}
            />
          ))}
        </span>
        <strong>{monthly} נק׳ החודש</strong>
        <span>{total} בסך הכול</span>
        <span className="flex items-center gap-1">
          <Flame size={18} />
          {state.current_streak} ברצף
        </span>
      </section>
      {recovery && (
        <aside className={box}>
          חזרה למשחק: {state.recovery_streak}/4 ימים ברצף · 0 נק׳ בשלב זה
          <progress
            className="block w-full accent-primary"
            max={4}
            value={state.recovery_streak}
          />
        </aside>
      )}
      <section className={`${box} flex flex-col gap-4`}>
        <span className="w-fit rounded-full bg-secondary px-3 py-1 text-secondary-foreground">
          {categories[task.category]}
        </span>
        <h2 className="text-3xl font-black">{task.title_he}</h2>
        <p>{task.description_he}</p>
        {task.equipment_he && <p>ציוד: {task.equipment_he}</p>}
        {task.easy_alternative_he && (
          <details>
            <summary className="cursor-pointer font-bold text-primary">
              חלופה למתחילים
            </summary>
            <p>{task.easy_alternative_he}</p>
          </details>
        )}
        {target && (
          <p>
            יעד יומי:{" "}
            <strong>
              {target} {unit}
            </strong>{" "}
            · תקרת התקדמות: {task.safety_cap}. אין צורך לעבור את היעד.
          </p>
        )}
        {today ? (
          <div className="rounded-lg bg-secondary p-4 text-secondary-foreground">
            <strong>
              {needsProof
                ? "הדיווח נשמר · ממתין לסרטון"
                : `המשימה נרשמה · ${today.points_awarded} נק׳`}
            </strong>
            {needsProof && (
              <button
                className={`${primary} block`}
                onClick={() => showProof(true)}
              >
                הוספת סרטון אימות
              </button>
            )}
          </div>
        ) : !session ? (
          <button
            className={primary}
            disabled={pending}
            onClick={() => act("start")}
          >
            התחל משימה ·{" "}
            {Math.max(
              task.min_duration_seconds,
              task.input_mode === "seconds" ? (target ?? 0) : 0,
            )}{" "}
            שניות
          </button>
        ) : (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              act("submit", target ? Number(value) : null);
            }}
          >
            {target && (
              <>
                <label htmlFor="amount">כמה {unit} ביצעת בפועל?</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={secondary}
                    aria-label="הפחת אחת"
                    onClick={() =>
                      setValue(String(Math.max(0, Number(value) - 1)))
                    }
                  >
                    −
                  </button>
                  <input
                    className={field}
                    id="amount"
                    type="number"
                    min={0}
                    max={100000}
                    required
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                  />
                  <button
                    type="button"
                    className={secondary}
                    aria-label="הוסף אחת"
                    onClick={() =>
                      setValue(String(Math.min(100000, Number(value) + 1)))
                    }
                  >
                    +
                  </button>
                </div>
                <p>
                  {recovery
                    ? 0
                    : Math.min(
                        15,
                        Math.floor((Math.max(0, Number(value)) * 15) / target),
                      )}{" "}
                  / 15 נק׳
                  {Number(value) > target && !recovery
                    ? " · הגעת לתקרה היומית של 15 נק׳! שמור כוח לאימון המלא 💪"
                    : ""}
                </p>
              </>
            )}
            <label>
              הערה אישית (רשות)
              <input
                className={field}
                maxLength={80}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button className={primary} disabled={pending || remaining > 0}>
              {remaining ? `עוד ${remaining} שניות עד לדיווח` : "סיימתי"}
            </button>
          </form>
        )}
      </section>
      <p role="status">{message}</p>
      <section className={box}>
        <h2 className="text-xl font-bold">שבעת הימים האחרונים</h2>
        <ol className="mt-4 flex flex-wrap gap-3">
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date(
                Date.parse(day.challenge_date + "T12:00:00Z") -
                  (6 - i) * 86400000,
              )
                .toISOString()
                .slice(0, 10),
              c = history.find((h) => h.challenge_date === d);
            return (
              <li key={d} className="rounded-lg border p-2 text-sm">
                {dateLabel(d)}
                <strong className="block">
                  {c ? `${c.points_awarded} נק׳` : "—"}
                </strong>
                {c?.verification_status === "verified" && (
                  <span>אומת במצלמה ✓</span>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      <section className={box}>
        <h2 className="text-xl font-bold">טבלת ההתמדה</h2>
        <p className="my-2 text-muted-foreground">
          המטרה היא להשתפר באמת — דיווח לא אמיתי מאפס את הנקודות לאותו יום
        </p>
        <label>
          <input
            type="checkbox"
            checked={!state.leaderboard_opt_out}
            disabled={pending}
            onChange={(e) => act("privacy", e.target.checked ? 0 : 1)}
          />{" "}
          הופע בטבלת המובילים
        </label>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-start">
            <thead>
              <tr>
                {["שם", "החודש", "סה״כ", "רצף", "אימותים", "מצב"].map((x) => (
                  <th className="p-2 text-start" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {board.map((r, i) => (
                <tr
                  key={i}
                  className={
                    r.is_me ? "bg-secondary text-secondary-foreground" : ""
                  }
                >
                  <td className="p-2">
                    {r.masked_name}
                    {r.is_me ? " (אני)" : ""}
                  </td>
                  <td>{r.monthly}</td>
                  <td>{r.total}</td>
                  <td>{r.streak}</td>
                  <td>
                    <Camera size={14} className="inline" /> {r.verified}
                  </td>
                  <td>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {proof && needsProof && <ProofDialog close={() => showProof(false)} />}
    </main>
  );
}
