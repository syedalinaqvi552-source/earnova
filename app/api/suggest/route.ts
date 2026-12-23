import { getCategories, listPlatforms } from "@/lib/platforms";
export async function GET(req: Request) {
  const s = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (s.length < 2) return Response.json([]);
  const [cats, plats] = await Promise.all([getCategories(), listPlatforms({ q: s, limit: 6 })]);
  return Response.json([...cats.filter((c) => c.name.toLowerCase().includes(s.toLowerCase())).slice(0, 2).map((c) => ({ label: c.name, sub: `Category, ${c.n} platforms`, href: `/category/${c.slug}` })), ...plats.map((p) => ({ label: p.name, sub: p.cat_names[0], href: `/platform/${p.slug}` }))], { headers: { "cache-control": "public, max-age=60" } });
}
