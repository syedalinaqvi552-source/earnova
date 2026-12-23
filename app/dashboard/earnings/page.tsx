import { q } from "@/lib/db";
import { requireUser } from "@/lib/security";
import { addEarning, removeEarning } from "@/app/actions/user";
import { getCountries } from "@/lib/platforms";
import { day, usd } from "@/lib/listing";
import { ActionForm, Submit } from "@/components/client";
import { Bars, Stat } from "@/components/bars";
export default async function Page() {
  const u = await requireUser("/dashboard/earnings");
  const [rows, months, totals, top, names, countries] = await Promise.all([
    q("select id, source, amount::float8 amount, currency, earned_on, note from earnings where user_id = $1 order by earned_on desc, id desc limit 200", [u.id]),
    q<{ m: string; currency: string; v: number }>("select to_char(earned_on,'YYYY-MM') m, currency, sum(amount)::float8 v from earnings where user_id = $1 and earned_on >= date_trunc('month', current_date) - interval '11 months' group by 1,2", [u.id]),
    q<{ currency: string; v: number }>("select currency, sum(amount)::float8 v from earnings where user_id = $1 group by 1 order by 2 desc", [u.id]),
    q<{ source: string; currency: string; v: number }>("select source, currency, sum(amount)::float8 v from earnings where user_id = $1 group by 1,2 order by 3 desc limit 5", [u.id]),
    q<{ name: string }>("select name from platforms where status = 'active' order by name"), getCountries(),
  ]);
  const cur = totals[0]?.currency ?? "USD", now = new Date();
  const data = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1)), k = d.toISOString().slice(0, 7); return { k: d.toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }), v: months.find((m) => m.m === k && m.currency === cur)?.v ?? 0 }; });
  const codes = [...new Set(["USD", "EUR", "GBP", ...countries.map((c) => c.currency)])];
  const mine = countries.find((c) => c.code === u.country)?.currency;
  return (
    <><h1 className="mb-8 text-4xl font-extrabold">Earnings</h1>
      {totals.length > 0 && <><div className="mb-8 grid grid-cols-2 gap-6 md:grid-cols-4">{totals.slice(0, 4).map((t) => <Stat key={t.currency} label={`Total in ${t.currency}`} value={usd(t.v, t.currency)} />)}</div><div className="mb-10 grid gap-8 lg:grid-cols-[1.6fr_1fr]"><Bars data={data} label={`${cur} by month`} fmt={(v) => usd(v, cur)} /><div><h2 className="mb-2 text-lg font-bold">Best sources</h2><ul>{top.map((t) => <li key={t.source + t.currency} className="flex justify-between border-t border-line py-2 text-[15px]"><span className="truncate">{t.source}</span><b className="font-semibold">{usd(t.v, t.currency)}</b></li>)}</ul></div></div></>}
      <ActionForm action={addEarning} className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4"><label className="lg:col-span-2"><span className="label">Source</span><input className="input" name="source" list="pl" required maxLength={120} /><datalist id="pl">{names.map((n) => <option key={n.name} value={n.name} />)}</datalist></label><label><span className="label">Amount</span><input className="input" name="amount" type="number" step="0.01" min="0.01" required inputMode="decimal" /></label><label><span className="label">Currency</span><select className="input" name="currency" defaultValue={totals[0]?.currency ?? mine ?? "USD"}>{codes.map((c) => <option key={c}>{c}</option>)}</select></label><label><span className="label">Date</span><input className="input" name="earned_on" type="date" required defaultValue={now.toISOString().slice(0, 10)} /></label><label className="lg:col-span-3"><span className="label">Note</span><input className="input" name="note" maxLength={300} /></label><div><Submit>Record earning</Submit></div></ActionForm>
      <h2 className="mt-10 mb-2 text-2xl font-bold">History</h2>{rows.length ? <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Date</th><th>Source</th><th>Note</th><th className="text-right">Amount</th><th><span className="sr-only">Remove</span></th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td className="whitespace-nowrap">{day(r.earned_on)}</td><td>{r.source}</td><td className="text-muted">{r.note}</td><td className="text-right font-semibold tabular-nums">{usd(r.amount, r.currency)}</td><td><form action={removeEarning}><input type="hidden" name="id" value={r.id} /><Submit className="text-sm text-bad" confirm="Remove this entry?">Remove</Submit></form></td></tr>)}</tbody></table></div> : <p className="text-muted">Record your first payment above to see totals and a monthly chart. Only you can see this.</p>}</>
  );
}
