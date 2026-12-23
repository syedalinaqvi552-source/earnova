import * as T from "three";
import { C, coin, free, lights, mats, renderer, ring, studio } from "./kit";
import { COORDS } from "./coords";

export type HeroOpts = {
  /** Renders one transparent square frame at this size and returns the canvas. Used by scripts/render-3d.mjs. */
  still?: number; land?: ArrayBuffer;
  anchor?: HTMLElement; floats?: HTMLElement[]; tip?: HTMLElement; countries?: { code: string; name: string; slug: string }[];
  open?: (slug: string) => void; ready?: () => void; giveUp?: () => void; force?: boolean;
};
const rad = Math.PI / 180;
const point = (lat: number, lng: number, r = 1) => new T.Vector3(Math.cos(lat * rad) * Math.sin(lng * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lng * rad)).multiplyScalar(r);
/** The globe's radius as a share of the anchor's width. */
export const GLOBE = 0.31;

const rim = (color: string, power: number, strength: number, side: T.Side = T.FrontSide) => new T.ShaderMaterial({
  uniforms: { c: { value: new T.Color(color) }, base: { value: new T.Color("#0d0524") } }, transparent: side === T.BackSide, side, depthWrite: side !== T.BackSide, blending: side === T.BackSide ? T.AdditiveBlending : T.NormalBlending,
  vertexShader: "varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
  fragmentShader: side === T.BackSide
    ? `uniform vec3 c; varying vec3 n; varying vec3 v; void main(){ float f = pow(clamp(-dot(n,v)*1.35,0.,1.), ${power.toFixed(1)}); gl_FragColor = vec4(c * f * ${strength.toFixed(2)}, f); }`
    : `uniform vec3 c; uniform vec3 base; varying vec3 n; varying vec3 v; void main(){ float f = pow(1.-clamp(dot(n,v),0.,1.), ${power.toFixed(1)}); float l = clamp(dot(n, normalize(vec3(-.6,.7,.6))),0.,1.); vec3 k = mix(c, vec3(.85,.28,.94), smoothstep(-.5,.9,n.x-n.y*.5)); gl_FragColor = vec4(base + vec3(.16,.05,.36)*l*l + k*f*${strength.toFixed(2)}, 1.); }`,
});
const orbit = (R: number, r: number, a: string, b: string) => {
  const m = new T.Mesh(new T.TorusGeometry(R, r, 8, 220), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: new T.Color(a) }, b: { value: new T.Color(b) } },
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "uniform float t; uniform vec3 a; uniform vec3 b; varying vec2 u; void main(){ float k = fract(u.x - t); float comet = pow(k, 9.); vec3 c = mix(a, b, .5 + .5*sin(u.x*6.283)); gl_FragColor = vec4(c*(.75 + comet*2.4), .75 + comet*.25); }" }));
  return m;
};

