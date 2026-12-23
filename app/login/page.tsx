import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import { getUser, safeNext } from "@/lib/security";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Submit } from "@/components/client";
export const metadata = { title: "Sign in", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  const sp = await searchParams, next = sp.next ? safeNext(sp.next) : "";
  if (await getUser()) redirect(next || "/dashboard");
  return <AuthCard title="Sign in" text={sp.reset ? "Password changed. Sign in with the new one." : "Save platforms and track your applications and earnings."}><ActionForm action={login} className="space-y-4" keep><input type="hidden" name="next" value={next} /><label className="block"><span className="label">Email</span><input className="input" name="email" type="email" required autoComplete="email" /></label><label className="block"><span className="label">Password</span><input className="input" name="password" type="password" required autoComplete="current-password" /></label><Submit className="btn btn-go w-full">Sign in</Submit></ActionForm><p className="mt-5 flex justify-between text-[15px]"><Link href="/forgot" className="link">Forgot password</Link><Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">Create free account</Link></p></AuthCard>;
}
