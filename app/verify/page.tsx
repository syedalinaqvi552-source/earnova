import Link from "next/link";
import { one, q } from "@/lib/db";
import { sha } from "@/lib/security";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Submit } from "@/components/client";
import type { FormState } from "@/app/actions/auth";
export const metadata = { title: "Confirm email", robots: { index: false }, referrer: "no-referrer" as const };
async function confirm(_: FormState, f: FormData): Promise<FormState> {
  "use server";
  const t = await one<{ user_id: number }>("delete from tokens where token_hash = $1 and kind = 'verify' and expires_at > now() returning user_id", [sha(String(f.get("token")))]);
  if (!t) return { error: "This link has expired or was already used. You can request another from your profile." };
  await q("update users set email_verified = true where id = $1", [t.user_id]);
  return { ok: "Your email address is confirmed." };
}
// A button is used because mail scanners open links automatically and would use up the token.
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) { return <AuthCard title="Confirm your email address"><ActionForm action={confirm} keep><input type="hidden" name="token" value={(await searchParams).token ?? ""} /><Submit className="btn btn-go w-full">Confirm</Submit></ActionForm><p className="mt-5"><Link href="/dashboard" className="link">Go to dashboard</Link></p></AuthCard>; }
