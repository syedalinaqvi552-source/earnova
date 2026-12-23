"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Search } from "lucide-react";
import type { FormState } from "@/app/actions/auth";

export function Submit({ children, className = "btn btn-go", name, value, confirm: ask }: { children: React.ReactNode; className?: string; name?: string; value?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} name={name} value={value} onClick={ask ? (e) => { if (!confirm(ask)) e.preventDefault(); } : undefined}>{pending ? "Working…" : children}</button>;
}
/** Form wired to a server action, with its result announced to screen readers. */
export function ActionForm({ action, children, className, keep, inline }: { action: (s: FormState, f: FormData) => Promise<FormState>; children: React.ReactNode; className?: string; keep?: boolean; inline?: boolean }) {
  const [state, run] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && !keep) ref.current?.reset(); }, [state, keep]);
  // Submitting through a handler keeps typed values when the server returns an error.
  return (
    <form ref={ref} className={className} action={run} onReset={(e) => { if (!(e.nativeEvent as any).isTrusted && (keep || !state?.ok)) e.preventDefault(); }}>
      {children}
      <p role="status" className={`${inline ? "" : "mt-3"} text-sm font-semibold break-all empty:hidden ${state?.error ? "text-bad" : "text-go"}`}>{state?.error ?? state?.ok ?? ""}</p>
    </form>
  );
}
/** Tracks page views without cookies, and shows the consent choice for optional advertising cookies. */
export function Beacon() {
  const path = usePathname();
  useEffect(() => { if (!path.startsWith("/admin")) navigator.sendBeacon?.("/api/view", JSON.stringify({ path, ref: document.referrer })); }, [path]);
  return null;
}
export function Consent({ needed }: { needed: boolean }) {
  const [show, setShow] = useState(false); const router = useRouter();
  useEffect(() => {
    if (needed && !/earnova_consent=/.test(document.cookie)) setShow(true);
    const open = () => setShow(true);
    addEventListener("open-consent", open);
    return () => removeEventListener("open-consent", open);
  }, [needed]);
  if (!show) return null;
  const choose = (v: string) => { document.cookie = `earnova_consent=${v}; path=/; max-age=15552000; samesite=lax`; setShow(false); router.refresh(); };
  return (
    <div role="dialog" aria-label="Cookie choices" className="card fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl p-5 shadow-2xl sm:left-auto sm:mx-0">
      <p className="font-display text-lg font-bold">Cookie choices</p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">We use essential cookies to keep you signed in. With your permission, advertising partners may also set cookies. The site works the same either way. <Link href="/cookies" className="link">Cookie policy</Link></p>
      <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-ink btn-sm" onClick={() => choose("all")}>Accept advertising cookies</button><button className="btn btn-line btn-sm" onClick={() => choose("essential")}>Essential only</button></div>
    </div>
  );
}
export const ConsentLink = () => <button type="button" className="hover:text-white hover:underline" onClick={() => dispatchEvent(new Event("open-consent"))}>Cookie choices</button>;

