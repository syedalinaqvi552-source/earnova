"use client";
import { useEffect, useRef } from "react";
import { capable, idle } from "./three/capable";

const NAMES = new Set("AudioLines BrainCircuit BriefcaseBusiness CalendarCheck Clapperboard ClipboardList Gamepad2 Globe GraduationCap Headphones Languages Link2 ListChecks Megaphone Mic Microscope MonitorSmartphone Package PenTool Shirt Sparkles Sprout Tags Users Video".split(" "));
/**
 * A 3D object for a category. The compressed still shows at once and is all that weaker devices get.
 * On hover (or while in view, with `live`) the real model takes its place and follows the pointer.
 */
export function Model({ icon, live, className = "", eager }: { icon: string; live?: boolean; className?: string; eager?: boolean }) {
  const name = NAMES.has(icon) ? icon : "Sparkles", box = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = box.current!, area = live ? el : (el.closest<HTMLElement>("[data-model-area]") ?? el), ac = new AbortController(), o = { signal: ac.signal };
    let want = false, st: Awaited<ReturnType<typeof load>> | null = null;
    const load = async () => (await import("./three/stage")).stage();
    const show = (on: boolean) => { if (img.current) img.current.style.opacity = on ? "0" : "1"; };
    const start = async () => { want = true; if (!capable()) return; try { st = await load(); if (want && el.isConnected && st.host !== el) { st.enter(el, name, () => show(false), { drift: live }); show(true); } else if (want) st.enter(el, name, () => show(false)); } catch { /* the still remains */ } };
    const aim = (e: PointerEvent) => { const r = area.getBoundingClientRect(); st?.host === el && st.aim(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); };
    let io: IntersectionObserver | undefined;
    if (live) {
      io = new IntersectionObserver(([e]) => { if (e.isIntersecting) idle(() => { want = true; start(); }); else { want = false; st?.leave(el, true); } }, { threshold: 0.2 }); io.observe(el);
      addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") aim(e); st?.host === el && st.grab(el.dataset.drag ? e.clientX : null); }, o);
      el.addEventListener("pointerdown", () => (el.dataset.drag = "1"), o); addEventListener("pointerup", () => delete el.dataset.drag, o); addEventListener("pointercancel", () => delete el.dataset.drag, o);
      el.addEventListener("pointerenter", () => { if (st && st.host !== el) start(); }, o);
    } else {
      area.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") start(); }, o); area.addEventListener("pointermove", aim, o);
      area.addEventListener("pointerleave", () => { want = false; st?.leave(el); }, o);
    }
    return () => { want = false; ac.abort(); io?.disconnect(); st?.leave(el, true); };
  }, [name, live]);
  return <div ref={box} className={`model relative aspect-square ${live ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""} ${className}`}><img ref={img} src={`/3d/${name}.webp`} alt="" width={400} height={400} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} className="size-full object-contain select-none" /></div>;
}
