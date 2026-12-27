"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Mount a single homepage banner above the sticky navigation, outside the hero. */
export function TopBanner({ width, children }: { width: number; children: ReactNode }) {
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const header = document.querySelector("header.site-head");
    if (!header) return;
    const slot = document.createElement("div");
    slot.style.flex = "none";
    header.before(slot);
    function update() {
      setTarget(slot.clientWidth >= width ? slot : null);
    }
    const observer = new ResizeObserver(update);
    observer.observe(slot);
    update();
    return () => {
      observer.disconnect();
      slot.remove();
    };
  }, [width]);
  return target ? createPortal(children, target) : null;
}
