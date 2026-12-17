"use server";
import { createClient } from "@/lib/supabase/server";
import { requireCoach, requireTrainee } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { clearExpiredProofs } from "./cleanup";
const safeError = (s: string) =>
  /^[\u0590-\u05ff\s]+$/.test(s)
    ? s
    : "הפעולה לא הושלמה. בדקו את הערכים ונסו שוב.";
export async function playerAction(
  op: "start" | "submit" | "privacy",
  value: number | null = null,
  note = "",
) {
  await requireTrainee();
  const db = await createClient();
  if (!["start", "submit", "privacy"].includes(op)) return "פעולה לא מוכרת";
  const { error } =
    op === "start"
      ? await db.rpc("activation_start")
      : op === "submit"
        ? await db.rpc("activation_submit", { v: value, n: note })
        : await db.rpc("activation_privacy", { hidden: value === 1 });
  if (error) return safeError(error.message);
  revalidatePath("/dashboard/challenge");
  return "";
}
export async function coachAction(
  op: string,
  id: string | null,
  fields: Record<string, unknown>,
  reason: string,
) {
  await requireCoach();
  const db = await createClient();
  const { error } = await db.rpc("activation_manage", {
    op,
    key: id,
    payload: fields,
    reason,
  });
  if (error) return safeError(error.message);
  let warning = "";
  if (id && ["approve", "reject"].includes(op)) {
    try {
      await clearExpiredProofs(id);
    } catch {
      warning = "ההחלטה נשמרה. המחיקה תושלם בניקוי האוטומטי.";
    }
  }
  revalidatePath("/coach/challenge");
  return warning;
}
