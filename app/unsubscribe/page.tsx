import { one } from "@/lib/db";
import { AuthCard } from "@/components/auth-card";
import { ActionForm, Submit } from "@/components/client";
import type { FormState } from "@/app/actions/auth";
export const metadata = { title: "Unsubscribe", robots: { index: false } };
async function stop(_: FormState, f: FormData): Promise<FormState> {
  "use server";
  const r = await one("update subscribers set status = 'unsubscribed' where token = $1 returning id", [String(f.get("token"))]);
  return r ? { ok: "You will not receive any more newsletters." } : { error: "This link is not valid. Contact us and we will remove you." };
}
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) { return <AuthCard title="Unsubscribe from the newsletter"><ActionForm action={stop} keep><input type="hidden" name="token" value={(await searchParams).token ?? ""} /><Submit className="btn btn-ink w-full">Unsubscribe</Submit></ActionForm></AuthCard>; }
