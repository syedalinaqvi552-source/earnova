"use client";
import { useActionState } from "react";
import { importRevenue } from "@/app/actions/money";
import { Submit } from "./client";
export function RevenueImportForm({ sources }: { sources: [string, string][] }) {
  const [s, run] = useActionState(importRevenue, null);
  return <form action={run} onReset={(e) => e.preventDefault()} className="card max-w-4xl p-5"><div className="grid gap-4 sm:grid-cols-2"><label><span className="label">Source, if the file has no source column</span><select className="input" name="source">{sources.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label><label><span className="label">Status, if the file has no status column</span><select className="input" name="status"><option value="estimated">Estimated</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option></select></label><label><span className="label">CSV file</span><input className="input" type="file" name="file" accept=".csv,text/csv" /></label><label className="sm:col-span-2"><span className="label">Or paste the rows</span><textarea className="input min-h-28 font-mono text-sm" name="text" placeholder={"date,amount,country\n2026-12-01,4.20,PK"} /></label></div>
    <div className="mt-4 flex gap-2"><Submit className="btn btn-line" name="apply" value="0">Preview rows</Submit>{s?.rows && !s.applied && s.rows.some((r) => ["Add", "Update"].includes(r.action)) && <Submit name="apply" value="1">Import these rows</Submit>}</div>
    <p role="status" className={`mt-3 text-sm font-semibold empty:hidden ${s?.error ? "text-bad" : "text-go"}`}>{s?.error ?? s?.summary ?? ""}</p>
    {s?.rows && <div className="mt-3 max-h-80 overflow-auto"><table className="tbl"><thead><tr><th>Line</th><th>Row</th><th>Result</th><th>Reason</th></tr></thead><tbody>{s.rows.map((r) => <tr key={r.line}><td>{r.line}</td><td>{r.label}</td><td className={r.action === "Error" ? "font-semibold text-bad" : ""}>{r.action}</td><td>{r.note}</td></tr>)}</tbody></table></div>}</form>;
}
