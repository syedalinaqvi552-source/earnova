import * as T from "three";
import { free, lights, renderer, studio } from "./kit";
import { animate, build, REST, VIEW } from "./models";

type Stage = ReturnType<typeof make>;
let shared: Stage | null = null;
/** One WebGL canvas for the whole page. It moves into whichever model is being used, so 24 cards never need 24 contexts. */
function make() {
  const canvas = document.createElement("canvas"); canvas.className = "absolute inset-0 size-full"; canvas.setAttribute("aria-hidden", "true");
  const gl = renderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(VIEW.fov, 1, 0.1, 50); cam.position.z = VIEW.z; scene.environment = studio(gl); scene.add(lights());
  const cache = new Map<string, T.Group>(); let host: HTMLElement | null = null, model: T.Group | null = null, raf = 0, t = 0, prev = 0, leaving = false, onEnd = () => {};
  const aim = { x: 0, y: 0 }; let turn = 0, drift = false, drag: number | null = null;
  const finish = () => { cancelAnimationFrame(raf); if (model) scene.remove(model); onEnd(); canvas.remove(); host = null; model = null; };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick); const dt = Math.min((now - prev) / 1000, 0.05); prev = now; if (!model || !host) return;
    if (!host.isConnected) return finish();
    t += leaving ? 0 : dt; const k = Math.min(1, dt * (leaving ? 9 : 5)), tx = REST.x + (leaving ? 0 : aim.y * 0.35), ty = REST.y + (leaving ? 0 : (aim.x > 0 ? aim.x * 0.95 : aim.x * 0.35) + turn + (drift ? Math.sin(t * 0.5) * 0.45 : 0));
    model.rotation.x += (tx - model.rotation.x) * k; model.rotation.y += (ty - model.rotation.y) * k; animate(model, leaving ? 0 : t, dt); gl.render(scene, cam);
    if (leaving && Math.abs(ty - model.rotation.y) < 0.015) finish();
  };
  return {
    lost: () => gl.getContext().isContextLost(),
    get host() { return host; },
    enter(el: HTMLElement, name: string, end: () => void, o: { drift?: boolean } = {}) {
      if (host === el) { leaving = false; return; } if (host) finish();
      host = el; onEnd = end; leaving = false; t = 0; turn = 0; drift = !!o.drift; aim.x = aim.y = 0;
      model = cache.get(name) ?? build(name); cache.set(name, model); if (cache.size > 8) { const [k, old] = cache.entries().next().value!; if (old !== model) { cache.delete(k); free(old); } }
      model.rotation.set(REST.x, REST.y, 0); scene.add(model);
      const s = el.clientWidth; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(s, s, false); el.append(canvas); gl.render(scene, cam); prev = performance.now(); raf = requestAnimationFrame(tick);
    },
    aim(x: number, y: number) { aim.x = x; aim.y = y; },
    grab(x: number | null) { if (x !== null && drag !== null) turn += (x - drag) * 0.012; drag = x; },
    leave(el: HTMLElement, now = false) { if (host !== el) return; if (now) finish(); else leaving = true; },
  };
}
export const stage = () => (shared && !shared.lost() ? shared : (shared = make()));
