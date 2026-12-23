import Link from "next/link";
import { redirect } from "next/navigation";
import { register } from "@/app/actions/auth";
import { geoCountry, getUser, safeNext } from "@/lib/security";
import { getCountries } from "@/lib/platforms";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Submit } from "@/components/client";
export const metadata = { title: "Create a free account", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, "");
  if (await getUser()) redirect(next || "/dashboard");
  const [c, geo] = await Promise.all([getCountries(), geoCountry()]);
  return <AuthCard title="Create a free account" text="Optional, and always free. You can browse everything without one."><ActionForm action={register} className="space-y-4" keep><input type="hidden" name="next" value={next} /><input name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden /><label className="block"><span className="label">Name</span><input className="input" name="name" required maxLength={80} autoComplete="name" /></label><label className="block"><span className="label">Email</span><input className="input" name="email" type="email" required autoComplete="email" /></label><label className="block"><span className="label">Password</span><input className="input" name="password" type="password" required minLength={10} autoComplete="new-password" aria-describedby="pw" /><span id="pw" className="mt-1 block text-sm text-muted">At least 10 characters.</span></label><label className="block"><span className="label">Country</span><select className="input" name="country" defaultValue={geo}><option value="">Prefer not to say</option>{c.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}</select></label><label className="flex gap-2.5 text-[15px]"><input type="checkbox" name="terms" required className="mt-1 size-4.5 shrink-0 accent-emerald" /><span>I accept the <Link className="link" href="/terms">terms</Link> and have read the <Link className="link" href="/privacy">privacy policy</Link>.</span></label><Submit className="btn btn-go w-full">Create account</Submit></ActionForm><p className="mt-5 text-[15px]">Already registered? <Link href="/login" className="link">Sign in</Link></p></AuthCard>;
}
