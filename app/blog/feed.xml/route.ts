import { latestPosts } from "@/lib/content";
import { getSettings, siteUrl } from "@/lib/settings";
const x = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
export async function GET() {
  const [s, posts] = await Promise.all([getSettings(), latestPosts(30)]);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${x(s.site_name)} guides</title><link>${siteUrl()}/blog</link><description>${x(s.tagline)}</description>${posts.map((p) => `<item><title>${x(p.title)}</title><link>${siteUrl()}/blog/${p.slug}</link><guid>${siteUrl()}/blog/${p.slug}</guid><pubDate>${new Date(p.published_at).toUTCString()}</pubDate><description>${x(p.excerpt)}</description></item>`).join("")}</channel></rss>`, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
