"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { Mark } from "./icons";

const NAV: [string, string][] = [["/opportunities", "Explore"], ["/categories", "Categories"], ["/countries", "Countries"], ["/campaigns", "Clipping"], ["/blog", "Guides"], ["/finder", "Finder"]];
export function ThemeToggle() {
  const flip = () => { const d = document.documentElement.classList.toggle("dark"); try { localStorage.setItem("theme", d ? "dark" : "light"); } catch {} };
  return <button type="button" onClick={flip} aria-label="Switch between light and dark mode" className="rounded-full p-2 text-muted hover:bg-soft hover:text-ink"><Moon className="size-5 dark:hidden" aria-hidden /><Sun className="hidden size-5 dark:block" aria-hidden /></button>;
}
export function Header({ user, unread }: { user: { name: string; role: string } | null; unread: number }) {
  const path = usePathname(); const [open, setOpen] = useState(false); const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } }; if (open) addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);
  const active = (h: string) => path === h || path.startsWith(h + "/");
  const account = user ? (
    <><Link href={user.role === "admin" ? "/admin" : "/dashboard"} className="btn btn-ink btn-sm">{user.role === "admin" ? "Admin" : "Dashboard"}{unread > 0 && <span className="rounded-full bg-emerald px-1.5 text-xs text-navy" aria-label={`${unread} unread notifications`}>{unread}</span>}</Link></>
  ) : (<><Link href="/login" className="btn btn-sm hover:bg-soft">Sign in</Link><Link href="/register" className="btn btn-ink btn-sm">Create free account</Link></>);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/92 backdrop-blur-md">
      <div className="wrap flex h-16 items-center gap-6">
        <Link href="/" className="flex items-center gap-2 font-display text-[21px] font-extrabold tracking-tight"><Mark className="size-7" />Earnova<span className="-ml-2 text-go">.ai</span></Link>
        <nav aria-label="Main" className="hidden gap-1 lg:flex">{NAV.map(([h, t]) => <Link key={h} href={h} aria-current={active(h) ? "page" : undefined} className={`rounded-full px-3 py-1.5 text-[15px] font-medium transition ${active(h) ? "bg-soft text-ink" : "text-muted hover:text-ink"}`}>{t}</Link>)}</nav>
        <div className="ml-auto flex items-center gap-2"><ThemeToggle /><div className="hidden items-center gap-1 sm:flex">{account}</div>
          <button ref={btn} type="button" className="rounded-full p-2 lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X className="size-6" /> : <Menu className="size-6" />}</button></div>
      </div>
      {open && <div id="menu" className="border-t border-line bg-bg lg:hidden"><nav aria-label="Mobile" className="wrap grid py-3">{NAV.map(([h, t]) => <Link key={h} href={h} className="border-b border-line py-3 text-lg font-semibold last:border-0">{t}</Link>)}<div className="flex gap-2 py-4 sm:hidden">{account}</div></nav></div>}
    </header>
  );
}
const dash = { user: [["/dashboard", "Overview"], ["/dashboard/saved", "Saved"], ["/dashboard/applications", "Applications"], ["/dashboard/earnings", "Earnings"], ["/dashboard/notifications", "Notifications"], ["/dashboard/influencer", "Influencer"], ["/dashboard/profile", "Profile"]],
  admin: [["/admin", "Overview"], ["/admin/traffic", "Traffic"], ["/admin/platforms", "Platforms"], ["/admin/import", "Import and export"], ["/admin/submissions", "Review queue"], ["/admin/maintenance", "Links and duplicates"], ["/admin/categories", "Categories"], ["/admin/countries", "Countries"], ["/admin/campaigns", "Campaigns"], ["/admin/posts", "Blog posts"], ["/admin/ads", "Advertisements"], ["/admin/influencers", "Influencers"], ["/admin/referrals", "Referrals and payouts"], ["/admin/users", "Users"], ["/admin/subscribers", "Newsletter"], ["/admin/messages", "Messages"], ["/admin/settings", "Settings"]] } as const;
export function SideNav({ kind, badges = {} }: { kind: "user" | "admin"; badges?: Record<string, number> }) {
  const path = usePathname();
  return (
    <nav aria-label={kind === "admin" ? "Admin" : "Dashboard"} className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:px-0">
      {dash[kind].map(([h, t]) => { const on = path === h || (h.split("/").length > 2 && path.startsWith(h + "/")); return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-[15px] font-medium whitespace-nowrap ${on ? "bg-ink text-bg" : "text-muted hover:bg-soft hover:text-ink"}`}>{t}{badges[h] ? <span className="rounded-full bg-emerald px-1.5 text-xs font-bold text-navy">{badges[h]}</span> : null}</Link>; })}
    </nav>
  );
}
