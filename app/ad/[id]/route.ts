import { one } from "@/lib/db";
import { isBot } from "@/lib/security";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id), hit = isBot(req.headers.get("user-agent")) ? 0 : 1;
  const a = Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await one<{ target_url: string }>("update ads set clicks = clicks + $2 where id = $1 and enabled and network = 'direct' returning target_url", [id, hit]) : undefined;
  return new Response(null, { status: 302, headers: { location: a?.target_url || "/", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
