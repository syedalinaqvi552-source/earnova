import { SideNav } from "@/components/chrome";
import { Submit } from "@/components/client";
import { logout } from "@/app/actions/auth";
import { requireUser } from "@/lib/security";
export const metadata = { title: "Dashboard", robots: { index: false } };
export default async function L({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <div className="wrap grid gap-8 py-10 lg:grid-cols-[200px_1fr]"><aside><SideNav kind="user" /><form action={logout} className="mt-2 lg:mt-4"><Submit className="px-3 py-2 text-[15px] font-medium text-muted hover:text-ink">Sign out</Submit></form></aside><div className="min-w-0">{children}</div></div>;
}
