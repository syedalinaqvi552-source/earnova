import { SideNav } from "@/components/chrome";
import { Submit } from "@/components/client";
import { logout } from "@/app/actions/auth";
import { requireStaff } from "@/lib/security";
import { one } from "@/lib/db";
import { can, MONEY_NAV } from "@/lib/roles";
export const metadata = { title: "Admin", robots: { index: false } };
export default async function L({ children }: { children: React.ReactNode }) {
  const me = await requireStaff();
  const n = (await one<Record<string, number>>("select (select count(*)::int from submissions where status='pending') s, (select count(*)::int from messages where status='open') m, (select count(*)::int from influencers where status='pending') i, (select count(*)::int from withdrawals where status='requested') r, (select count(*)::int from fraud_flags where status='open') f, (select count(*)::int from sponsor_campaigns where status='submitted') c, (select count(*)::int from payments where status='submitted') p, (select count(*)::int from advertisers where status='pending') a"))!;
  const badges = { "/admin/submissions": n.s, "/admin/messages": n.m, "/admin/money": n.i + n.r + n.f + n.c + n.p + n.a, "/admin/money/influencers": n.i, "/admin/money/withdrawals": n.r, "/admin/money/fraud": n.f, "/admin/money/sponsored": n.c, "/admin/money/transactions": n.p, "/admin/money/advertisers": n.a };
  return <div className="mx-auto grid w-full max-w-[1440px] gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[210px_1fr]"><aside><SideNav kind="admin" owner={me.role === "admin"} badges={badges} money={MONEY_NAV.filter(([, , a]) => can(me.role, a)).map(([h, t]) => [h, t])} /><form action={logout} className="mt-3"><Submit className="px-3 py-2 text-[15px] font-medium text-muted hover:text-ink">Sign out</Submit></form></aside><div className="min-w-0">{children}</div></div>;
}
