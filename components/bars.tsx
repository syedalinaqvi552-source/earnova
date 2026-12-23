/** Single-series column chart. Values are in the tooltip, and a data table follows for screen readers. */
export function Bars({ data, label, fmt = String }: { data: { k: string; v: number }[]; label: string; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.v)), step = Math.ceil(data.length / 6);
  return (
    <figure>
      <div className="flex justify-between text-xs text-muted"><span>{label}</span><span>Highest: {fmt(Math.max(0, ...data.map((d) => d.v)))}</span></div>
      <div className="mt-2 flex h-40 items-end gap-[2px] border-b border-line" aria-hidden>{data.map((d) => <div key={d.k} title={`${d.k}: ${fmt(d.v)}`} className="group flex h-full flex-1 items-end"><div className="w-full rounded-t-[4px] bg-gradient-to-t from-electric to-neon transition group-hover:from-neon group-hover:to-cyan" style={{ height: `${(d.v / max) * 100}%`, minHeight: d.v ? 3 : 0 }} /></div>)}</div>
      <div className="mt-1.5 flex text-xs text-muted" aria-hidden>{data.map((d, i) => <span key={d.k} className="flex-1 whitespace-nowrap">{i % step === 0 ? d.k : ""}</span>)}</div>
      <table className="sr-only"><caption>{label}</caption><tbody>{data.map((d) => <tr key={d.k}><th>{d.k}</th><td>{fmt(d.v)}</td></tr>)}</tbody></table>
    </figure>
  );
}
export const Stat = ({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) => <div className="card p-4 sm:p-5"><p className="text-sm text-muted">{label}</p><p className="mt-1 font-display text-3xl font-bold">{value}</p>{note && <p className="mt-0.5 text-sm text-muted">{note}</p>}</div>;