export async function startHero(canvas: HTMLCanvasElement, o: HeroOpts): Promise<any> {
  const land = new Int16Array(o.land ?? (await (await fetch("/3d/land.bin")).arrayBuffer()));
  const phone = !o.still && innerWidth < 768;
  const gl = renderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 60), D = 8;
  scene.environment = studio(gl); scene.add(lights()); cam.position.z = D;
  const world = new T.Group(), globe = new T.Group(); scene.add(world); world.add(globe); world.rotation.z = -0.12;

  // Globe: dark glass core, glowing edge, and real continents drawn as dots.
  globe.add(new T.Mesh(new T.SphereGeometry(0.985, 64, 48), rim(C.purple, 2.6, 0.95)));
  world.add(new T.Mesh(new T.SphereGeometry(1.2, 48, 32), rim(C.purple, 3, 0.9, T.BackSide)));
  const n = land.length / 2, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { point(land[i * 2] / 100, land[i * 2 + 1] / 100, 1.004).toArray(pos, i * 3); seed[i] = Math.random(); }
  const dots = new T.BufferGeometry(); dots.setAttribute("position", new T.BufferAttribute(pos, 3)); dots.setAttribute("seed", new T.BufferAttribute(seed, 1));
  const dotMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, size: { value: 5 } },
    vertexShader: "attribute float seed; uniform float t; uniform float size; varying float f; varying vec3 c; void main(){ vec3 n = normalize(normalMatrix*position); f = smoothstep(.02,.5,n.z); float tw = .75 + .25*sin(t*1.5 + seed*40.); c = mix(vec3(.60,.32,1.), vec3(.93,.45,1.), smoothstep(-.6,.8,n.x)); c = mix(c, vec3(.55,.92,1.), step(.93,seed)); c *= tw*1.15; vec4 p = modelViewMatrix*vec4(position,1.); gl_PointSize = size*(.55+.45*f); gl_Position = projectionMatrix*p; }",
    fragmentShader: "varying float f; varying vec3 c; void main(){ float d = length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor = vec4(c, f*smoothstep(.5,.32,d)); }" });
  globe.add(new T.Points(dots, dotMat));

  // Countries you can open from the globe.
  const pins = (o.countries ?? ["US", "GB", "PK", "IN", "AE", "DE", "NG", "KE", "PH", "BR", "EG", "ZA"].map((code) => ({ code, name: "", slug: "" }))).filter((c) => COORDS[c.code]).map((c) => ({ ...c, p: point(...COORDS[c.code], 1.015) }));
  const pinGeo = new T.SphereGeometry(0.0125, 12, 8), pinMat = new T.MeshBasicMaterial({ color: C.cyan }), pinMesh = new T.InstancedMesh(pinGeo, pinMat, pins.length), mx = new T.Matrix4();
  pins.forEach((c, i) => pinMesh.setMatrixAt(i, mx.makeTranslation(c.p.x, c.p.y, c.p.z))); globe.add(pinMesh);
  const halo = new T.Mesh(new T.RingGeometry(0.03, 0.042, 32), new T.MeshBasicMaterial({ color: C.cyan, transparent: true, side: T.DoubleSide, depthWrite: false })); halo.visible = false; globe.add(halo);
  const arcs: T.ShaderMaterial[] = [], find = (c: string) => pins.find((x) => x.code === c)?.p;
  for (const [a, b] of [["PK", "US"], ["IN", "GB"], ["PH", "AU"], ["KE", "DE"], ["NG", "US"], ["EG", "AE"], ["BR", "ES"], ["ZA", "IN"]]) {
    const A = find(a), B = find(b); if (!A || !B) continue;
    const lift = 1 + A.distanceTo(B) * 0.32, mid = A.clone().add(B).normalize().multiplyScalar(lift * 1.05), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: Math.random() } }, vertexShader: "varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "uniform float t; varying vec2 u; void main(){ float k = fract(u.x*.5 - t); float g = pow(k,6.); gl_FragColor = vec4(mix(vec3(.85,.27,.94),vec3(.13,.83,.93),u.x)*(.25+g*1.6), .3+g*.7); }" });
    arcs.push(m); globe.add(new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(A, mid, B), 40, 0.0045, 6), m));
  }
  // Orbital rings, coins and dust.
  const rings = ([[1.42, 0.013, C.violet, C.cyan, 1.32, 0.35], [1.68, 0.01, C.orchid, C.violet, 1.75, -0.42], [1.98, 0.008, C.purple, C.orchid, 1.45, 0.12]] as const).map(([R, r, a, b, x, y]) => { const m = orbit(R, r, a, b); m.rotation.set(x, y, 0); world.add(m); return m; });
  const m = mats(), proto = coin(0.15, m), spots = [[1.35, 1.02, 0.5, 1.15], [-1.32, 0.95, 0.3, 0.85], [-1.42, -0.72, 0.7, 1.25], [1.5, -0.55, 0.85, 0.95], [0.25, -1.45, 0.5, 0.8], [-0.35, 1.55, -0.6, 0.65], [2.05, 0.35, -0.9, 0.7], [-2.2, 0.15, -0.9, 0.6], [0.95, 1.6, -0.9, 0.55]].slice(0, phone ? 6 : 9);
  const coins = spots.map((s, i) => { const c = proto.clone(); c.position.set(s[0], s[1], s[2]); c.scale.setScalar(s[3]); c.rotation.set(0.35 * Math.sin(i * 2), i * 1.1 - 0.4, 0.25 * Math.cos(i)); world.add(c); return c; });
  const dustN = o.still ? 0 : phone ? 160 : 520, dp = new Float32Array(dustN * 3); for (let i = 0; i < dustN * 3; i++) dp[i] = (Math.random() - 0.5) * [13, 7, 6][i % 3];
  const dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(dp, 3)), new T.PointsMaterial({ color: "#c58bff", size: 0.022, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); scene.add(dust);

  let lng = 48 * rad, lat = 22 * rad, toLng: number | null = null, toLat = lat, vel = 0;
  const face = () => { globe.rotation.set(lat * 0.75, -lng, 0); };
  face();
  if (o.still) {
    gl.setPixelRatio(1); gl.setSize(o.still, o.still, false); cam.fov = 2 * Math.atan(1 / (GLOBE * D)) / rad; cam.aspect = 1; cam.updateProjectionMatrix(); // canvas is twice the anchor
    dotMat.uniforms.size.value = o.still / 265; gl.render(scene, cam); return canvas;
  }

  const anchor = o.anchor!, pad = anchor.querySelector<HTMLElement>("[data-grab]")!, floats = o.floats ?? [], tip = o.tip!, host = canvas.parentElement!;
  let W = 1, H = 1, R = 100, cx = 0, cy = 0, dpr = Math.min(devicePixelRatio, phone ? 1.6 : 1.8);
  const size = () => {
    const h = host.getBoundingClientRect(), a = anchor.getBoundingClientRect(); W = h.width; H = h.height; R = a.width * GLOBE; cx = a.left - h.left + a.width / 2; cy = a.top - h.top + a.height / 2;
    gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.fov = 2 * Math.atan(H / 2 / (R * D)) / rad; cam.aspect = W / H; cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); cam.updateProjectionMatrix(); dotMat.uniforms.size.value = Math.max(2, (R / 76) * dpr);
  };
  size(); const ro = new ResizeObserver(size); ro.observe(host); ro.observe(anchor);

  // Pointer: parallax everywhere, drag on the globe, hover and click on countries.
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 }, ac = new AbortController(), sig = { signal: ac.signal }; let drag: { x: number; y: number; moved: number } | null = null, over: (typeof pins)[number] | null = null;
  const v = new T.Vector3(), q = new T.Vector3();
  const pick = (x: number, y: number, reach: number) => { let best = reach, hit: typeof over = null; for (const c of pins) { v.copy(c.p).applyMatrix4(globe.matrixWorld); if (v.z < 0.15) continue; v.project(cam); const d = Math.hypot(((v.x + 1) / 2) * W - x, ((1 - v.y) / 2) * H - y); if (d < best) { best = d; hit = c; } } return hit; };
  const local = (e: PointerEvent) => { const h = host.getBoundingClientRect(); return [e.clientX - h.left, e.clientY - h.top] as const; };
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; } if (drag) { const dx = e.clientX - drag.x; drag.moved += Math.abs(dx); vel = -dx / R; lng += vel; if (e.pointerType === "mouse") lat = T.MathUtils.clamp(lat + (e.clientY - drag.y) / R / 1.4, -0.9, 0.9); toLng = null; toLat = lat; drag.x = e.clientX; drag.y = e.clientY; } }, sig);
  pad.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; pad.style.cursor = "grabbing"; }, sig);
  pad.addEventListener("pointermove", (e) => { if (!drag) { over = pick(...local(e), 16); pad.style.cursor = over ? "pointer" : "grab"; } }, sig);
  pad.addEventListener("pointerleave", () => { if (!drag) over = null; }, sig);
  pad.addEventListener("click", (e) => { const c = pick(...local(e as PointerEvent), 22); if (c && still < 6) o.open?.(c.slug); }, sig);
  let still = 0; const up = () => { if (drag) { still = drag.moved; drag = null; pad.style.cursor = "grab"; } }; addEventListener("pointerup", up, sig); addEventListener("pointercancel", up, sig);
  // Choosing a country in the search box turns the globe towards it.
  let chosen: (typeof pins)[number] | null = null;
  addEventListener("globe:show", (e) => { const c = pins.find((x) => x.code === (e as CustomEvent).detail); chosen = c ?? null; if (!c) { toLng = null; return; } const [la, ln] = COORDS[c.code]; const d = ln * rad - lng; toLng = lng + Math.atan2(Math.sin(d), Math.cos(d)); toLat = la * rad; }, sig);

  let raf = 0, seen = true, prev = 0, time = 0, slow = 0, frames = 0, dead = false;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick); const raw = (now - prev) / 1000, dt = Math.min(raw, 0.05); prev = now; time += dt;
    // Protects slower devices: first lower the resolution, then fall back to the still image.
    if (!o.force && ++frames > 30) { slow += raw > 0.045 ? 1 : slow > 0 ? -0.5 : 0; if (slow > 40) { slow = 0; frames = 0; if (dpr > 1) { dpr = 1; size(); } else return stop(), o.giveUp?.(); } }
    if (toLng !== null) { lng += (toLng - lng) * Math.min(1, dt * 3.2); lat += (toLat - lat) * Math.min(1, dt * 3.2); } else if (!drag) { vel *= 0.94; lng += vel + (over ? 0 : dt * 0.07); }
    face();
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4);
    world.rotation.y = mouse.sx * 0.2; world.rotation.x = mouse.sy * 0.13; dust.position.set(-mouse.sx * 0.35, mouse.sy * 0.22 + Math.sin(time * 0.15) * 0.1, 0); dust.rotation.y = time * 0.008;
    host.style.setProperty("--px", mouse.sx.toFixed(3)); host.style.setProperty("--py", mouse.sy.toFixed(3));
    dotMat.uniforms.t.value = time; rings.forEach((r, i) => { r.material.uniforms.t.value = time * (0.055 + i * 0.018) * (i % 2 ? -1 : 1); }); arcs.forEach((a, i) => (a.uniforms.t.value += dt * (0.13 + i * 0.008)));
    coins.forEach((c, i) => { c.rotation.y += dt * (0.5 + i * 0.05); c.position.y = spots[i][1] + Math.sin(time * 0.8 + i * 1.7) * 0.07; });
    gl.render(scene, cam);
    // Logos ride the second ring as ordinary links, so they stay sharp and clickable.
    floats.forEach((el, i) => { const a = (i / floats.length) * Math.PI * 2 + time * 0.06; v.set(Math.cos(a) * 1.68, Math.sin(a) * 1.68, 0).applyMatrix4(rings[1].matrixWorld); const z = v.z, behind = z < 0 && Math.hypot(v.x, v.y) < 1.06; v.project(cam); const s = 0.86 + z * 0.16; el.style.transform = `translate3d(${((v.x + 1) / 2) * W - cx}px,${((1 - v.y) / 2) * H - cy}px,0) translate(-50%,-50%) scale(${s.toFixed(3)})`; el.style.opacity = behind ? "0" : String(Math.min(1, 0.75 + z * 0.25)); el.style.pointerEvents = behind ? "none" : "auto"; el.style.zIndex = z > 0 ? "3" : "1"; });
    const c = over ?? chosen; if (c) { q.copy(c.p).multiplyScalar(1.01); halo.position.copy(q); halo.lookAt(v.copy(c.p).multiplyScalar(3).applyMatrix4(globe.matrixWorld)); halo.scale.setScalar(1 + (Math.sin(time * 4) + 1) * 0.25); halo.visible = true; v.copy(c.p).applyMatrix4(globe.matrixWorld); const vis = v.z > 0.1; v.project(cam); tip.textContent = c.name; tip.style.transform = `translate3d(${((v.x + 1) / 2) * W - cx}px,${((1 - v.y) / 2) * H - cy - 14}px,0) translate(-50%,-100%)`; tip.style.opacity = vis ? "1" : "0"; } else { halo.visible = false; tip.style.opacity = "0"; }
  };
  const run = () => { cancelAnimationFrame(raf); if (seen && !document.hidden && !dead) { prev = performance.now(); frames = 0; raf = requestAnimationFrame(tick); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }); io.observe(host); document.addEventListener("visibilitychange", run, sig);
  function stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); ac.abort(); ro.disconnect(); io.disconnect(); free(scene); scene.environment?.dispose(); gl.dispose(); }
  canvas.addEventListener("webglcontextlost", () => { stop(); o.giveUp?.(); }, sig);
  gl.render(scene, cam); o.ready?.(); run();
  return stop;
}
