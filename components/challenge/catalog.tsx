"use client";
import { useState } from "react";
import { ManageForm } from "./manage-form";
import { field, box, categories, dateLabel, type Task, type Schedule } from "@/lib/challenge/model";

export function Catalog({ tasks, schedule, today }: { tasks: Task[]; schedule: Schedule[]; today: string }) {
  const [query, setQuery] = useState("");
  const active = tasks.filter(task => task.is_active);
  const visible = active.filter(task => `${task.title_he} ${categories[task.category]}`.includes(query.trim()));
  return <>
    <section className={box}>
      <h2 className="text-xl font-bold">השבוע הקרוב</h2>
      {schedule.map(day => <details key={day.challenge_date} className="border-b py-3">
        <summary>{day.challenge_date === today ? "היום · " : ""}{dateLabel(day.challenge_date)} · {tasks.find(task => task.id === day.challenge_id)?.title_he}</summary>
        {day.challenge_date > today ? <ManageForm op="schedule" label="החלפת משימה">
          <input type="hidden" name="date" value={day.challenge_date} />
          <label>משימה חדשה<select className={field} name="key" defaultValue={day.challenge_id}>
            {active.map(task => <option key={task.id} value={task.id}>{task.title_he}</option>)}
          </select></label>
        </ManageForm> : <p>השיבוץ של היום נעול</p>}
      </details>)}
    </section>
    <section className={box}>
      <h2 className="text-xl font-bold">מאגר המשימות · {active.length}</h2>
      <label className="block py-3">חיפוש לפי שם משימה או קטגוריה<input type="search" className={field} value={query} onChange={event => setQuery(event.target.value)} /></label>
      {!visible.length && <p role="status">לא נמצאו משימות מתאימות.</p>}
      <div className="max-h-[32rem] overflow-y-auto">{visible.map(task => <details key={task.id} className="border-t py-2">
        <summary className="font-semibold">{task.title_he} · {categories[task.category]}</summary>
        <p>{task.description_he}</p>
        <p>יעד ל־15 נקודות: {task.target_for_15_pts} {task.input_mode === 'seconds' ? 'שניות' : 'חזרות'} · תקרת בטיחות: {task.safety_cap}</p>
        <p>זמן מינימלי: {task.min_duration_seconds} שניות</p>
        <p>חלופה קלה: {task.easy_alternative_he}</p>
      </details>)}</div>
    </section>
  </>;
}
