"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { inView, stagger } from "motion";
import { animate } from "motion/mini";

/** Pointer-driven tilt and light for [data-tilt], and scroll reveals for [data-reveal] and [data-stagger]. Content is visible without it. */
export function Fx() {
  const path = usePathname();
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let on: HTMLElement | null = null, raf = 0;
    const clear = (e: HTMLElement) => { e.style.removeProperty("--rx"); e.style.removeProperty("--ry"); };
    const move = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest?.<HTMLElement>("[data-tilt]") ?? null; if (on && on !== t) clear(on); on = t; if (!t) return;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, k = Number(t.dataset.tilt) || 5; t.style.setProperty("--ry", `${((x - 0.5) * 2 * k).toFixed(2)}deg`); t.style.setProperty("--rx", `${((0.5 - y) * 2 * k).toFixed(2)}deg`); t.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`); t.style.setProperty("--my", `${(y * 100).toFixed(1)}%`); });
    };
    addEventListener("pointermove", move, { passive: true }); return () => { removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stops: (() => void)[] = [], from = "perspective(1000px) translateY(44px) rotateX(9deg)";
    document.querySelectorAll<HTMLElement>("[data-reveal], [data-stagger]").forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight * 0.92) return;
      const parts = el.hasAttribute("data-stagger") ? ([...el.children] as HTMLElement[]) : [el]; const reset = () => parts.forEach((p) => { p.style.opacity = ""; p.style.transform = ""; });
      parts.forEach((p) => { p.style.opacity = "0"; });
      stops.push(inView(el, () => { const a = animate(parts, { opacity: [0, 1], transform: [from, "none"] }, { duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: parts.length > 1 ? stagger(0.045) : 0 }); a.then(() => { a.cancel?.(); reset(); }); }, { amount: Math.min(0.15, 80 / Math.max(80, el.offsetHeight)) }), reset);
    });
    return () => stops.forEach((s) => s());
  }, [path]);
  return null;
}
