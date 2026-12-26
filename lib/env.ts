const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
/** The configured public address, or the one the host provides. Empty when neither is known. */
export const publicUrl = () => (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || (vercel ? `https://${vercel}` : "")).replace(/\/$/, "");

/** Render keeps X-Forwarded-For and X-Real-IP values sent by the visitor, but Cloudflare always overwrites CF-Connecting-IP there. */
export const ipFrom = (h: Pick<Headers, "get">, render = !!process.env.RENDER) =>
  render ? h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown"
    : h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
