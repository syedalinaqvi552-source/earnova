"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { capable, forced, idle } from "./three/capable";

type Props = { logos: { slug: string; name: string }[]; countries: { code: string; name: string; slug: string }[]; children?: React.ReactNode };
/** Interactive globe. A still of the same scene is part of the page, and stays when live 3D is not suitable. */
export function HeroGlobe({ logos, countries, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), anchor = useRef<HTMLDivElement>(null), still = useRef<HTMLImageElement>(null), tip = useRef<HTMLSpanElement>(null), floats = useRef<HTMLElement[]>([]);
  const router = useRouter();
  useEffect(() => {
    let stop: (() => void) | undefined, gone = false;
    if (!capable()) return;
    const swap = (on: boolean) => { if (canvas.current) canvas.current.style.opacity = on ? "1" : "0"; if (still.current) still.current.style.opacity = on ? "0" : "1"; if (!on) { floats.current.forEach((f) => f?.removeAttribute("style")); if (tip.current) tip.current.style.opacity = "0"; } anchor.current?.toggleAttribute("data-live", on); };
    idle(async () => {
      if (gone) return;
      try {
        const { startHero } = await import("./three/hero"); if (gone) return;
        const end = await startHero(canvas.current!, { anchor: anchor.current!, floats: floats.current.filter((f) => f && f.offsetParent), tip: tip.current!, countries, open: (s) => router.push(`/country/${s}`), ready: () => swap(true), giveUp: () => swap(false), force: forced() });
        if (gone) end(); else stop = end;
      } catch { swap(false); }
    });
    return () => { gone = true; stop?.(); };
  }, [countries, router]);
  return (
    <>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-1000" />
      <div ref={anchor} className="relative mx-auto aspect-square w-full max-w-[640px] lg:-mr-6 lg:w-[108%] lg:max-w-none">
        <div className="pointer-events-none absolute top-1/2 left-1/2 -z-20 size-[118%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(168,85,247,.42),rgba(124,58,237,.16)_42%,transparent_68%)]" />
        <img ref={still} src="/3d/globe.webp" alt="" width={1240} height={1240} fetchPriority="high" className="pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[200%] max-w-none -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700" />
        <div data-grab className="absolute inset-[14%] cursor-grab touch-pan-y rounded-full" aria-hidden />

        <ul aria-label="Some platforms in the directory">{logos.map((l, i) => { const a = (i / logos.length) * Math.PI * 2 + 0.5; return <li key={l.slug} ref={(e) => { if (e) floats.current[i] = e; }} className="orbit-logo absolute" style={{ "--x": `${50 + Math.cos(a) * 45}%`, "--y": `${50 + Math.sin(a) * 27}%`, "--d": `${-i * 0.9}s` } as React.CSSProperties}><Link href={`/platform/${l.slug}`} title={l.name} className="glass block rounded-2xl p-1.5 transition hover:scale-110 hover:border-cyan"><img src={`/logo/${l.slug}`} alt={l.name} width={36} height={36} className="size-8 rounded-[10px] bg-white object-contain p-0.5 sm:size-9" /></Link></li>; })}</ul>
        <span ref={tip} aria-hidden className="glass pointer-events-none absolute top-1/2 left-1/2 z-10 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap opacity-0" />
        {children}
      </div>
    </>
  );
}

