"use client";
import { useEffect, useRef } from "react";

/** Shows one outside unit from /frame/[id]. If the network sends nothing, the whole box is removed instead of staying blank. */
export function AdFrame({ src, own, width, height, className = "" }: { src: string; own: boolean; width: number | string; height: number; className?: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const el = ref.current, box = el?.closest("aside");
    if (!el || !box) return;
    const heard = (e: MessageEvent) => {
      if (e.source !== el.contentWindow) return;
      const tall = Number(e.data?.nativeHeight); // a native unit reports how tall it is
      if (tall > 0) el.style.height = `${Math.min(Math.max(tall, 60), 700)}px`;
      if (e.data === "earnova-ad:empty" || e.data === "earnova-ad:filled") box.style.display = e.data === "earnova-ad:empty" ? "none" : "";
    };
    addEventListener("message", heard);
    el.src = src; // set here so that no message is missed
    return () => removeEventListener("message", heard);
  }, [src]);
  // allow-same-origin gives the unit its own storage. It is safe only because `own` means the frame has a different address from this page.
  return <iframe ref={ref} title="Advertisement" loading="lazy" sandbox={`allow-scripts allow-popups allow-popups-to-escape-sandbox${own ? " allow-same-origin" : ""}`}
    className={`block max-w-full border-0 ${className}`} style={{ width, height, colorScheme: "light" }} />;
}
