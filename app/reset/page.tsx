import { reset } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Submit } from "@/components/client";
export const metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" as const };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) { return <AuthCard title="Choose a new password"><ActionForm action={reset} className="space-y-4" keep><input type="hidden" name="token" value={(await searchParams).token ?? ""} /><label className="block"><span className="label">New password</span><input className="input" name="password" type="password" minLength={10} required autoComplete="new-password" /></label><Submit className="btn btn-go w-full">Change password</Submit></ActionForm></AuthCard>; }
