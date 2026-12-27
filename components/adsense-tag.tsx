"use client";
import { usePathname } from "next/navigation";

export const PRIVATE = /^\/(admin|dashboard|login|register|forgot|reset|verify|invoice|unsubscribe)(\/|$)/;
/** Google's site code. React places it in the page head. Account and payment pages never load it. */
export function AdSenseTag({ client }: { client: string }) {
  return PRIVATE.test(usePathname()) ? null : <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`} crossOrigin="anonymous" />;
}
