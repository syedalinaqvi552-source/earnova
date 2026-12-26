"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { Mark } from "./icons";
import { isStaff } from "@/lib/roles";

const NAV: [string, string][] = [["/opportunities", "Explore"], ["/categories", "Categories"], ["/countries", "Countries"], ["/campaigns", "Clipping"], ["/blog", "Guides"], ["/finder", "Finder"]];
export function ThemeToggle() {
  const flip = () => { const d = document.documentElement.classList.toggle("dark"); try { localStorage.setItem("theme", d ? "dark" : "light"); } catch {} };
  return <button type="button" onClick={flip} aria-label="Switch between light and dark mode" className="rounded-full p-2 text-muted hover:bg-soft hover:text-ink"><Moon className="size-5 dark:hidden" aria-hidden /><Sun className="hidden size-5 dark:block" aria-hidden /></button>;
}
export function Header({ user, unread }: { user: { name: string; role: string } | null; unread: number }) {
  const path = usePathname(); const [open, setOpen] = useState(false); const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } }; if (open) addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);
  // The highlight slides from one link to the next as you move through the site or point at the menu.
  const nav = useRef<HTMLElement>(null), glow = useRef<HTMLSpanElement>(null);
  const slide = (el?: HTMLElement | null) => { const g = glow.current; if (!g) return; const t = el ?? nav.current?.querySelector<HTMLElement>("[aria-current]"); g.style.opacity = t ? "1" : "0"; if (t) { g.style.width = `${t.offsetWidth}px`; g.style.transform = `translateX(${t.offsetLeft}px)`; } };
  useEffect(() => slide(), [path]);
  const active = (h: string) => path === h || path.startsWith(h + "/");
  const account = user ? (
    <><Link href={user.role === "admin" ? "/admin" : isStaff(user.role) ? "/admin/money" : "/dashboard"} className="btn btn-ink btn-sm">{user.role === "admin" ? "Admin" : isStaff(user.role) ? "Staff" : "Dashboard"}{unread > 0 && <span className="rounded-full bg-neon px-1.5 text-xs text-night" aria-label={`${unread} unread notifications`}>{unread}</span>}</Link></>
  ) : (<><Link href="/login" className="btn btn-sm hover:bg-soft">Sign in</Link><Link href="/register" className="btn btn-go btn-sm">Join free</Link></>);
  return (
    <header className="site-head sticky top-0 z-40 px-2 pt-2 sm:px-4 sm:pt-3">
      <div className="bar mx-auto flex h-14 w-full max-w-[1240px] items-center gap-5 rounded-2xl border px-3 pl-4 sm:h-[60px] sm:px-4">
        <Link href="/" className="font-display flex items-center gap-2 text-[20px] font-bold"><Mark className="size-8 transition duration-500 hover:rotate-90" />Earnova<span className="-ml-2 text-violet">.ai</span></Link>
        <nav ref={nav} aria-label="Main" onPointerLeave={() => slide()} className="relative hidden gap-0.5 lg:flex"><span ref={glow} aria-hidden className="absolute inset-y-0 left-0 rounded-full bg-violet-soft opacity-0 shadow-[inset_0_-1px_0_var(--color-neon)] transition-[transform,width,opacity] duration-400 ease-[cubic-bezier(.2,.9,.3,1)]" />{NAV.map(([h, t]) => <Link key={h} href={h} onPointerEnter={(e) => slide(e.currentTarget)} aria-current={active(h) ? "page" : undefined} className={`relative rounded-full px-3.5 py-1.5 text-[15px] font-medium transition ${active(h) ? "text-ink" : "text-muted hover:text-ink"}`}>{t}</Link>)}</nav>
        <div className="ml-auto flex items-center gap-2"><ThemeToggle /><div className="hidden items-center gap-1 sm:flex">{account}</div>
          <button ref={btn} type="button" className="rounded-full p-2 lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X className="size-6" /> : <Menu className="size-6" />}</button></div>
      </div>
      {open && <div id="menu" className="rise mx-auto mt-2 max-w-[1240px] rounded-2xl border border-line bg-pop px-5 shadow-2xl lg:hidden"><nav aria-label="Mobile" className="grid py-2">{NAV.map(([h, t]) => <Link key={h} href={h} className="border-b border-line py-3 text-lg font-semibold last:border-0">{t}</Link>)}<div className="flex gap-2 py-4 sm:hidden">{account}</div></nav></div>}
    </header>
  );
}
const dash = { user: [["/dashboard", "Overview"], ["/dashboard/saved", "Saved"], ["/dashboard/applications", "Applications"], ["/dashboard/earnings", "Earnings"], ["/dashboard/notifications", "Notifications"], ["/dashboard/influencer", "Influencer"], ["/dashboard/advertiser", "Advertiser"], ["/dashboard/profile", "Profile"]],
  admin: [["/admin", "Overview"], ["/admin/money", "Monetization"], ["/admin/traffic", "Traffic"], ["/admin/platforms", "Platforms"], ["/admin/import", "Import and export"], ["/admin/submissions", "Review queue"], ["/admin/maintenance", "Links and duplicates"], ["/admin/categories", "Categories"], ["/admin/countries", "Countries"], ["/admin/campaigns", "Campaigns"], ["/admin/posts", "Blog posts"], ["/admin/users", "Users"], ["/admin/subscribers", "Newsletter"], ["/admin/messages", "Messages"], ["/admin/settings", "Settings"]] } as const;
/** `money` holds the monetization pages this person may open. It replaces the main admin menu while they are inside that section. */
export function SideNav({ kind, badges = {}, money = [], owner }: { kind: "user" | "admin"; badges?: Record<string, number>; money?: [string, string][]; owner?: boolean }) {
  const path = usePathname(), inside = kind === "admin" && (!owner || /^\/admin\/(money|ads|affiliate-|cpa-|ad-packages|influencers|advertisers)/.test(path));
  const links: readonly (readonly [string, string])[] = inside ? [...(owner ? [["/admin", "← Main admin"] as const] : []), ...money] : dash[kind];
  return (
    <nav aria-label={inside ? "Monetization" : kind === "admin" ? "Admin" : "Dashboard"} className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:px-0">
      {links.map(([h, t]) => { const on = path === h || (h.split("/").length > 2 && h !== "/admin/money" && path.startsWith(h + "/")); return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-[15px] font-medium whitespace-nowrap ${on ? "bg-violet-soft text-ink shadow-[inset_2px_0_0_var(--color-neon)]" : "text-muted hover:bg-soft hover:text-ink"}`}>{t}{badges[h] ? <span className="rounded-full bg-neon px-1.5 text-xs font-bold text-night">{badges[h]}</span> : null}</Link>; })}
    </nav>
  );
}
