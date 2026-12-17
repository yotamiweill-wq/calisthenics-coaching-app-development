import { createHash, timingSafeEqual } from "node:crypto";
import { clearExpiredProofs } from "@/lib/challenge/cleanup";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const hash = (s: string) => createHash("sha256").update(s).digest();
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !timingSafeEqual(
      hash(request.headers.get("authorization") ?? ""),
      hash(`Bearer ${secret}`),
    )
  )
    return new Response(null, { status: 401 });
  try {
    return Response.json({ drained: await clearExpiredProofs() });
  } catch {
    return new Response(null, { status: 503 });
  }
}
