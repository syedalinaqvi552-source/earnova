import { timingSafeEqual } from "node:crypto";
import { runMaintenance } from "@/lib/maintenance";
export const maxDuration = 60;
/** Scheduled upkeep: link checks, expiry dates and referral settlement. Needs "Authorization: Bearer CRON_SECRET". */
export async function GET(req: Request) {
  const want = Buffer.from(`Bearer ${process.env.CRON_SECRET}`), got = Buffer.from(req.headers.get("authorization") ?? "");
  if (!process.env.CRON_SECRET || want.length !== got.length || !timingSafeEqual(want, got)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(await runMaintenance());
}
