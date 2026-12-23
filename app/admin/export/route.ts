import { q } from "@/lib/db";
import { getUser } from "@/lib/security";
import { ENTITIES } from "@/lib/admin-entities";
import { toCsv } from "@/lib/csv";
export async function GET(req: Request) {
  if ((await getUser())?.role !== "admin") return new Response("Forbidden", { status: 403 });
  const p = new URL(req.url).searchParams, type = p.get("type"), json = p.get("format") === "json";
  const cols = type === "subscribers" ? ["email", "status", "created_at"] : ENTITIES.platforms.fields.filter((f) => f.k !== "primary_category").map((f) => f.k);
  const rows = type === "subscribers" ? await q("select email, status, created_at from subscribers order by id") : type === "template" ? []
    : await q("select p.*, (select coalesce(array_agg(c.slug order by pc.is_primary desc, c.sort), '{}') from platform_categories pc join categories c on c.id = pc.category_id where pc.platform_id = p.id) categories from platforms p order by p.id");
  const body = json ? JSON.stringify(rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c]]))), null, 2) : toCsv(rows, cols);
  return new Response(body, { headers: { "content-type": `${json ? "application/json" : "text/csv"}; charset=utf-8`, "content-disposition": `attachment; filename="earnova-${type === "subscribers" || type === "template" ? type : "platforms"}.${json ? "json" : "csv"}"`, "cache-control": "no-store" } });
}
