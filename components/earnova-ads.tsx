"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const sizes = { wide: [728,90], mobile: [320,50], square: [300,250] } as const;
type Unit = keyof typeof sizes | "native" | "extra";
const publicPage = /^\/(?:$|(?:category|country|platform|blog)\/[^/]+\/?$|(?:blog|categories|countries|campaigns|opportunities|offers|finder|partners|influencers|advertise|about|how-we-verify)\/?$)/;
function Creative({unit,top,origin}:{origin:string;unit: Unit;top:boolean}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [nativeHeight,resize] = useState(300);
  useEffect(()=>{
    
    function receive(e:MessageEvent) {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const box = frame.current.closest("aside");
      if (box && e.data==="earnova-ad:empty") box.style.display="none";
      const h = e.data?.nativeHeight;
      if(unit === "native" && Number.isFinite(h) && h>0) resize(Math.min(1200,Math.ceil(h)));
    }
    window.addEventListener("message",receive);
    return ()=>window.removeEventListener("message",receive);
  },[unit]);
  const [width,height] = unit === "native" ? ["100%",nativeHeight] : unit === "extra" ? ["100%",300] : sizes[unit];
  return <aside aria-label="Advertisement" data-unit={unit} data-network="adsterra" className="no-print relative z-10 my-3 text-center">
    <p className="mb-2 text-xs text-muted">Advertisement</p>
    <iframe ref={frame} title="Advertisement" loading={top?"eager":"lazy"} sandbox={`allow-scripts allow-popups allow-popups-to-escape-sandbox${origin?" allow-same-origin":""}`} referrerPolicy="strict-origin-when-cross-origin" className="mx-auto block border-0" style={{width,height}} src={`${origin}/frame/bundle-${unit}`}/>
  </aside>;
}
export function EarnovaAds({position,origin=""}:{origin?:string;position:"top"|"bottom"|"extra"}) {
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const [width,setWidth] = useState(0);
  const [extra,setExtra] = useState(false);
  const eligible = publicPage.test(path);
  useEffect(()=>{
    if(!eligible || !box.current) return;
    const observer = new ResizeObserver(([entry])=>setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(box.current);
    return ()=>observer.disconnect();
  },[eligible]);
  useEffect(()=>{
    if(position!=="extra" || !eligible) return;
    setExtra(false);
    try {
      if(sessionStorage.getItem("earnova-extra")) return;
      const timer = setTimeout(()=>{
        try { sessionStorage.setItem("earnova-extra","1"); setExtra(true); } catch {}
      },5000);
      return ()=>clearTimeout(timer);
    } catch {}
  },[position,path,eligible]);
  if(!eligible) return null;
  const top = position === "top";
  const unit = top ? width>=728?"wide":width>=320?"mobile":"square"
    : position==="extra"?"extra":/^\/(platform|blog)\//.test(path) && width>=320 ? "square":"native";
  return <div ref={box} className="mx-auto w-full max-w-5xl">
    {width>=300 && (position!=="extra" || extra) && <>
      {position==="extra" && <button type="button" className="btn btn-line btn-sm" onClick={()=>setExtra(false)}>Close ad</button>}
      <Creative key={path+unit} unit={unit} top={top} origin={origin}/>
    </>}
  </div>;
}
