import { SideNav } from "@/components/chrome";
import { Submit } from "@/components/client";
import { logout } from "@/app/actions/auth";
import { requireAdmin } from "@/lib/security";
import { one } from "@/lib/db";
export const metadata = { title: "Admin", robots: { index: false } };
export default async function L({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const n = (await one<{ s: number; m: number; i: number; r: number }>("select (select count(*)::int from submissions where status='pending') s, (select count(*)::int from messages where status='open') m, (select count(*)::int from influencers where status='pending') i, (select count(*)::int from withdrawals where status='requested') r"))!;
  return <div className="mx-auto grid w-full max-w-[1440px] gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[210px_1fr]"><aside><SideNav kind="admin" badges={{ "/admin/submissions": n.s, "/admin/messages": n.m, "/admin/influencers": n.i, "/admin/referrals": n.r }} /><form action={logout} className="mt-3"><Submit className="px-3 py-2 text-[15px] font-medium text-muted hover:text-ink">Sign out</Submit></form></aside><div className="min-w-0">{children}</div></div>;
}
