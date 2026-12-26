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
  const own = useRef(false); // React clears a form after every action. Only our own reset, after success, is let through.
  useEffect(() => { if (state?.ok && !keep) { own.current = true; ref.current?.reset(); own.current = false; } }, [state, keep]);
  return (
    <form ref={ref} className={className} action={run} onReset={(e) => { if (!own.current) e.preventDefault(); }}>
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
export function Consent({ needed, gpc }: { needed: boolean; gpc: boolean }) {
  const [show, setShow] = useState(false); const router = useRouter();
  useEffect(() => {
    if (needed && !/earnova_consent=/.test(document.cookie)) setShow(true);
    const open = () => setShow(true);
    addEventListener("open-consent", open);
    return () => removeEventListener("open-consent", open);
  }, [needed]);
  if (!show) return null;
  const choose = (v: string) => { document.cookie = `earnova_consent=${v}; path=/; max-age=15552000; samesite=lax`; navigator.sendBeacon?.("/api/consent", JSON.stringify({ choice: v })); setShow(false); router.refresh(); };
  return (
    <div role="dialog" aria-label="Cookie choices" className="card fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl p-5 shadow-2xl sm:left-auto sm:mx-0">
      <p className="font-display text-lg font-bold">Cookie choices</p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">We use essential cookies to keep you signed in. With your permission, advertising partners may also set cookies. The site works the same either way.{gpc && " Your browser sends a Global Privacy Control signal, so advertising cookies stay off."} <Link href="/cookies" className="link">Cookie policy</Link></p>
      <div className="mt-4 flex flex-wrap gap-2">{!gpc && <button className="btn btn-line btn-sm" onClick={() => choose("all")}>Accept advertising cookies</button>}<button className="btn btn-line btn-sm" onClick={() => choose("essential")}>Essential only</button></div>
    </div>
  );
}
export const ConsentLink = ({ us }: { us: boolean }) => <button type="button" className="hover:text-white hover:underline" onClick={() => dispatchEvent(new Event("open-consent"))}>{us ? "Do not sell or share my personal information" : "Cookie choices"}</button>;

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
  // The hero prompt types out real searches. It pauses as soon as the field is used.
  const field = useRef<HTMLInputElement>(null), idea = "Platform, skill or type of work";
  useEffect(() => {
    const el = field.current; if (!hero || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = ["AI training", "video clipping", "Payoneer", "transcription", "online tutoring", "game assets"]; let w = 0, n = 0, back = false, t: ReturnType<typeof setTimeout>;
    const step = () => { if (document.activeElement === el || el.value) { el.placeholder = idea; t = setTimeout(step, 1500); return; } n += back ? -1 : 1; el.placeholder = `Try “${words[w].slice(0, n)}”`; if (!back && n === words[w].length) { back = true; t = setTimeout(step, 1900); } else if (back && n === 0) { back = false; w = (w + 1) % words.length; t = setTimeout(step, 350); } else t = setTimeout(step, back ? 28 : 75); };
    t = setTimeout(step, 1800); return () => clearTimeout(t);
  }, [hero]);
  return (
    <form action="/opportunities" role="search" className={`relative flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:rounded-full ${hero ? "bg-[#130a28] text-ink sm:p-2.5" : "border border-line bg-card"}`} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <label className="flex min-w-0 flex-1 items-center gap-2 pl-3"><Search className="size-5 shrink-0 opacity-60" aria-hidden /><span className="sr-only">Search by platform, skill or type of work</span>
        <input ref={field} name="q" value={v} autoComplete="off" maxLength={100} placeholder="Platform, skill or type of work" role="combobox" aria-expanded={list} aria-controls="suggest" aria-activedescendant={at >= 0 ? `s${at}` : undefined}
          onChange={(e) => { setV(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (!list) return; if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length); } else if (e.key === "Enter" && at >= 0) { e.preventDefault(); router.push(hits[at].href); setOpen(false); } else if (e.key === "Escape") setOpen(false); }}
          className="w-full bg-transparent py-2.5 text-base outline-none placeholder:opacity-60" /></label>
      {countries && <label className={`flex items-center border-line sm:border-l `}><span className="sr-only">Country</span><select name="country" defaultValue={country ?? ""} onChange={(e) => dispatchEvent(new CustomEvent("globe:show", { detail: e.target.value }))} className="w-full bg-transparent px-3 py-2.5 text-base outline-none sm:w-44"><option value="" className="bg-pop text-ink">Any country</option>{countries.map((c) => <option key={c.code} value={c.code} className="bg-pop text-ink">{c.name}</option>)}</select></label>}
      <button className={`btn ${hero ? "bg-[#f5f3ff] text-night hover:bg-cyan" : "btn-go"}`}>Search</button>
      {list && <ul id="suggest" role="listbox" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line bg-pop py-1.5 text-ink shadow-xl">{hits.map((h, i) => <li key={h.href} id={`s${i}`} role="option" aria-selected={i === at}><Link href={h.href} tabIndex={-1} className={`flex justify-between gap-4 px-5 py-2.5 ${i === at ? "bg-soft" : "hover:bg-soft"}`}><b className="font-semibold">{h.label}</b><span className="truncate text-sm text-muted">{h.sub}</span></Link></li>)}</ul>}
    </form>
  );
}
export function CopyButton({ text }: { text: string }) {
  const [ok, set] = useState(false);
  return <button type="button" className="btn btn-ink btn-sm" onClick={async () => { await navigator.clipboard.writeText(text); set(true); setTimeout(() => set(false), 1800); }}>{ok ? "Copied" : "Copy link"}</button>;
}
