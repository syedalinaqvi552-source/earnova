"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useTransition } from "react";
const CHECKS: [string, string][] = [["beginner", "Beginner-friendly"], ["noexp", "No experience required"], ["free", "Free registration"], ["nopaypal", "No PayPal needed"], ["mobile", "Works on mobile"], ["desktop", "Works on desktop"], ["verified", "Has verified details"]];
type Opt = [string, string];
/** Filters live in the URL, so every result page can be shared and bookmarked. */
export function FilterPanel({ categories, countries, payments, fixed = {} }: { categories: Opt[]; countries: Opt[]; payments: string[]; fixed?: { category?: boolean; country?: boolean } }) {
  const router = useRouter(), [busy, start] = useTransition();
  // Controls respond at once, and quick successive changes build on each other while results load.
  const [sp, setSp] = useOptimistic(new URLSearchParams(useSearchParams()));
  const go = (n: URLSearchParams) => start(() => { setSp(n); router.replace(`?${n}`, { scroll: false }); });
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); n.delete("page"); if (k === "country" && !v) n.delete("open"); go(n); };
  const sel = (k: string, label: string, opts: Opt[], any: string) => <label className="block"><span className="label">{label}</span><select className="input" value={sp.get(k) ?? ""} onChange={(e) => set(k, e.target.value)}><option value="">{any}</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  const active = [...sp.keys()].filter((k) => !["page", "sort", "q"].includes(k)).length;
  const body = (
    <div className="space-y-5" aria-busy={busy}>
      {!fixed.country && sel("country", "Country", countries, "Any country")}
      {sp.get("country") && <label className="-mt-2 flex items-start gap-2 text-sm text-muted"><input type="checkbox" className="mt-0.5 size-4 accent-emerald" checked={sp.get("open") === "1"} onChange={(e) => set("open", e.target.checked ? "1" : "")} />Include platforms with unconfirmed countries</label>}
      {!fixed.category && sel("category", "Category", categories, "All categories")}
      {sel("payment", "Payment method", payments.map((p) => [p, p]), "Any method")}
      {sel("pay", "Earning potential", [["low", "Under $10 an hour"], ["medium", "$10 to $25 an hour"], ["high", "$25 an hour or more"]], "Any level")}
      <fieldset className="space-y-2.5"><legend className="label">Requirements</legend>{CHECKS.map(([k, t]) => <label key={k} className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" className="size-4.5 accent-emerald" checked={sp.get(k) === "1"} onChange={(e) => set(k, e.target.checked ? "1" : "")} />{t}</label>)}</fieldset>
      {active > 0 && <button type="button" className="link text-sm" onClick={() => go(new URLSearchParams(sp.get("q") ? { q: sp.get("q")! } : {}))}>Clear all filters</button>}
    </div>
  );
  return (<><details className="card p-4 lg:hidden"><summary className="font-semibold">Filters{active > 0 && ` (${active} on)`}</summary><div className="pt-5">{body}</div></details><div className="hidden lg:block">{body}</div></>);
}
export function SortSelect() {
  const sp = useSearchParams(), router = useRouter();
  return <label className="flex items-center gap-2 text-sm text-muted">Sort by<select className="input w-auto py-1.5 text-sm" value={sp.get("sort") ?? ""} onChange={(e) => { const n = new URLSearchParams(sp); if (e.target.value) n.set("sort", e.target.value); else n.delete("sort"); n.delete("page"); router.replace(`?${n}`, { scroll: false }); }}><option value="">Best match</option><option value="newest">Newest</option><option value="pay">Highest recorded pay</option><option value="verified">Recently verified</option><option value="name">Name</option></select></label>;
}
