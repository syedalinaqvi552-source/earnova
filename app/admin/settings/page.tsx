import { requireAdmin } from "@/lib/security";
import { getSettings, MONEY_GROUPS, SETTINGS } from "@/lib/settings";
import { saveSettings } from "@/app/actions/admin";
import Link from "next/link";
import { ActionForm, Submit } from "@/components/client";
export default async function Page() {
  await requireAdmin();
  const s = await getSettings(), all = Object.entries(SETTINGS) as [keyof typeof SETTINGS, { d: string; label: string; group: string; help?: string; bool?: boolean; area?: boolean }][], shown = all.filter(([, x]) => !MONEY_GROUPS.includes(x.group));
  return <><h1 className="text-3xl font-extrabold">Settings</h1><p className="mt-1 mb-8 text-muted">Advertising, payments and the influencer program are in <Link href="/admin/money" className="link">Monetization</Link>.</p><ActionForm action={saveSettings} keep className="max-w-3xl">{[...new Set(shown.map(([, x]) => x.group))].map((g) => <fieldset key={g} className="mb-10"><legend className="mb-4 w-full border-b border-line pb-2 font-display text-xl font-bold">{g}</legend><div className="grid gap-5 sm:grid-cols-2">{all.filter(([, x]) => x.group === g).map(([k, x]) => x.bool ? <div key={k} className="sm:col-span-2"><label className="flex items-center gap-3 font-semibold"><input type="checkbox" name={k} defaultChecked={s[k] === "1"} className="size-5 accent-neon" />{x.label}</label>{x.help && <p className="mt-1 text-sm text-muted">{x.help}</p>}</div> : <label key={k} className={x.area ? "sm:col-span-2" : ""}><span className="label">{x.label}</span>{x.area ? <textarea className="input min-h-28 font-mono text-sm" name={k} defaultValue={s[k]} /> : <input className="input" name={k} defaultValue={s[k]} />}{x.help && <span className="mt-1 block text-sm text-muted">{x.help}</span>}</label>)}</div></fieldset>)}<Submit>Save settings</Submit></ActionForm></>;
}
