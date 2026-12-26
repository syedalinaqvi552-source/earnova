"use client";
import { useState } from "react";
export type Point = { k: string; confirmed: number; pending: number; estimated: number };
const SERIES = [["confirmed", "Confirmed"], ["pending", "Pending"], ["estimated", "Estimated"]] as const;
const money = (n: number) => new Intl.NumberFormat("en", { style: "currency", currency: "USD", maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : 2 }).format(n);
const nice = (m: number) => { const p = 10 ** Math.floor(Math.log10(m)); return [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= m)!; };
const label = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d || 1)).toLocaleDateString("en", { timeZone: "UTC", month: "short", ...(d ? { day: "numeric" } : { year: "numeric" }) }); };
export const Legend = () => <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">{SERIES.map(([k, t]) => <li key={k} className="flex items-center gap-2"><span className="size-3 rounded-[3px]" style={{ background: `var(--s-${k})` }} aria-hidden />{t}</li>)}</ul>;

/** Stacked columns over time. Negative adjustments are listed in the table under the chart. */
export function RevenueChart({ data, title }: { data: Point[]; title: string }) {
  const [at, setAt] = useState<number | null>(null), sum = (p: Point) => SERIES.reduce((a, [k]) => a + Math.max(0, p[k]), 0);
  const peak = Math.max(...data.map(sum), 0), top = peak > 0 ? nice(peak) : 1, step = Math.max(1, Math.ceil(data.length / 7)), p = at === null ? null : data[at];
  const move = (e: React.KeyboardEvent) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setAt((i) => Math.min(data.length - 1, Math.max(0, (i ?? (d > 0 ? -1 : data.length)) + d))); } else if (e.key === "Escape") setAt(null); };
  return (
    <figure className="card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><figcaption className="font-display text-lg font-bold">{title}</figcaption><Legend /></div>
      {peak <= 0 ? <p className="grid h-52 place-items-center text-center text-muted">No revenue is recorded for this period.</p> : (
        <div className="flex gap-3">
          <div className="flex h-52 w-14 shrink-0 flex-col justify-between text-right text-xs text-muted" aria-hidden>{[1, 0.5, 0].map((x) => <span key={x} className="-my-2">{top >= 10 ? money(top * x).replace(/\.00$/, "") : money(top * x)}</span>)}</div>
          <div className="relative min-w-0 flex-1">
            <div role="group" tabIndex={0} aria-label={`${title}. Use the left and right arrow keys to read each column.`} onKeyDown={move} onBlur={() => setAt(null)} onPointerLeave={() => setAt(null)} className="relative flex h-52 items-end gap-[2px]">
              {[0, 0.5, 1].map((x) => <span key={x} className="pointer-events-none absolute inset-x-0 border-t border-line" style={{ bottom: `${x * 100}%` }} aria-hidden />)}
              {data.map((d, i) => <div key={d.k} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)} className={`relative flex h-full min-w-0 flex-1 justify-center rounded-t ${at === i ? "bg-violet-soft" : ""}`} aria-hidden>
                <div className="col-up flex h-full w-full max-w-10 flex-col-reverse gap-[2px]" style={{ "--i": Math.min(i, 40) } as React.CSSProperties}>{SERIES.filter(([k]) => d[k] > 0).map(([k], n, l) => <span key={k} className={n === l.length - 1 ? "rounded-t-[4px]" : ""} style={{ height: `${(d[k] / top) * 100}%`, minHeight: 2, background: `var(--s-${k})` }} />)}</div></div>)}
              {p && <div role="status" className="pointer-events-none absolute -top-2 z-10 w-44 rounded-xl border border-line bg-pop p-3 text-sm shadow-xl" style={(at! + 0.5) / data.length > 0.5 ? { right: `${100 - (at! / data.length) * 100}%`, marginRight: 8 } : { left: `${((at! + 1) / data.length) * 100}%`, marginLeft: 8 }}><p className="font-semibold">{label(p.k)}</p>{SERIES.map(([k, t]) => <p key={k} className="mt-1 flex justify-between gap-3"><span className="flex items-center gap-1.5 text-muted"><span className="size-2 rounded-[2px]" style={{ background: `var(--s-${k})` }} />{t}</span><span className="tabular-nums">{money(p[k])}</span></p>)}</div>}
            </div>
            <div className="relative mt-2 h-4 text-xs text-muted" aria-hidden>{data.map((d, i) => i % step === 0 && i < data.length - step / 2 && <span key={d.k} className={`absolute whitespace-nowrap ${(i / step) % 2 ? "max-sm:hidden" : ""}`} style={{ left: `${(i / data.length) * 100}%` }}>{label(d.k)}</span>)}</div>
          </div>
        </div>)}
      {peak > 0 && <details className="mt-4 text-sm"><summary className="font-semibold text-muted hover:text-ink">Show as a table</summary><div className="mt-2 max-h-64 overflow-auto"><table className="tbl"><thead><tr><th>Date</th>{SERIES.map(([k, t]) => <th key={k}>{t}</th>)}</tr></thead><tbody>{data.filter((d) => d.confirmed || d.pending || d.estimated).map((d) => <tr key={d.k}><td className="whitespace-nowrap">{label(d.k)}</td>{SERIES.map(([k]) => <td key={k} className="tabular-nums">{money(d[k])}</td>)}</tr>)}</tbody></table></div></details>}
    </figure>
  );
}
/** Ranked horizontal bars with the same three colours, and the total written at the end of each. */
export function RevenueBars({ data, title, empty }: { data: Point[]; title: string; empty: string }) {
  const sum = (p: Point) => SERIES.reduce((a, [k]) => a + Math.max(0, p[k]), 0), max = Math.max(...data.map(sum), 0.01);
  return (
    <figure className="card p-5 sm:p-6"><figcaption className="mb-4 font-display text-lg font-bold">{title}</figcaption>
      {data.length ? <ul className="space-y-3.5">{data.map((d) => <li key={d.k} title={SERIES.map(([k, t]) => `${t} ${money(d[k])}`).join(", ")}><p className="mb-1 flex justify-between gap-3 text-sm"><span className="truncate font-semibold">{d.k}</span><span className="shrink-0 text-muted tabular-nums">{money(d.confirmed)} confirmed{d.pending + d.estimated > 0 && `, ${money(d.pending + d.estimated)} open`}</span></p><div className="bar-out flex h-3 gap-[2px]" aria-hidden>{SERIES.filter(([k]) => d[k] > 0).map(([k], i, l) => <span key={k} className={i === l.length - 1 ? "rounded-r-[4px]" : ""} style={{ width: `${(d[k] / max) * 100}%`, minWidth: 2, background: `var(--s-${k})` }} />)}</div></li>)}</ul> : <p className="py-8 text-center text-muted">{empty}</p>}
    </figure>
  );
}
