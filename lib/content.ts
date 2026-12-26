import { marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { one, q } from "./db";
import { listPlatforms, type Filters } from "./platforms";

export type Campaign = { id: number; title: string; url: string; description: string; rate_text: string; budget_text: string; networks: string[]; sponsored: boolean; source_note: string; checked_at: string | null; expires_at: string | null; platform: string | null; platform_slug: string | null };
export const liveCampaigns = (limit = 100) => q<Campaign>(
  `select c.*, p.name platform, p.slug platform_slug from campaigns c left join platforms p on p.id = c.platform_id
   where c.status = 'active' and (c.expires_at is null or c.expires_at >= current_date) order by c.sponsored desc, c.checked_at desc nulls last, c.id limit $1`, [limit]);
export type Post = { id: number; slug: string; title: string; excerpt: string; body: string; cover: string; topic: string; author: string; seo_title: string; seo_description: string; published_at: string; updated_at: Date };
const LIVE = "status = 'published' and published_at <= current_date";
export const latestPosts = (limit = 100) => q<Post>(`select * from posts where ${LIVE} order by published_at desc, id limit $1`, [limit]);
export const getPost = (slug: string) => one<Post>(`select * from posts where slug = $1 and ${LIVE}`, [slug]);

const html = (md: string) => sanitizeHtml(marked.parse(md, { async: false }), {
  allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "h1", "h2"], allowedAttributes: { a: ["href", "title", "rel", "target"], img: ["src", "alt", "title", "width", "height", "loading"], th: ["align"], td: ["align"] }, allowedSchemes: ["http", "https", "mailto"],
});
/** Splits an article into HTML and live listing blocks. */
export async function renderPost(body: string) {
  const parts: ({ html: string } | { platforms: Awaited<ReturnType<typeof listPlatforms>> })[] = [];
  for (const [i, s] of body.split(/\{\{platforms([^}]*)\}\}/).entries()) {
    if (i % 2 === 0) { if (s.trim()) parts.push({ html: html(s) }); continue; }
    const o = Object.fromEntries([...s.matchAll(/(\w+)=(?:"([^"]*)"|(\S+))/g)].map((m) => [m[1], m[2] ?? m[3]]));
    const f: Filters = { q: o.q, category: o.category, payment: o.payment, country: o.country, beginner: o.beginner === "1", nopaypal: o.nopaypal === "1", limit: Math.min(12, Number(o.limit) || 6) };
    const list = await listPlatforms(f);
    if (list.length) parts.push({ platforms: list });
  }
  return parts;
}
