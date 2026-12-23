// Pure helpers shared by the seed, admin forms, importer and tests.
export const PAYMENT_METHODS = ["PayPal", "Payoneer", "Bank transfer", "Wise", "Stripe", "Skrill", "Airtm", "Crypto", "Gift cards", "Venmo", "M-Pesa", "Mobile wallet", "Google Play credit", "Platform credit"];

export const slugify = (s: string) =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export function domainOf(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; }
}
export function httpUrl(v: unknown): string | null {
  try {
    const u = new URL(String(v).trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch { return null; }
}
/** Name reduced to its core so "Click Worker Inc." and "clickworker" compare equal. */
export const nameKey = (s: string) => slugify(s).replace(/-(inc|llc|ltd|com|io|ai|app|co)$/g, "").replace(/-/g, "");

type L = Record<string, any>;
export const searchText = (p: L & { categories?: string[] }) =>
  [p.name, p.name.replace(/([a-z])([A-Z])/g, "$1 $2"), p.domain, p.summary, p.earning_method, ...(p.skills ?? []), ...(p.categories ?? []), ...(p.payment_methods ?? []), p.description, p.country_note].filter(Boolean).join(" ").slice(0, 6000);

const add = (list: string[], extra: (string | false)[]) => [...list, ...(extra.filter(Boolean) as string[])].slice(0, 5);
/** Adds advantages that follow directly from the stored facts, so nothing is invented. */
export function derivePros(p: L): string[] {
  const x: string[] = p.pros ?? [], text = x.join(" ").toLowerCase();
  if (p.status === "closed") return [];
  return add(x, [
    p.free_registration && !/free/.test(text) && "Free to join",
    p.experience_level === "none" && p.beginner_friendly && !/experience|certificate|degree/.test(text) && "No previous experience asked for",
    p.mobile && p.desktop && "Works on phone and computer",
    p.payment_methods?.length > 2 && !/payout (method|option)/.test(text) && "More than one payout method",
  ]);
}
export function deriveCons(p: L): string[] {
  const x: string[] = p.cons ?? [], text = x.join(" ").toLowerCase();
  if (p.status === "closed") return ["Closed to new and existing workers"];
  return add(x, [
    p.payment_methods?.length === 1 && p.payment_methods[0] === "PayPal" && !/paypal/.test(text) && "PayPal is the only payout method on record",
    !p.pay_text && !/pay|earn|income|royalt/.test(text) && "Pay is not published in a form we could verify",
    p.experience_level === "professional" && !/screen|experience/.test(text) && "Aimed at experienced professionals",
    p.country_scope === "selected" && !/countr/.test(text) && "Limited to selected countries",
  ]);
}
export const usd = (n: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(n);
export const day = (d: string | Date | null | undefined) =>
  d ? new Date(typeof d === "string" && d.length === 10 ? d + "T00:00:00Z" : d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "";
export const flag = (code: string) => code.replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
