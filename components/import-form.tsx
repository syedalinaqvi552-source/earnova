"use client";
import { startTransition, useActionState, useState } from "react";
import { importPlatforms, type ImportState } from "@/app/actions/admin";
export function ImportForm() {
  const [state, run, busy] = useActionState<ImportState, FormData>(importPlatforms, null); const [text, setText] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); startTransition(() => run(f)); }} className="max-w-4xl"><input type="hidden" name="text" value={text} />
      <label className="block"><span className="label">CSV or JSON file</span><input type="file" accept=".csv,.json,text/csv,application/json" className="input" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} /></label>
      <label className="mt-4 block"><span className="label">Or paste the data</span><textarea className="input min-h-44 font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} /></label>
      <div className="my-4 flex flex-wrap gap-5"><label className="flex items-center gap-2"><input type="checkbox" name="overwrite" className="size-4 accent-emerald" />Update platforms that already exist</label><label className="flex items-center gap-2"><input type="checkbox" name="draft" defaultChecked className="size-4 accent-emerald" />Add new platforms as drafts</label></div>
      <div className="flex gap-2"><button className="btn btn-line" disabled={busy} name="apply" value="0">Preview</button><button className="btn btn-go" disabled={busy || !state?.rows || state.applied} name="apply" value="1">Apply import</button></div>
      <p role="status" className={`mt-4 font-semibold empty:hidden ${state?.error ? "text-bad" : "text-go"}`}>{state?.error ?? state?.summary ?? ""}</p>
      {state?.rows && <div className="mt-4 max-h-96 overflow-auto rounded-xl border border-line"><table className="tbl"><thead><tr><th>Row</th><th>Name</th><th>Result</th><th>Note</th></tr></thead><tbody>{state.rows.map((r) => <tr key={r.line}><td>{r.line}</td><td>{r.name}</td><td className={r.action === "Error" ? "font-semibold text-bad" : ""}>{r.action}</td><td className="text-muted">{r.note}</td></tr>)}</tbody></table></div>}
    </form>
  );
}
