import { getSettings } from "@/lib/settings";
export async function GET() { const t = (await getSettings()).ads_txt; return new Response(t || "# No authorised sellers yet\n", { headers: { "content-type": "text/plain; charset=utf-8" } }); }
