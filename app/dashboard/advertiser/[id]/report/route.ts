import { one } from "@/lib/db";
import { getUser } from "@/lib/security";
import { campaignStats } from "@/lib/sponsors";
import { toCsv } from "@/lib/csv";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getUser(), id = Number((await params).id);
  const c = u && Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await one("select s.id from sponsor_campaigns s join advertisers a on a.id = s.advertiser_id where s.id = $1 and a.user_id = $2 and s.report", [id, u.id]) : undefined;
  if (!c) return new Response("Not found", { status: 404 });
  return new Response(toCsv(await campaignStats(id), ["day", "placement", "country", "device", "views", "clicks"]), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="campaign-${id}.csv"`, "cache-control": "no-store" } });
}
