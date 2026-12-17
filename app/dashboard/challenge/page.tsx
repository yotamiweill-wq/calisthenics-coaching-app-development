import { requireTrainee } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TraineeHeader } from "@/components/trainee/trainee-header";
import { DailyGame } from "@/components/challenge/daily-game";
import type { History } from "@/lib/challenge/model";
export const metadata = { title: "אתגר יומי | STATIC LAB" };
export default async function Page() {
  const p = await requireTrainee(),
    db = await createClient();
  const { data: day, error } = await db
    .rpc("get_or_assign_today_challenge")
    .single<{
      challenge_date: string;
      challenge_id: string;
      effective_target_for_15: number | null;
      cycle_number: number;
    }>();
  const header = <TraineeHeader fullName={p.full_name} />;
  if (error || !day)
    return (
      <>
        {header}
        <main className="mx-auto max-w-3xl p-6">
          <h1 className="text-3xl font-black">אתגר יומי</h1>
          <p>
            {error?.message === "האתגר עוד לא התחיל"
              ? error.message
              : "האתגר אינו זמין כרגע."}
          </p>
        </main>
      </>
    );
  const [t, s, g, b] = await Promise.all([
    db.from("daily_challenges").select("*").eq("id", day.challenge_id).single(),
    db
      .from("daily_challenge_sessions")
      .select("started_at,required_seconds")
      .eq("user_id", p.id)
      .eq("challenge_date", day.challenge_date)
      .maybeSingle(),
    db.from("user_challenge_state").select("*").eq("user_id", p.id).single(),
    db.rpc("activation_board"),
  ]);
  if (t.error || s.error || g.error || b.error)
    throw Error("לא ניתן לטעון את האתגר");
  let total = g.data.bonus_points_adjustment,
    monthly = 0;
  const history: History[] = [];
  for (let offset = 0; ; offset += 500) {
    const r = await db
      .from("daily_challenge_completions")
      .select("challenge_date,verification_status,points_awarded")
      .eq("user_id", p.id)
      .order("challenge_date", { ascending: false })
      .range(offset, offset + 499);
    if (r.error) throw Error("לא ניתן לטעון ניקוד");
    for (const c of r.data) {
      total += c.points_awarded;
      if (c.challenge_date.slice(0, 7) === day.challenge_date.slice(0, 7))
        monthly += c.points_awarded;
      if (history.length < 7) history.push(c);
    }
    if (r.data.length < 500) break;
  }
  return (
    <>
      {header}
      <DailyGame
        key={day.challenge_date}
        task={t.data}
        day={day}
        session={s.data}
        state={g.data}
        board={b.data ?? []}
        history={history}
        total={total}
        monthly={monthly}
      />
    </>
  );
}
