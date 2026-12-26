import Link from "next/link";
import { CircleCheck, CircleDashed, CircleX, Clock } from "lucide-react";
import { getSettings, SETTINGS } from "@/lib/settings";
import { saveMoneySettings, syncNow, toggleAds } from "@/app/actions/money";
import { getCountries } from "@/lib/platforms";
import { SOURCE_NAME, SOURCES, type Range } from "@/lib/ledger";
import { KEYS, lastRun, ready } from "@/lib/integrations";
import { day } from "@/lib/listing";
import type { Row } from "@/lib/db";
import { ActionForm, Submit } from "./client";

export const Title = ({ t, x, children }: { t: string; x?: React.ReactNode; children?: React.ReactNode }) => <div className="mb-8 flex flex-wrap items-start justify-between gap-4"><div className="max-w-2xl"><h1 className="text-3xl font-extrabold">{t}</h1>{x && <p className="mt-1.5 text-muted">{x}</p>}</div>{children && <div className="flex flex-wrap gap-2">{children}</div>}</div>;
export const Part = ({ t, x, right, children }: { t: string; x?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) => <section className="mt-11"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div className="max-w-2xl"><h2 className="text-xl font-bold">{t}</h2>{x && <p className="mt-1 text-sm text-muted">{x}</p>}</div>{right}</div>{children}</section>;
export const None = ({ children }: { children: React.ReactNode }) => <p className="card p-6 text-muted">{children}</p>;
const GOOD = ["confirmed", "active", "paid", "approved", "valid", "cleared", "live"], WAIT = ["pending", "submitted", "requested", "estimated", "unpaid", "open", "paused", "Review"];
/** Status is always written out with an icon, so it never depends on colour. */
export const Tag = ({ s }: { s: string }) => { const g = GOOD.includes(s), w = WAIT.includes(s), I = g ? CircleCheck : s === "estimated" ? CircleDashed : w ? Clock : CircleX; return <span className={`tag capitalize ${g ? "bg-go-soft text-go" : w ? "bg-warn-soft text-warn" : "bg-soft text-muted"}`}><I className="size-3.5" aria-hidden />{s}</span>; };
export const cash = (n: number | string | null, c = "USD") => n === null ? "No rate" : new Intl.NumberFormat("en", { style: "currency", currency: /^[A-Z]{3}$/.test(c) ? c : "USD" }).format(Number(n));
export const Tbl = ({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) => <div className="overflow-x-auto"><table className="tbl"><thead><tr>{head.map((h) => <th key={h} className="whitespace-nowrap">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="hover:bg-soft">{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>;
/** A form for one group of settings, with its own save button. */
export async function SettingsGroup({ group, title }: { group: string; title?: string }) {
  const s = await getSettings(), all = (Object.entries(SETTINGS) as [keyof typeof SETTINGS, { label: string; group: string; help?: string; bool?: boolean; area?: boolean; num?: boolean; opts?: string[] }][]).filter(([, x]) => x.group === group);
  return <Part t={title ?? "Settings"}><ActionForm action={saveMoneySettings} keep className="card max-w-3xl p-5 sm:p-6"><input type="hidden" name="_group" value={group} /><div className="grid gap-5 sm:grid-cols-2">{all.map(([k, x]) => x.bool
    ? <div key={k} className="sm:col-span-2"><label className="flex items-center gap-3 font-semibold"><input type="checkbox" name={k} defaultChecked={s[k] === "1"} className="size-5 accent-neon" />{x.label}</label>{x.help && <p className="mt-1 text-sm text-muted">{x.help}</p>}</div>
    : <label key={k} className={x.area ? "sm:col-span-2" : ""}><span className="label">{x.label}</span>{x.opts ? <select className="input" name={k} defaultValue={s[k]}>{x.opts.map((o) => <option key={o}>{o}</option>)}</select> : x.area ? <textarea className="input min-h-24 font-mono text-sm" name={k} defaultValue={s[k]} /> : <input className="input" name={k} defaultValue={s[k]} inputMode={x.num ? "decimal" : undefined} />}{x.help && <span className="mt-1 block text-sm text-muted">{x.help}</span>}</label>)}</div><div className="mt-6"><Submit>Save settings</Submit></div></ActionForm></Part>;
}
const PRESET: [string, string][] = [["today", "Today"], ["yesterday", "Yesterday"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["month", "This month"], ["90", "Last 90 days"], ["year", "This year"]];
export async function RangeForm({ r, source = true }: { r: Range & { preset: string }; source?: boolean }) {
  const countries = await getCountries();
  return <form className="mb-7 flex flex-wrap items-end gap-3"><label><span className="label">Period</span><select name="range" defaultValue={r.preset === "custom" ? "" : r.preset} className="input w-44"><option value="">Dates below</option>{PRESET.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
    <label><span className="label">From</span><input type="date" name="from" defaultValue={r.preset === "custom" ? r.from : ""} className="input w-40" /></label><label><span className="label">To</span><input type="date" name="to" defaultValue={r.preset === "custom" ? r.to : ""} className="input w-40" /></label>
    <label><span className="label">Country</span><select name="country" defaultValue={r.country ?? ""} className="input w-44"><option value="">All countries</option>{countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
    {source && <label><span className="label">Source</span><select name="source" defaultValue={r.source ?? ""} className="input w-48"><option value="">All sources</option>{SOURCES.map((s) => <option key={s} value={s}>{SOURCE_NAME[s]}</option>)}</select></label>}<button className="btn btn-ink">Apply</button></form>;
}
export async function MasterSwitch() {
  const on = (await getSettings()).ads_master === "1";
  return <form action={toggleAds}><input type="hidden" name="on" value={on ? "0" : "1"} /><Submit className={on ? "btn border border-bad text-bad" : "btn btn-go"} confirm={on ? "Hide every advertisement on the site?" : undefined}>{on ? "Turn all ads off" : "Turn all ads on"}</Submit></form>;
}
export async function SyncPanel({ provider }: { provider: "adsense" | "adsterra" }) {
  const r = await lastRun(provider), ok = ready(provider);
  return <Part t="Automatic revenue import" x="Runs once a day with the maintenance job. Imported figures are estimates until you close the month in Transactions.">{ok ? <div className="card p-5"><p className="mb-4 text-sm">{r ? <>Last run {day(r.created_at)}: <b className={r.ok ? "" : "text-bad"}>{r.message}</b></> : "It has not run yet."}</p><ActionForm action={syncNow} keep><input type="hidden" name="provider" value={provider} /><Submit className="btn btn-line">Import now</Submit></ActionForm></div> : <None>Not connected. Set {KEYS[provider].join(", ")} on the server. The steps are in docs/INTEGRATIONS.md. Until then, add figures by hand or from a CSV file in <Link href="/admin/money/transactions" className="link">Transactions</Link>.</None>}</Part>;
}
export const Checks = ({ items }: { items: [boolean, string][] }) => <ul className="card divide-y divide-line px-5">{items.map(([ok, t]) => <li key={t} className="flex items-start gap-3 py-3">{ok ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-go" aria-label="Done" /> : <CircleDashed className="mt-0.5 size-5 shrink-0 text-warn" aria-label="To do" />}<span className={ok ? "text-muted" : ""}>{t}</span></li>)}</ul>;
export const AdUnits = ({ ads, network }: { ads: Row[]; network: string }) => <Part t="Ad units" right={<Link href={`/admin/ads/new?network=${network}${network === "monetag" ? "&unit_format=inpage" : ""}`} className="btn btn-go btn-sm">Add unit</Link>}>{ads.length ? <Tbl head={["Name", "Placement", "Status", "Views"]} rows={ads.map((a) => [<Link key="n" href={`/admin/ads/${a.id}`} className="font-semibold hover:underline">{a.name}</Link>, a.placement, <Tag key="s" s={a.enabled ? "active" : "off"} />, a.impressions])} /> : <None>No units yet.</None>}</Part>;
