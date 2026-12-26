"use client";
import { useEffect, useRef } from "react";
/** Reports one view after half of the item has been on screen for a full second. */
export function Seen({ kind, id, place, children, className }: { kind: "ad" | "sponsor"; id: number; place: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const o = new IntersectionObserver(([e]) => {
      clearTimeout(t);
      if (e.isIntersecting) t = setTimeout(() => { o.disconnect(); navigator.sendBeacon?.("/api/seen", JSON.stringify({ kind, id, place })); }, 1000);
    }, { threshold: 0.5 });
    if (ref.current) o.observe(ref.current);
    return () => { clearTimeout(t); o.disconnect(); };
  }, [kind, id, place]);
  return <div ref={ref} className={className}>{children}</div>;
}