type Hit = { label: string; sub: string; href: string };
/** Search box with suggestions. It is a normal GET form, so it also works without JavaScript. */
export function SearchBox({ initial = "", hero, countries, country }: { initial?: string; hero?: boolean; countries?: { code: string; name: string }[]; country?: string }) {
  const [v, setV] = useState(initial), [hits, setHits] = useState<Hit[]>([]), [at, setAt] = useState(-1), [open, setOpen] = useState(false); const router = useRouter();
  useEffect(() => {
    if (v.trim().length < 2 || !open) { setHits([]); return; }
    const c = new AbortController();
    const t = setTimeout(() => fetch(`/api/suggest?q=${encodeURIComponent(v)}`, { signal: c.signal }).then((r) => r.json()).then((h) => { setHits(h); setAt(-1); }).catch(() => {}), 160);
    return () => { clearTimeout(t); c.abort(); };
  }, [v, open]);
  const list = open && hits.length > 0;
  return (
    <form action="/opportunities" role="search" className={`relative flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:rounded-full ${hero ? "bg-white text-navy shadow-[0_24px_60px_-20px_rgba(0,0,0,.6)]" : "border border-line bg-card"}`} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <label className="flex min-w-0 flex-1 items-center gap-2 pl-3"><Search className="size-5 shrink-0 opacity-60" aria-hidden /><span className="sr-only">Search by platform, skill or type of work</span>
        <input name="q" value={v} autoComplete="off" maxLength={100} placeholder="Platform, skill or type of work" role="combobox" aria-expanded={list} aria-controls="suggest" aria-activedescendant={at >= 0 ? `s${at}` : undefined}
          onChange={(e) => { setV(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (!list) return; if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length); } else if (e.key === "Enter" && at >= 0) { e.preventDefault(); router.push(hits[at].href); setOpen(false); } else if (e.key === "Escape") setOpen(false); }}
          className="w-full bg-transparent py-2.5 text-base outline-none placeholder:opacity-60" /></label>
      {countries && <label className={`flex items-center border-line sm:border-l ${hero ? "border-slate-200" : ""}`}><span className="sr-only">Country</span><select name="country" defaultValue={country ?? ""} className="w-full bg-transparent px-3 py-2.5 text-base outline-none sm:w-44"><option value="" className="text-navy">Any country</option>{countries.map((c) => <option key={c.code} value={c.code} className="text-navy">{c.name}</option>)}</select></label>}
      <button className="btn btn-go">Search</button>
      {list && <ul id="suggest" role="listbox" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line bg-card py-1.5 text-ink shadow-xl">{hits.map((h, i) => <li key={h.href} id={`s${i}`} role="option" aria-selected={i === at}><Link href={h.href} tabIndex={-1} className={`flex justify-between gap-4 px-5 py-2.5 ${i === at ? "bg-soft" : "hover:bg-soft"}`}><b className="font-semibold">{h.label}</b><span className="truncate text-sm text-muted">{h.sub}</span></Link></li>)}</ul>}
    </form>
  );
}
export type BoardRow = { slug: string; name: string; cat: string; pays: string; reach: string };
/** Hero board: real listings turning over one line at a time. */
export function Board({ rows }: { rows: BoardRow[] }) {
  const N = 6; const [shown, set] = useState(rows.slice(0, N)); const st = useRef({ line: 0, next: N, hold: false });
  useEffect(() => {
    if (rows.length <= N || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { const s = st.current; if (s.hold || document.hidden) return; const line = s.line, row = rows[s.next % rows.length]; s.line = (line + 1) % N; s.next++; set((x) => (x.some((y) => y.slug === row.slug) ? x : x.map((y, i) => (i === line ? row : y)))); }, 1900);
    return () => clearInterval(t);
  }, [rows]);
  return (
    <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0f1830] text-white shadow-2xl" onMouseEnter={() => (st.current.hold = true)} onMouseLeave={() => (st.current.hold = false)} onFocus={() => (st.current.hold = true)} onBlur={() => (st.current.hold = false)}>
      <div className="grid grid-cols-[1.25fr_1fr] gap-3 border-b border-white/12 px-5 py-3 text-sm text-slate-300 sm:grid-cols-[1.25fr_1.1fr_1fr]"><span>Platform</span><span className="hidden sm:block">Type of work</span><span>Pays through</span></div>
      <ul className="[perspective:700px]">{shown.map((r, i) => <li key={i} className="border-b border-white/8 last:border-0"><Link key={r.slug} href={`/platform/${r.slug}`} className="flip grid grid-cols-[1.25fr_1fr] items-center gap-3 px-5 py-3.5 hover:bg-white/5 sm:grid-cols-[1.25fr_1.1fr_1fr]"><span className="flex min-w-0 items-center gap-2.5"><img src={`/logo/${r.slug}`} alt="" width={28} height={28} className="size-7 rounded-md bg-white object-contain p-0.5" /><b className="truncate font-semibold">{r.name}</b></span><span className="hidden truncate text-sm text-slate-300 sm:block">{r.cat}</span><span className="truncate text-sm font-semibold text-[#5fe0b4]">{r.pays}</span></Link></li>)}</ul>
    </div>
  );
}
export function CopyButton({ text }: { text: string }) {
  const [ok, set] = useState(false);
  return <button type="button" className="btn btn-ink btn-sm" onClick={async () => { await navigator.clipboard.writeText(text); set(true); setTimeout(() => set(false), 1800); }}>{ok ? "Copied" : "Copy link"}</button>;
}
