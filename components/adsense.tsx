"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
/** A responsive AdSense unit. If Google has nothing to show, `children` takes its place. */
export function AdSense({ client, slot, height, children }: { client: string; slot: string; height: number; children?: React.ReactNode }) {
  const ref = useRef<HTMLModElement>(null), [empty, setEmpty] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!el.dataset.adsbygoogleStatus && !el.dataset.asked) { el.dataset.asked = "1"; try { ((window as any).adsbygoogle ??= []).push({}); } catch {} }
    const o = new MutationObserver(() => { if (el.dataset.adStatus === "unfilled") setEmpty(true); });
    o.observe(el, { attributes: true, attributeFilter: ["data-ad-status"] });
    return () => o.disconnect();
  }, []);
  return (
    <div style={{ minHeight: height }}><Script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`} crossOrigin="anonymous" strategy="lazyOnload" />
      <ins ref={ref} className="adsbygoogle" style={{ display: empty ? "none" : "block", minHeight: height }} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />{empty && children}</div>
  );
}
