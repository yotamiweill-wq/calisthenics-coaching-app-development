import Link from 'next/link'
import { box, field, dateLabel, type Player } from '@/lib/challenge/model'
import { ManageForm } from './manage-form'

export type CoachPlayer = Player & { user_id: string; name: string; monthly: number; total: number }
type Report = { id: string; user_id: string; challenge_date: string; anomaly_flags: string[] }
const signals: Record<string, [string, string]> = {
  fast_completion: ['דיווח מהיר', 'הדיווח נשלח בתוך שלוש שניות משחרור הטיימר במשימת חזרות קשה.'],
  late_night_rush: ['סוף יום', 'דיווחים מהירים סמוך לחצות בכמה ימים רצופים.'],
  sudden_rep_jump: ['עלייה בביצוע', 'הערך המדווח גבוה מפי 1.8 מהממוצע הקודם באותו תרגיל.'],
  consistent_max_cap: ['רצף ניקוד מרבי', 'הושגה תקרת הניקוד בחמש משימות מדידות רצופות לפחות.'],
}

export function CoachOverview({ people, checks }: { people: CoachPlayer[]; checks: Report[] }) {
  return <section className={box} aria-labelledby="roster-title">
    <h2 id="roster-title" className="text-xl font-bold">מעקב מתאמנים</h2>
    <p className="mt-1 text-sm text-muted-foreground">הסימונים נועדו לבדיקה ואינם קובעים שהדיווח שגוי.</p>
    {!people.length ? <p className="py-4">עדיין אין מתאמנים פעילים.</p> : <div className="mt-4 overflow-x-auto">
      <table className="w-full text-start text-sm"><caption className="sr-only">מצב האתגר ופעולות לפי מתאמן</caption>
        <thead><tr className="border-b text-muted-foreground">{['מתאמן','מצב','לבבות','החודש','סה״כ נקודות','דיווח אחרון','סימונים לבדיקה','פעולות'].map(h => <th key={h} scope="col" className="whitespace-nowrap p-2 text-start">{h}</th>)}</tr></thead>
        <tbody>{people.map(p => {
          const reports = checks.filter(c => c.user_id === p.user_id && c.anomaly_flags.length)
          return <tr key={p.user_id} className="border-b align-top last:border-0">
            <th scope="row" className="p-2 text-start">{p.name}</th><td className="p-2">{p.status === 'active' ? 'פעיל' : `בסבב חזרה ${p.recovery_streak}/4`}</td>
            <td className="p-2">{p.hearts}/4</td><td className="p-2">{p.monthly}</td><td className="p-2">{p.total}</td><td className="whitespace-nowrap p-2">{p.last_completed_date ? dateLabel(p.last_completed_date) : 'טרם דווח'}</td>
            <td className="p-2">{!reports.length ? 'ללא סימונים' : Object.entries(signals).map(([key,[label,detail]]) => {
              const dates = reports.filter(r => r.anomaly_flags.includes(key))
              return dates.length > 0 && <details key={key} className="mb-1"><summary className="w-fit cursor-pointer whitespace-nowrap rounded-full bg-amber-400/10 px-2 py-1 text-amber-400">{label} · {dates.length}</summary><p className="py-2">{detail}</p>{dates.map(r => <div key={r.id}>{dateLabel(r.challenge_date)}</div>)}</details>
            })}</td>
            <td className="p-2"><Link href={{pathname:'/coach',query:{trainee:p.user_id}}} className="whitespace-nowrap text-primary underline">סרטוני האימון האחרונים</Link>
              <details className="mt-2"><summary className="cursor-pointer font-semibold">עריכת מצב</summary>
                <ManageForm op="points" id={p.user_id} label="שמירת שינוי" reason><label>פעולה<select name="op" className={field}><option value="points">הוספה או הפחתה</option><option value="total">קביעת סך נקודות</option><option value="hearts">קביעת לבבות (0–4)</option></select></label><label>ערך<input name="value" type="number" required className={field}/></label></ManageForm>
                {p.status !== 'active' && <ManageForm op="reinstate" id={p.user_id} label="החזר למשחק ידנית" reason/>}
              </details></td>
          </tr>
        })}</tbody>
      </table>
    </div>}
  </section>
}
