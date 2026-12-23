import { AudioLines, BrainCircuit, BriefcaseBusiness, CalendarCheck, Clapperboard, ClipboardList, Gamepad2, Globe, GraduationCap, Headphones, Languages, Link2, ListChecks, Megaphone, Mic, Microscope, MonitorSmartphone, Package, PenTool, Shirt, Sparkles, Sprout, Tags, Users, Video } from "lucide-react";
const MAP: Record<string, typeof Sparkles> = { AudioLines, BrainCircuit, BriefcaseBusiness, CalendarCheck, Clapperboard, ClipboardList, Gamepad2, Globe, GraduationCap, Headphones, Languages, Link2, ListChecks, Megaphone, Mic, Microscope, MonitorSmartphone, Package, PenTool, Shirt, Sprout, Tags, Users, Video };
export function CatIcon({ name, className = "size-5" }: { name: string; className?: string }) {
  const I = MAP[name] ?? Sparkles;
  return <I className={className} aria-hidden />;
}
/** Brand mark : a four-point star held inside a tilted orbit, the same star that appears on every coin. */
export function Mark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs><linearGradient id="mk" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#A855F7" /><stop offset="1" stopColor="#D946EF" /></linearGradient></defs>
      <path d="M33.900 10.600C27.900 4.400 15.700 12.600 8.900 22 4.900 27.600 4.300 32.400 7.100 34" fill="none" stroke="#7C3AED" strokeWidth="2.400" strokeLinecap="round" />
      <path d="M20 3.500c1.300 10 6.500 15.200 16.500 16.500-10 1.300-15.200 6.500-16.500 16.500-1.300-10-6.500-15.200-16.500-16.500 10-1.300 15.200-6.500 16.500-16.500Z" fill="url(#mk)" />
      <path d="M33.900 10.600c3.300 3.600.2 10.300-5.600 15.800C20.900 33.400 11.600 36.700 7.100 34" fill="none" stroke="#22D3EE" strokeWidth="2.400" strokeLinecap="round" />
    </svg>
  );
}
