import { runDaily } from "@/lib/maintenance";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
/** Daily upkeep for hosts without a scheduler that can send a secret. Safe to call openly: it runs at most once in 20 hours and returns no details. */
export async function GET() { return Response.json({ ran: !!(await runDaily()) }); }
