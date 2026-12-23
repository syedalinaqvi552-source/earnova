import { AudioLines, BrainCircuit, BriefcaseBusiness, CalendarCheck, Clapperboard, ClipboardList, Gamepad2, Globe, GraduationCap, Headphones, Languages, Link2, ListChecks, Megaphone, Mic, Microscope, MonitorSmartphone, Package, PenTool, Shirt, Sparkles, Sprout, Tags, Users, Video } from "lucide-react";
const MAP: Record<string, typeof Sparkles> = { AudioLines, BrainCircuit, BriefcaseBusiness, CalendarCheck, Clapperboard, ClipboardList, Gamepad2, Globe, GraduationCap, Headphones, Languages, Link2, ListChecks, Megaphone, Mic, Microscope, MonitorSmartphone, Package, PenTool, Shirt, Sprout, Tags, Users, Video };
export function CatIcon({ name, className = "size-5" }: { name: string; className?: string }) {
  const I = MAP[name] ?? Sparkles;
  return <I className={className} aria-hidden />;
}
/** Brand mark: a rising star built from two facing strokes. */
export function Mark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <path d="M20 2c1.6 10.6 7.4 16.4 18 18-10.6 1.6-16.4 7.4-18 18-1.6-10.6-7.4-16.4-18-18 10.6-1.6 16.4-7.4 18-18Z" fill="#10B981" />
      <path d="M20 2c1.6 10.6 7.4 16.4 18 18H20Z" fill="#8B5CF6" />
    </svg>
  );
}
