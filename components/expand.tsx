"use client";
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
export function Expand({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, set] = useState(false), id = useId();
  return <div className="relative z-10 mt-4"><button type="button" aria-expanded={open} aria-controls={id} onClick={() => set(!open)} className="flex items-center gap-1.5 text-sm font-semibold text-violet hover:text-ink">{label}<ChevronDown className={`size-4 transition duration-300 ${open ? "rotate-180" : ""}`} aria-hidden /></button><div id={id} className="fold" data-open={open || undefined} inert={!open}><div className="overflow-hidden"><div className="pt-3 text-[15px] leading-relaxed text-muted">{children}</div></div></div></div>;
}
