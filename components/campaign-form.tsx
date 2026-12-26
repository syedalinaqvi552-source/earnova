"use client";
import Link from "next/link";
import { useState } from "react";
import { submitCampaign } from "@/app/actions/sponsor";
import { ActionForm, Submit } from "./client";
type Pack = { id: number; name: string; price: number; days: number; category_slot: boolean; home_slot: boolean; banner_slot: boolean };
const file = (name: string, label: string, help: string) => <label><span className="label">{label}</span><input className="input" type="file" name={name} accept="image/png,image/jpeg,image/webp" required /><span className="mt-1 block text-sm text-muted">{help}</span></label>;
export function CampaignForm({ packs, cats, start }: { packs: Pack[]; cats: [number, string][]; start?: number }) {
  const [id, setId] = useState(packs.find((p) => p.id === start)?.id ?? packs[0].id), p = packs.find((x) => x.id === id)!, today = new Date().toISOString().slice(0, 10);
  return <ActionForm action={submitCampaign} className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
    <fieldset className="sm:col-span-2"><legend className="label">Package</legend><div className="grid gap-3 sm:grid-cols-3">{packs.map((x) => <label key={x.id} className={`cursor-pointer rounded-xl border p-4 ${x.id === id ? "border-neon bg-violet-soft" : "border-line"}`}><input type="radio" name="package" value={x.id} checked={x.id === id} onChange={() => setId(x.id)} className="mr-2 accent-neon" /><b>{x.name}</b><span className="block pl-6 text-sm text-muted">${x.price} for {x.days} days</span></label>)}</div></fieldset>
    <label><span className="label">Title</span><input className="input" name="name" required maxLength={80} /></label><label><span className="label">Destination</span><input className="input" name="target_url" type="url" required placeholder="https://" /></label>
    <label className="sm:col-span-2"><span className="label">Short text</span><input className="input" name="tagline" required maxLength={180} /><span className="mt-1 block text-sm text-muted">Up to 180 characters. Do not promise income.</span></label>
    <label><span className="label">Start date</span><input className="input" name="starts_on" type="date" min={today} defaultValue={today} required /></label>{p.category_slot && <label><span className="label">Category page</span><select className="input" name="category" required defaultValue=""><option value="">Choose one</option>{cats.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>}
    {file("logo", "Logo", "PNG, JPEG or WebP, up to 1.5 MB.")}{p.banner_slot && file("banner", "Banner", "1200 by 300 pixels works best.")}
    <label className="flex items-start gap-3 text-[15px] sm:col-span-2"><input type="checkbox" name="agree" required className="mt-1 size-5 accent-neon" /><span>I accept the <Link href="/advertising-policy" className="link">advertising policy</Link> and <Link href="/refund-policy" className="link">refund policy</Link></span></label><div><Submit>Send for review</Submit></div></ActionForm>;
}
