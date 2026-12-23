"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, Check, TriangleAlert } from "lucide-react";
import { findMatches, type SlimMatch } from "@/app/actions/user";
import { SaveButton } from "./save-button";

const PAY = ["PayPal", "Payoneer", "Bank transfer", "Wise", "Stripe", "Skrill", "Crypto", "Gift cards"];
type C = { code: string; name: string; blocked: string[] };
type A = { country: string; skills: string[]; experience: "none" | "some" | "professional" | ""; hours: number; goal: number; devices: ("phone" | "computer")[]; payments: string[]; budget: number };
export function Finder({ countries, skills, start }: { countries: C[]; skills: string[]; start: Partial<A> }) {
  const [a, setA] = useState<A>({ country: "", skills: [], experience: "", hours: 2, goal: 200, devices: [], payments: [], budget: 0, ...start });
  const [step, setStep] = useState(0), [res, setRes] = useState<SlimMatch[] | null>(null), [err, setErr] = useState(""), [busy, go] = useTransition();
  const head = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { if (moved.current) head.current?.focus(); }, [step, res]);
  const up = (x: Partial<A>) => setA((o) => ({ ...o, ...x }));
  const flip = <T,>(l: T[], v: T) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
  const blocked = countries.find((c) => c.code === a.country)?.blocked ?? [];
  const pick = (on: boolean, label: string, click: () => void, sub?: string, multi?: boolean) => <button key={label} type="button" role={multi ? "checkbox" : "radio"} aria-checked={on} onClick={click} className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition ${on ? "border-emerald bg-go-soft" : "border-line bg-card hover:border-ink"}`}><span><b className="font-semibold">{label}</b>{sub && <span className="block text-sm text-muted">{sub}</span>}</span>{on && <Check className="size-5 shrink-0 text-go" aria-hidden />}</button>;
  const grid = (kids: React.ReactNode, multi?: boolean) => <div role={multi ? "group" : "radiogroup"} aria-labelledby="fq" className="grid gap-3 sm:grid-cols-2">{kids}</div>;
  const steps: [string, string, boolean, React.ReactNode][] = [
    ["Which country do you live in?", "This removes platforms that will not accept or cannot pay you.", !!a.country, <select key="c" aria-labelledby="fq" className="input text-lg" value={a.country} onChange={(e) => up({ country: e.target.value, payments: [] })}><option value="">Choose a country</option>{countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select>],
    ["What are you good at?", "Choose up to four.", a.skills.length > 0, grid(skills.map((s) => pick(a.skills.includes(s), s, () => up({ skills: a.skills.includes(s) || a.skills.length < 4 ? flip(a.skills, s) : a.skills }), undefined, true)), true)],
    ["How much experience do you have?", "Count paid work, study or serious personal projects.", !!a.experience, grid(([["none", "None yet", "I am just starting"], ["some", "Some", "I have done this for others or trained in it"], ["professional", "Professional", "I have worked in this field"]] as const).map(([v, t, s]) => pick(a.experience === v, t, () => up({ experience: v }), s)))],
    ["How many hours a day can you give?", "", true, <div key="h"><p className="font-display text-4xl font-extrabold">{a.hours} {a.hours === 1 ? "hour" : "hours"}</p><input type="range" aria-labelledby="fq" min={1} max={10} value={a.hours} onChange={(e) => up({ hours: +e.target.value })} className="mt-5 w-full accent-emerald" /></div>],
    ["How much would you like to earn each month?", "In US dollars. This compares recorded rates with your goal and is not a forecast.", true, grid([50, 200, 500, 1000, 2500, 5000].map((v) => pick(a.goal === v, `$${v.toLocaleString("en-US")}${v === 5000 ? " or more" : ""}`, () => up({ goal: v }))))],
    ["Which devices can you use?", "Choose all that apply.", a.devices.length > 0, grid([pick(a.devices.includes("computer"), "Computer", () => up({ devices: flip(a.devices, "computer") }), "Laptop or desktop", true), pick(a.devices.includes("phone"), "Phone", () => up({ devices: flip(a.devices, "phone") }), "Android or iPhone", true)], true)],
    ["How can you receive money?", blocked.includes("PayPal") ? "PayPal is left out because it cannot receive payouts in your country." : "Choose all that work for you.", a.payments.length > 0, grid(PAY.filter((m) => !blocked.includes(m)).map((m) => pick(a.payments.includes(m), m, () => up({ payments: flip(a.payments, m) }), undefined, true)), true)],
    ["What can you spend to get started?", "Most options are free. Never pay to get a job.", true, grid(([[0, "Nothing"], [30, "Up to $30"], [100, "Up to $100"], [500, "More than $100"]] as const).map(([v, t]) => pick(a.budget === v, t, () => up({ budget: v }))))],
  ];
  const next = () => { moved.current = true; if (step < steps.length - 1) return setStep(step + 1); go(async () => { setErr(""); const r = await findMatches({ ...a, experience: a.experience || "none" }).catch(() => ({ error: "The search did not finish. Check your connection and try again." } as Awaited<ReturnType<typeof findMatches>>)); if (r.matches) setRes(r.matches); else setErr(r.error ?? ""); }); };
  if (res) return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h2 ref={head} tabIndex={-1} className="text-3xl font-bold outline-none">{res.length ? `${res.length} platforms that fit your answers` : "Nothing fits every answer"}</h2><button className="btn btn-line btn-sm" onClick={() => { setRes(null); setStep(0); }}>Change answers</button></div>
      {!res.length && <p className="text-muted">Try adding another payout method or device, or raise the starting budget.</p>}
      <ol className="space-y-4">{res.map((m, i) => <li key={m.slug} className="card grid gap-4 p-5 sm:grid-cols-[1fr_auto]"><div className="flex gap-4"><img src={`/logo/${m.slug}`} alt="" width={48} height={48} className="size-12 rounded-xl border border-line bg-white object-contain p-1" /><div><h3 className="text-xl font-bold"><Link href={`/platform/${m.slug}`} className="hover:underline">{i + 1}. {m.platform.name}</Link></h3><p className="text-sm text-muted">{m.platform.cat_names[0]}</p><p className="mt-2 text-muted">{m.platform.summary}</p><ul className="mt-3 flex flex-wrap gap-2">{m.reasons.map((r) => <li key={r} className="tag bg-go-soft text-go whitespace-normal">{r}</li>)}{m.cautions.map((r) => <li key={r} className="tag bg-warn-soft text-warn whitespace-normal"><TriangleAlert className="size-3.5 shrink-0" aria-hidden />{r}</li>)}</ul></div></div><div className="flex items-start gap-2"><Link href={`/platform/${m.slug}`} className="btn btn-ink btn-sm">View details</Link><SaveButton id={m.platform.id} initial={false} name={m.platform.name} /></div></li>)}</ol>
      <p className="mt-6 text-sm text-muted">Matches come from facts in our directory. They are not job offers or income predictions.</p>
    </section>
  );
  const [t, hint, ok, body] = steps[step];
  return (
    <section className="card p-6 sm:p-9">
      <div role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1} aria-label="Question progress" className="mb-7 flex gap-1.5">{steps.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-emerald" : "bg-line"}`} />)}</div>
      <h2 id="fq" ref={head} tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">{t}</h2>{hint && <p className="mt-2 text-muted">{hint}</p>}
      <div className="mt-6">{body}</div>
      {err && <p role="alert" className="mt-4 font-semibold text-bad">{err}</p>}
      <div className="mt-8 flex justify-between">{step ? <button className="btn btn-line" onClick={() => { moved.current = true; setStep(step - 1); }}><ArrowLeft className="size-4" aria-hidden />Back</button> : <span />}<button className="btn btn-go" disabled={!ok || busy} onClick={next}>{busy ? "Comparing platforms…" : step === steps.length - 1 ? "Show my matches" : "Next"}</button></div>
    </section>
  );
}
