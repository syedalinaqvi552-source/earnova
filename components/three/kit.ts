import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const C = { night: "#090514", violet: "#7C3AED", purple: "#A855F7", orchid: "#D946EF", cyan: "#22D3EE", white: "#F5F3FF" };

/** Neon studio: a few glowing panels that give every surface its violet, orchid and cyan reflections. */
export function studio(r: T.WebGLRenderer) {
  const s = new T.Scene(); s.background = new T.Color("#120a26");
  const panel = (c: string, power: number, w: number, h: number, p: [number, number, number]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(power), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  panel("#ffffff", 9, 5, 2.4, [1, 7, 3]); panel(C.purple, 9, 3, 7, [-7, 1, 2]); panel(C.orchid, 8, 2.4, 6, [7, 0, 1]); panel(C.cyan, 3.5, 6, 1.6, [0, -6, 3]); panel("#e6b8ff", 3, 4, 4, [-2, 2, 8]);
  const g = new T.PMREMGenerator(r), t = g.fromScene(s, 0.035).texture; g.dispose();
  return t;
}
export function renderer(canvas: HTMLCanvasElement) {
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0);
  return r;
}
export const lights = () => {
  const g = new T.Group(), add = (l: T.Light, x: number, y: number, z: number) => { l.position.set(x, y, z); g.add(l); };
  add(new T.DirectionalLight("#ffeaff", 2.1), 2, 5, 5); add(new T.PointLight(C.orchid, 26), 4, -1, 2); add(new T.PointLight(C.cyan, 9), -4, -2, 3); g.add(new T.AmbientLight("#b06cff", 0.7));
  return g;
};
const mat = (color: string, o: T.MeshPhysicalMaterialParameters = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.15, clearcoat: 0.9, clearcoatRoughness: 0.18, ...o });
export const mats = () => ({
  V: mat("#8a24ee"), P: mat("#b45cff"), O: mat("#df3df5"), D: mat("#2d0f5c", { metalness: 0.45, roughness: 0.22 }), W: mat("#f1edff", { roughness: 0.35 }), B: mat("#29d3ee"),
  M: mat("#b79bff", { metalness: 0.95, roughness: 0.2 }),
  gC: new T.MeshStandardMaterial({ color: "#063b47", emissive: C.cyan, emissiveIntensity: 1.15 }), gO: new T.MeshStandardMaterial({ color: "#4a0a52", emissive: C.orchid, emissiveIntensity: 1 }), gW: new T.MeshStandardMaterial({ color: "#888", emissive: "#efe9ff", emissiveIntensity: 0.75 }),
  G: mat("#a87bff", { transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0, side: T.DoubleSide, depthWrite: false }),
});
export type Mats = ReturnType<typeof mats>;
type M = T.Material;
export const box = (w: number, h: number, d: number, m: M, r = 0.08) => new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m);
export const cyl = (a: number, b: number, h: number, m: M, seg = 40) => new T.Mesh(new T.CylinderGeometry(a, b, h, seg), m);
export const ball = (r: number, m: M, seg = 32) => new T.Mesh(new T.SphereGeometry(r, seg, seg / 2), m);
export const pill = (r: number, len: number, m: M) => new T.Mesh(new T.CapsuleGeometry(r, len, 8, 20), m);
export const ring = (R: number, r: number, m: M, arc = Math.PI * 2) => new T.Mesh(new T.TorusGeometry(R, r, 16, 64, arc), m);
export const lathe = (p: [number, number][], m: M) => new T.Mesh(new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(x, y)), 48), m);
export const tube = (p: number[][], r: number, m: M, closed = false) => new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map((v) => new T.Vector3(v[0], v[1], v[2] ?? 0)), closed, "catmullrom", 0.4), p.length * 14, r, 12, closed), m);
/** Straight strokes joined by round ends, for ticks, letters and signs. */
export function strokes(lines: number[][][], r: number, m: M) {
  const g = new T.Group();
  for (const l of lines) for (let i = 1; i < l.length; i++) { const a = new T.Vector3(l[i - 1][0], l[i - 1][1], 0), b = new T.Vector3(l[i][0], l[i][1], 0), s = pill(r, a.distanceTo(b), m); s.position.copy(a).lerp(b, 0.5); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize()); g.add(s); }
  return g;
}
export function ext(draw: (s: T.Shape) => void, depth: number, m: M, bevel = 0.05) {
  const s = new T.Shape(); draw(s);
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 }); g.translate(0, 0, -depth / 2);
  return new T.Mesh(g, m);
}
export const at = <O extends T.Object3D>(o: O, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
/** Marks a part that drifts gently while a model is live. */
export const bob = <O extends T.Object3D>(o: O, amp = 0.05, phase = 0) => { o.userData.bob = { amp, phase, y: o.position.y }; return o; };
export const spin = <O extends T.Object3D>(o: O, v = 0.4) => { o.userData.spin = v; return o; };
export const group = (...o: T.Object3D[]) => new T.Group().add(...o);
export const star = (R: number, depth: number, m: M, bevel = 0.02) => ext((s) => { const k = R * 0.13; s.moveTo(0, R); s.quadraticCurveTo(k, k, R, 0); s.quadraticCurveTo(k, -k, 0, -R); s.quadraticCurveTo(-k, -k, -R, 0); s.quadraticCurveTo(-k, k, 0, R); }, depth, m, bevel);
export const coin = (R: number, m: Mats) => group(at(cyl(R, R, R * 0.2, m.V, 48), 0, 0, 0, Math.PI / 2), ring(R, R * 0.1, m.M), at(star(R * 0.62, R * 0.06, m.gO), 0, 0, R * 0.1), at(star(R * 0.62, R * 0.06, m.gO), 0, 0, -R * 0.1));
export function free(o: T.Object3D) { o.traverse((c) => { const m = c as T.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((x) => x.dispose()); }); }
