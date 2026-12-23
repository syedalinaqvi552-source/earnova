"use client";
import Script from "next/script";
import { useEffect } from "react";
export function AdSense({ client, slot, height }: { client: string; slot: string; height: number }) {
  useEffect(() => { try { ((window as any).adsbygoogle ??= []).push({}); } catch {} }, []);
  return (<><Script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`} crossOrigin="anonymous" strategy="lazyOnload" /><ins className="adsbygoogle block p-2" style={{ display: "block", minHeight: height }} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" /></>);
}
