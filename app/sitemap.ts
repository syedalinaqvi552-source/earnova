import type { MetadataRoute } from "next";
import { q } from "@/lib/db";
import { getCategories, getCountries } from "@/lib/platforms";
import { latestPosts } from "@/lib/content";
import { siteUrl } from "@/lib/settings";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = siteUrl(), [cats, countries, posts, plats] = await Promise.all([getCategories(), getCountries(), latestPosts(5000), q<{ slug: string; updated_at: Date }>("select slug, updated_at from platforms where status in ('active','paused','closed') order by id limit 40000")]);
  return [...["", "/opportunities", "/categories", "/countries", "/finder", "/campaigns", "/blog", "/about", "/how-we-verify", "/submit", "/advertise", "/influencers", "/contact", "/privacy", "/terms", "/affiliate-disclosure", "/cookies", "/offers", "/partners", "/advertising-policy", "/earnings-disclaimer", "/referral-terms", "/refund-policy"].map((p) => ({ url: u + p })), ...cats.map((c) => ({ url: `${u}/category/${c.slug}` })), ...countries.map((c) => ({ url: `${u}/country/${c.slug}` })), ...plats.map((p) => ({ url: `${u}/platform/${p.slug}`, lastModified: p.updated_at })), ...posts.map((p) => ({ url: `${u}/blog/${p.slug}`, lastModified: p.updated_at }))];
}
