/** The owner's Adsterra units. These keys are public: they appear in every page that shows the unit. */
export const UNIT_HOST = "bauval.org";
const keys = {
  wide: "52602f1934e5a3149934d890b584217c",
  mobile: "baf0ffaf388a17a51bfc554415660ff0",
  square: "a3ab94aeb6430d440056b697182541ed",
  native: "b997e8250494480bccad890adf6ed16f",
  extra: "1c85885ddbbe349d124d380d86861306"
};
const sizes = { wide: [728,90], mobile: [320,50], square: [300,250] } as const;
type Unit = keyof typeof keys;
export function bundleHtml(name: string) {
  if (!Object.hasOwn(keys,name)) return null;
  const unit = name as Unit;
  const id = keys[unit], host = `https://${UNIT_HOST}`;
  const start = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:transparent}html{color-scheme:light}</style><body><script>
  (()=>{let tries=0;const timer=setInterval(()=>{
    const filled=[...document.querySelectorAll("iframe,img,a,ins,video,canvas,object,embed")].some(e=>e.offsetWidth>1&&e.offsetHeight>1);
    if(filled || ++tries>=24){parent.postMessage("earnova-ad:"+(filled?"filled":"empty"),"*");clearInterval(timer)}
  },500)})()</script>`;
  if (unit === "native") return start + `<script async fetchpriority="high" data-cfasync="false" src="${host}/21/${id}"></script><div id="container-${id}"></div>
    <script>new ResizeObserver(()=>{if(document.querySelector("#container-${id} *"))document.body.style.background="#fff";parent.postMessage({nativeHeight:document.body.offsetHeight},"*")}).observe(document.body)</script>`;
  if (unit === "extra") return start + `<script data-cfasync="false" src="${host}/14/${id}"></script>`;
  const [width,height] = sizes[unit];
  return start + `<script>var atOptions={key:"${id}",format:"iframe",height:${height},width:${width},params:{}}</script><script data-cfasync="false" src="${host}/22/${id}"></script>`;
}
