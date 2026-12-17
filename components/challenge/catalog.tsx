"use client";
import { useState } from "react";
import { ManageForm } from "./manage-form";
import {
  field,
  box,
  categories,
  dateLabel,
  type Task,
  type Schedule,
} from "@/lib/challenge/model";
export function Catalog({
  tasks,
  schedule,
  today,
}: {
  tasks: Task[];
  schedule: Schedule[];
  today: string;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const visible = tasks.filter(t => `${t.title_he} ${categories[t.category]}`.includes(query.trim()));
  return (
    <>
      <section className={box}>
        <h2 className="text-xl font-bold">השבוע הקרוב</h2>
        {schedule.map((s) => (
          <details key={s.challenge_date} className="border-b py-3">
            <summary>
              {s.challenge_date === today ? "היום · " : ""}{dateLabel(s.challenge_date)} ·{" "}
              {tasks.find((t) => t.id === s.challenge_id)?.title_he}
            </summary>
            {s.challenge_date > today ? (
              <ManageForm op="schedule" label="החלפת משימה">
                <input type="hidden" name="date" value={s.challenge_date} />
                <label>
                  משימה חדשה
                  <select
                    className={field}
                    name="key"
                    defaultValue={s.challenge_id}
                  >
                    {tasks
                      .filter((t) => t.is_active)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title_he}
                        </option>
                      ))}
                  </select>
                </label>
              </ManageForm>
            ) : (
              <p>השיבוץ של היום נעול</p>
            )}
          </details>
        ))}
      </section>
      <section className={box}>
        <h2 className="text-xl font-bold">מאגר המשימות · {tasks.length}</h2>
        <details className="py-3">
          <summary>הוספת משימה</summary>
          <Editor />
        </details>
        <label className="block pb-3">חיפוש לפי שם משימה או קטגוריה<input type="search" className={field} value={query} onChange={e => setQuery(e.target.value)} /></label>
        {!visible.length && <p role="status">לא נמצאו משימות מתאימות.</p>}
        <div className="max-h-[32rem] overflow-y-auto">{visible.map(t => (
          <div key={t.id} className="border-t py-2">
            <button type="button" className="w-full py-1 text-start font-semibold" aria-expanded={selected === t.id} onClick={() => setSelected(selected === t.id ? null : t.id)}>
              {t.title_he} · {categories[t.category]}{!t.is_active ? " · לא פעילה" : ""}
            </button>
            {selected === t.id && <Editor task={t} />}
          </div>
        ))}</div>
      </section>
    </>
  );
}
function Editor({ task: t }: { task?: Task }) {
  return (
    <ManageForm op="task" id={t?.id} label="שמירת משימה">
      <label>
        שם
        <input
          className={field}
          name="title"
          defaultValue={t?.title_he}
          required
          maxLength={120}
        />
      </label>
      <label>
        הנחיות
        <textarea
          className={field}
          name="description"
          defaultValue={t?.description_he}
          required
          maxLength={2000}
        />
      </label>
      <label>
        קטגוריה
        <select className={field} name="category" defaultValue={t?.category}>
          {Object.entries(categories).map(([k, v]) => (
            <option value={k} key={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        סוג דיווח
        <select className={field} name="mode" defaultValue={t?.input_mode}>
          <option value="done">ביצוע</option>
          <option value="reps">חזרות</option>
          <option value="seconds">שניות</option>
        </select>
      </label>
      {(
        [
          ["target", "יעד בסיס", t?.target_for_15_pts, 1, 600],
          ["cap", "תקרת בטיחות", t?.safety_cap, 1, 600],
          [
            "seconds",
            "זמן מינימלי בשניות",
            t?.min_duration_seconds ?? 30,
            1,
            600,
          ],
          ["step", "תוספת ליעד", t?.progression_step ?? 1, 0, 30],
          [
            "interval",
            "מרווח התקדמות בימים",
            t?.progression_interval_days ?? 14,
            1,
            365,
          ],
        ] as const
      ).map(([k, l, v, min, max]) => (
        <label key={k}>
          {l}
          <input
            className={field}
            name={k}
            type="number"
            min={min}
            max={max}
            defaultValue={v ?? ""}
          />
        </label>
      ))}
      <label>
        חלופה קלה
        <input
          className={field}
          name="alternative"
          defaultValue={t?.easy_alternative_he ?? ""}
        />
      </label>
      <label>
        ציוד
        <input
          className={field}
          name="equipment"
          defaultValue={t?.equipment_he ?? ""}
        />
      </label>
      <label>
        <input
          type="checkbox"
          name="active"
          defaultChecked={t?.is_active ?? true}
        />{" "}
        פעילה
      </label>
    </ManageForm>
  );
}
