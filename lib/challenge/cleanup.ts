import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function clearExpiredProofs(completionId?: string) {
  const db = createAdminClient();
  const deadline = Date.now() + 45_000;
  do {
    let query = db
      .from("daily_challenge_completions")
      .select("id,user_id,challenge_date,proof_media_path,verification_status")
      .not("proof_media_path", "is", null)
      .lte("proof_expires_at", new Date().toISOString())
      .order("proof_expires_at")
      .limit(100);
    if (completionId) query = query.eq("id", completionId);
    const { data, error } = await query;
    if (error) throw error;
    if (!data.length) return true;
    for (const row of data) {
      if (
        !row.proof_media_path.startsWith(
          `${row.user_id}/${row.challenge_date}-`,
        ) ||
        !/^[\da-f-]{36}\/\d{4}-\d{2}-\d{2}-[\da-f-]{36}\.(webm|mp4|mov)$/.test(
          row.proof_media_path,
        )
      )
        throw Error("Invalid challenge proof path");
    }
    const deleted = await db.storage
      .from("challenge-proofs")
      .remove(data.map((row) => row.proof_media_path));
    if (deleted.error) throw deleted.error;
    for (const status of new Set(data.map((r) => r.verification_status))) {
      const paths = data
        .filter((r) => r.verification_status === status)
        .map((r) => r.proof_media_path);
      const update = await db
        .from("daily_challenge_completions")
        .update({
          proof_deleted_at: new Date().toISOString(),
          proof_media_path: null,
          ...(["proof_submitted", "pending_proof"].includes(status)
            ? { verification_status: "expired_unreviewed" }
            : {}),
        })
        .in("proof_media_path", paths)
        .eq("verification_status", status);
      if (update.error) throw update.error;
    }
    if (data.length < 100) return true;
  } while (Date.now() < deadline);
  return false;
}
