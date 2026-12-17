export const categories = {
  push: "דחיפה",
  pull: "משיכה",
  dips: "מקבילים",
  core: "ליבה",
  prep: "בסיס סטטי",
  // A day with a completion retains its historical category at cutover.
  basic: "בסיס",
  activation: "אקטיביישן",
  stretch: "מתיחה",
  fun: "אתגר מגניב",
  posture: "יציבה",
};
export type Task = {
  id: string;
  title_he: string;
  description_he: string;
  category: keyof typeof categories;
  input_mode: "done" | "reps" | "seconds";
  target_for_15_pts: number | null;
  safety_cap: number | null;
  progression_step: number;
  progression_interval_days: number;
  min_duration_seconds: number;
  easy_alternative_he: string | null;
  equipment_he: string | null;
  is_active: boolean;
};
export type Schedule = {
  challenge_date: string;
  challenge_id: string;
  effective_target_for_15: number | null;
  cycle_number: number;
};
export type Session = { started_at: string; required_seconds: number };
export type History = {
  challenge_date: string;
  verification_status: string;
  points_awarded: number;
};
export type Player = {
  hearts: number;
  status: string;
  current_streak: number;
  recovery_streak: number;
  leaderboard_opt_out: boolean;
  bonus_points_adjustment: number;
  last_completed_date: string | null;
};
export type Rank = {
  masked_name: string;
  total: number;
  monthly: number;
  streak: number;
  verified: number;
  status: string;
  is_me: boolean;
};
export const box = "rounded-xl border bg-card p-5 text-card-foreground";
export const field =
  "w-full rounded-md border bg-background px-3 py-2 text-foreground";
export const primary =
  "rounded-md bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50";
export const secondary =
  "rounded-md border px-3 py-2 font-semibold disabled:opacity-50";
export const dateLabel = (day: string) =>
  new Intl.DateTimeFormat("he-IL", {
    day: "numeric",
    month: "short",
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(day + "T12:00:00Z"));
