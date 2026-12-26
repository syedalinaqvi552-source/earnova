import { one } from "@/lib/db";
type Hit = { body: ArrayBuffer | string; type: string; real: boolean; at: number };
const mem = new Map<string, Hit>();
const COLORS = ["#047857", "#6d3fe0", "#0b1120", "#0e7490", "#9a3412", "#9d174d"];
/** Sites whose only icon is white, so it would vanish on the white tile. */
const WHITE = new Set(["rev"]);
function initials(name: string): Hit {
  const w = name.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean), t = (w.length > 1 ? w[0][0] + w[1][0] : (w[0] ?? "?").slice(0, 2)).toUpperCase();
  const c = COLORS[[...name].reduce((n, x) => n + x.codePointAt(0)!, 0) % COLORS.length];
  return { type: "image/svg+xml", real: false, at: Date.now(), body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${c}"/><text x="32" y="33" fill="#fff" font-family="system-ui,sans-serif" font-size="26" font-weight="700" text-anchor="middle" dominant-baseline="central">${t}</text></svg>` };
}
async function icon(url: string): Promise<Hit | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000) }), type = r.headers.get("content-type") ?? "";
    if (!r.ok || !/^image\/(png|jpeg|gif|webp|x-icon|vnd\.microsoft\.icon)/.test(type)) return null;
    const body = await r.arrayBuffer();
    return body.byteLength > 100 && body.byteLength < 200_000 ? { body, type, real: true, at: Date.now() } : null;
  } catch { return null; }
}
/** Serves the platform's own site icon, fetched by the server so visitors are not exposed to a third party. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let hit = mem.get(slug);
  if (!hit || Date.now() - hit.at > (hit.real ? 7 * 86400e3 : 3600e3)) {
    const p = await one<{ name: string; domain: string }>("select name, domain from platforms where slug = $1", [slug]);
    if (!p) return new Response("Not found", { status: 404 });
    hit = initials(p.name);
    if (process.env.LOGO_FETCH !== "0" && p.domain && !WHITE.has(slug)) hit = (await icon(`https://www.google.com/s2/favicons?sz=128&domain=${encodeURIComponent(p.domain)}`)) ?? (await icon(`https://icons.duckduckgo.com/ip3/${encodeURIComponent(p.domain)}.ico`)) ?? hit;
    if (mem.size > 3000) mem.clear();
    mem.set(slug, hit);
  }
  return new Response(hit.body, { headers: { "content-type": hit.type, "cache-control": `public, max-age=${hit.real ? 604800 : 3600}, s-maxage=${hit.real ? 604800 : 3600}`, "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'" } });
}
