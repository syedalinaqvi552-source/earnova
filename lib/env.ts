// Set by next.config.ts while building, because Netlify does not pass its own build variables to the running site.
const HOST = process.env.DEPLOY_HOST || (process.env.RENDER ? "render" : process.env.VERCEL ? "vercel" : "");
export const deployHost = () => HOST;
const provided = () => HOST === "netlify" ? process.env.URL || process.env.DEPLOY_URL_BUILT
  : HOST === "render" ? process.env.RENDER_EXTERNAL_URL
  : process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
/** The configured public address, or the one the host provides. Empty when neither is known. */
export const publicUrl = () => (process.env.SITE_URL || provided() || "").replace(/\/$/, "");

/** A second address of this same site, used only to keep advertising scripts apart from it. Empty when the host gives none. */
export const adOrigin = () => { try { const o = new URL(process.env.AD_FRAME_ORIGIN || process.env.AD_ORIGIN_BUILT || "").origin; return publicUrl() && new URL(publicUrl()).origin === o ? "" : o; } catch { return ""; } };

/** Reads the visitor's address from the one header each host always sets itself, so visitors cannot fake it. */
export const ipFrom = (h: Pick<Headers, "get">, host = HOST) =>
  host === "netlify" ? h.get("x-nf-client-connection-ip") ?? "unknown"
    : host === "render" ? h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown"
    : h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

/** Two-letter country guessed by the host, or an empty string. */
export function countryFrom(h: Pick<Headers, "get">, host = HOST) {
  let c = "";
  if (host === "netlify") try { c = JSON.parse(Buffer.from(h.get("x-nf-geo") ?? "", "base64").toString()).country?.code ?? ""; } catch { /* no location sent */ }
  else c = h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? "";
  c = String(c).toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : "";
}
