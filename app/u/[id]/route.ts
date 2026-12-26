import { one } from "@/lib/db";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = /^[0-9a-f]{24}$/.test(id) ? await one<{ mime: string; bytes: Uint8Array }>("select mime, bytes from uploads where id = $1", [id]) : undefined;
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.bytes), { headers: { "content-type": f.mime, "cache-control": "public, max-age=31536000, immutable", "content-security-policy": "default-src 'none'; sandbox", "x-content-type-options": "nosniff" } });
}
