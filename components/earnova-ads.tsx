"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AdFrame } from "./ad-frame";
import { PRIVATE } from "./adsense-tag";

type Props = { slots: number; frameOrigin: string; place: "top" | "bottom" };
/** The owner's own Adsterra units: one banner above the header, then a native unit and the optional extra unit below the content. */
export function EarnovaAds({ slots, frameOrigin, place }: Props) {
  const hidden = PRIVATE.test(usePathname()), [banner, setBanner] = useState<"wide" | "mobile" | null>(null), [extra, setExtra] = useState(false);
  useEffect(() => {
    if (place === "top") return setBanner(document.documentElement.clientWidth >= 760 ? "wide" : "mobile"); // decided in the browser, so the page always matches the server's version
    if (slots < 3 || hidden) return;
    try { if (sessionStorage.getItem("earnova_extra")) return; sessionStorage.setItem("earnova_extra", "1"); } catch { return; }
    setExtra(true);
  }, [place, slots, hidden]);
  if (hidden || slots < 1) return null;
  const at = (name: string) => ({ src: `${frameOrigin}/frame/${name}`, own: !!frameOrigin });
  const label = <p className="text-[10px] leading-4 text-muted">Advertisement</p>;
  if (place === "top") return (
    <aside aria-label="Advertisement" data-network="adsterra" className="no-print relative z-10 mx-auto min-h-[74px] w-full pt-1 pb-1 text-center min-[760px]:min-h-[114px]">
      {label}{banner && <AdFrame {...at(banner)} width={banner === "wide" ? 728 : 320} height={banner === "wide" ? 90 : 50} className="mx-auto" />}
    </aside>
  );
  return (
    <div className="no-print wrap">
      {slots >= 2 && <aside aria-label="Advertisement" data-network="adsterra" className="card mt-20 overflow-hidden bg-soft px-4 pt-2 pb-4">{label}<AdFrame {...at("native")} width="100%" height={250} /></aside>}
      {extra && <aside aria-label="Advertisement" data-network="adsterra" className="mt-8 text-center">{label}<AdFrame {...at("extra")} width={300} height={250} className="mx-auto" /></aside>}
    </div>
  );
}
