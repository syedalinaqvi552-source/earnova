import { q } from "@/lib/db";
import { getUser } from "@/lib/security";
import { can } from "@/lib/roles";
import { parseRange } from "@/lib/ledger";
import { REPORTS } from "@/lib/reports";
import { toCsv } from "@/lib/csv";
export async function GET(req: Request) {
  const u = await getUser(), p = Object.fromEntries(new URL(req.url).searchParams), r = Object.hasOwn(REPORTS, p.type ?? "") ? REPORTS[p.type] : undefined;
  if (!r || !can(u?.role, r.area)) return new Response("Forbidden", { status: 403 });
  const d = parseRange(p), rows = await q(p.type === "ledger" && d.source ? r.sql.replace(" order by", " and source = $4 order by") : r.sql, [d.from, d.to, ...(r.country ? [d.country ?? null] : []), ...(p.type === "ledger" && d.source ? [d.source] : [])]);
  return new Response(toCsv(rows, rows[0] ? Object.keys(rows[0]) : ["no_rows"]), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="earnova-${p.type}-${d.from}-${d.to}.csv"`, "cache-control": "no-store" } });
}
