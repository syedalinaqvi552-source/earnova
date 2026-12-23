import * as T from "three";
import { at, ball, bob, box, coin, cyl, ext, group, lathe, mats, pill, ring, spin, star, strokes, tube, type Mats } from "./kit";

const tick = (s: number, m: T.Material) => strokes([[[-0.5 * s, 0], [-0.12 * s, -0.38 * s], [0.55 * s, 0.42 * s]]], 0.13 * s, m);
const line = (w: number, m: T.Material, r = 0.045) => group(at(pill(r, w - r * 2, m), 0, 0, 0, 0, 0, Math.PI / 2));
const board = (m: Mats) => group(box(1.75, 2.2, 0.16, m.V, 0.16), at(box(1.45, 1.85, 0.06, m.D, 0.08), 0, -0.05, 0.1), at(box(0.72, 0.26, 0.24, m.M, 0.1), 0, 1.08, 0.06));
const leaf = (m: T.Material, s = 1) => { const g = ext((p) => { p.moveTo(0, 0); p.bezierCurveTo(0.55 * s, 0.1 * s, 0.75 * s, 0.65 * s, 0.7 * s, 1.0 * s); p.bezierCurveTo(0.25 * s, 0.95 * s, -0.15 * s, 0.55 * s, 0, 0); }, 0.05, m, 0.035); return g; };

/** One small sculpture per kind of work, built from primitives so no model files need downloading. Keys match category icon names. */
export const MODELS: Record<string, (m: Mats) => T.Object3D> = {
  BrainCircuit(m) {
    const half = (side: 1 | -1) => {
      const g = new T.SphereGeometry(1, 96, 72), p = g.attributes.position, v = new T.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); const n = v.clone();
        const w = Math.sin(n.y * 6 + Math.sin(n.z * 5) * 1.5) * Math.cos(n.z * 6.5 + Math.sin(n.x * 4 + n.y * 5) * 1.6);
        const k = 1 + 0.085 * (1 - Math.pow(1 - Math.abs(w), 3)) - 0.05;
        v.multiplyScalar(k); v.x = Math.max(0, v.x) * 0.92; v.y *= n.y < -0.2 ? 0.7 : 0.84; v.z *= 1.14; p.setXYZ(i, side * (v.x + 0.045), v.y, v.z);
      }
      if (side < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } }
      g.computeVertexNormals(); return new T.Mesh(g, side > 0 ? m.V : m.O);
    };
    const nodes = [[1.25, 0.75, 0.5], [-1.25, 0.6, 0.6], [1.35, -0.35, 0.3], [-1.3, -0.5, 0.2], [0, 1.25, 0.2]];
    return group(at(group(half(1), half(-1), at(cyl(0.2, 0.13, 0.5, m.P), 0, -0.85, -0.25, 0.25)), 0, 0, 0, 0.35, 0.12, 0), ...nodes.map((n, i) => bob(at(ball(0.1, m.gC, 20), n[0], n[1], n[2]), 0.05, i)), ...nodes.map((n) => tube([[n[0] * 0.55, n[1] * 0.6, n[2]], [n[0] * 0.8, n[1] * 0.72, n[2]], n], 0.018, m.gC)));
  },
  Tags(m) {
    const tag = (c: T.Material) => group(ext((s) => { s.moveTo(-0.55, -0.8); s.lineTo(0.55, -0.8); s.lineTo(0.55, 0.4); s.lineTo(0, 0.95); s.lineTo(-0.55, 0.4); s.closePath(); const h = new T.Path(); h.absarc(0, 0.45, 0.13, 0, 7); s.holes.push(h); }, 0.14, c, 0.07));
    const front = tag(m.V); front.add(at(line(0.7, m.gC), 0, -0.05, 0.17), at(line(0.7, m.W), 0, -0.3, 0.17), at(line(0.45, m.W), -0.12, -0.55, 0.17));
    const f = (x: number, y: number) => strokes([[[x, y * 0.55], [x, y], [x * 0.55, y]]], 0.045, m.gO);
    return group(at(tag(m.O), 0.42, 0.1, -0.3, 0, 0, -0.42), at(front, -0.18, -0.02, 0.1, 0, 0, 0.16), bob(at(group(f(1.35, 1.2), f(-1.35, 1.2), f(1.35, -1.2), f(-1.35, -1.2)), 0, 0, 0.35), 0.03));
  },
  Clapperboard(m) {
    const play = ext((s) => { s.moveTo(-0.2, -0.27); s.lineTo(0.3, 0); s.lineTo(-0.2, 0.27); s.closePath(); }, 0.1, m.gO, 0.05);
    const clip = (x: number, w: number, y: number, c: T.Material, z = 0.42, ph = 0) => bob(at(box(w, 0.26, 0.24, c, 0.07), x, y, z), 0.025, ph);
    return group(at(box(2.1, 1.3, 0.16, m.D, 0.14), 0, 0.55, -0.12), at(box(1.88, 1.08, 0.06, m.V, 0.08), 0, 0.55, 0), at(play, 0, 0.55, 0.12), at(box(2.7, 0.98, 0.12, m.D, 0.1), 0, -0.75, 0.24), clip(-0.8, 0.8, -0.55, m.P), clip(0.1, 0.8, -0.55, m.O, 0.42, 1), clip(0.95, 0.6, -0.55, m.B, 0.42, 2), clip(-0.95, 0.5, -0.95, m.B, 0.42, 3), clip(0.05, 1.3, -0.95, m.V, 0.42, 4), clip(1.0, 0.4, -0.95, m.P, 0.42, 5), at(box(0.05, 1.25, 0.05, m.gW, 0.02), 0.32, -0.7, 0.62), at(ball(0.09, m.gW, 16), 0.32, -0.08, 0.62));
  },
  BriefcaseBusiness(m) {
    const screen = group(box(2.3, 1.5, 0.1, m.M, 0.1), at(box(2.12, 1.32, 0.04, m.D, 0.05), 0, 0, 0.05), ...([[-0.55, 0.38, 0.7, m.gC], [-0.3, 0.14, 0.9, m.gW], [-0.45, -0.1, 0.6, m.gO], [-0.2, -0.34, 1.1, m.gW]] as const).map(([x, y, w, c]) => at(line(w, c, 0.04), x, y, 0.1)), at(ring(0.2, 0.05, m.gO), 0.68, 0.22, 0.1));
    return group(at(box(2.5, 0.13, 1.65, m.M, 0.06), 0, -0.75, 0.3), at(box(2.15, 0.03, 0.8, m.D, 0.01), 0, -0.68, 0.12), at(box(0.7, 0.03, 0.4, m.P, 0.01), 0, -0.68, 0.83), at(screen, 0, 0.08, -0.62, -0.2), bob(at(coin(0.3, m), 1.35, 0.75, 0.45, 0, -0.4), 0.08));
  },
  Globe(m) {
    const w = group(ball(1, m.V, 64)); for (const a of [0, 0.6, 1.2, 1.8, 2.4]) w.add(at(ring(1.004, 0.012, m.gC), 0, 0, 0, 0, a)); for (const y of [-0.5, 0, 0.5]) w.add(at(ring(Math.sqrt(1.01 - y * y), 0.012, m.gC), 0, y, 0, Math.PI / 2));
    const pin = group(ball(0.22, m.O), at(cyl(0.2, 0.01, 0.42, m.O), 0, -0.26, 0), at(ball(0.09, m.W, 20), 0, 0, 0.17));
    return group(spin(w, 0.35), at(ring(1.42, 0.035, m.M), 0, 0, 0, 1.25, 0.3), bob(at(pin, 0.52, 0.98, 0.62), 0.05), at(ball(0.11, m.gC, 20), -1.32, 0.12, 0.42));
  },
  ListChecks(m) {
    const row = (y: number, on: boolean, c: T.Material, ph: number) => bob(at(group(box(2.5, 0.58, 0.18, c, 0.16), at(box(0.36, 0.36, 0.1, on ? m.gC : m.D, 0.09), -0.92, 0, 0.12), ...(on ? [at(tick(0.24, m.D), -0.92, 0.01, 0.2)] : []), at(line(1.1, m.W), 0.05, 0.09, 0.12), at(line(0.7, m.G), -0.15, -0.11, 0.12)), 0.12 * (ph - 1), y, 0.28 * (1 - ph)), 0.05, ph * 1.4);
    return group(row(0.82, true, m.V, 0), row(0, true, m.P, 1), row(-0.82, false, m.O, 2));
  },
  Headphones(m) {
    const cup = (s: number) => at(group(at(cyl(0.5, 0.5, 0.26, m.V), 0, 0, 0, 0, 0, Math.PI / 2), at(ring(0.36, 0.17, m.D), -s * 0.2, 0, 0, 0, Math.PI / 2), at(ring(0.3, 0.035, m.gC), s * 0.14, 0, 0, 0, Math.PI / 2), at(star(0.2, 0.03, m.gO), s * 0.15, 0, 0, 0, Math.PI / 2)), s * 1.0, -0.5, 0, 0, 0, s * 0.1);
    return group(at(ring(1.03, 0.11, m.M, Math.PI), 0, -0.05, 0), at(ring(1.03, 0.17, m.O, Math.PI * 0.5), 0, -0.05, 0, 0, 0, Math.PI * 0.25), cup(1), cup(-1), ...[-0.3, -0.1, 0.1, 0.3].map((x, i) => bob(at(pill(0.045, [0.25, 0.6, 0.4, 0.2][i], m.gC), x, -0.5, 0), 0.05, i)));
  },
  AudioLines(m) {
    return group(...[0.35, 0.8, 1.35, 0.95, 1.6, 0.7, 0.4].map((h, i) => bob(at(pill(0.115, h, [m.V, m.P, m.O, m.gC, m.V, m.P, m.O][i]), (i - 3) * 0.37, 0.45, 0), 0.06, i)), at(box(2.7, 0.95, 0.14, m.D, 0.12), 0, -1.0, 0.25, -0.12), at(line(2.1, m.gW), -0.1, -0.78, 0.38), at(line(1.7, m.gW), -0.3, -1.02, 0.4), at(line(1.1, m.gO), -0.6, -1.26, 0.43));
  },
  Languages(m) {
    const A = strokes([[[-0.36, -0.42], [0, 0.45], [0.36, -0.42]], [[-0.22, -0.12], [0.22, -0.12]]], 0.075, m.W);
    const wen = strokes([[[0, 0.52], [0.02, 0.4]], [[-0.46, 0.24], [0.46, 0.24]], [[0.24, 0.2], [0.02, -0.18], [-0.44, -0.48]], [[-0.24, 0.2], [0, -0.18], [0.44, -0.48]]], 0.065, m.W);
    const bubble = (c: T.Material, s: number) => group(box(1.5, 1.4, 0.3, c, 0.26), at(ext((p) => { p.moveTo(-0.2, 0.1); p.lineTo(0.2, 0.1); p.lineTo(s * 0.32, -0.34); p.closePath(); }, 0.14, c, 0.05), s * 0.32, -0.72, 0));
    return group(bob(at(group(bubble(m.V, -1), at(A, 0, 0, 0.17)), -0.55, 0.48, 0.15), 0.05), bob(at(group(bubble(m.O, 1), at(wen, 0, 0, 0.17)), 0.58, -0.42, -0.22), 0.05, 2));
  },
  Mic(m) {
    return group(at(pill(0.44, 0.62, m.V), 0, 0.55, 0), ...[0.95, 0.75, 0.55, 0.35].map((y) => at(ring(0.445, 0.022, m.gC), 0, y, 0, Math.PI / 2)), at(ring(0.45, 0.07, m.M), 0, 0.14, 0, Math.PI / 2), at(ring(0.75, 0.07, m.M, Math.PI), 0, 0.3, 0, 0, 0, Math.PI), at(cyl(0.07, 0.07, 0.65, m.M), 0, -0.75, 0), at(cyl(0.6, 0.68, 0.14, m.O), 0, -1.12, 0), ...[1, -1].flatMap((s) => [0, 1].map((i) => bob(at(ring(0.28 + i * 0.24, 0.035, m.gO, 1.5), s * 0.82, 0.62, 0, 0, 0, s > 0 ? -0.75 : Math.PI - 0.75), 0.03, i))));
  },
  MonitorSmartphone(m) {
    const cursor = ext((s) => { s.moveTo(0, 0.42); s.lineTo(0.36, -0.02); s.lineTo(0.14, -0.04); s.lineTo(0.24, -0.3); s.lineTo(0.1, -0.35); s.lineTo(0, -0.1); s.lineTo(-0.16, -0.24); s.closePath(); }, 0.12, m.W, 0.04);
    return group(at(box(2.35, 1.55, 0.14, m.V, 0.12), -0.15, 0.35, -0.15), at(box(2.15, 1.35, 0.04, m.D, 0.05), -0.15, 0.35, -0.06), at(box(1.0, 0.5, 0.05, m.gO, 0.06), -0.55, 0.6, -0.02), at(line(0.9, m.gW), -0.6, 0.15, 0), at(line(0.6, m.gW), -0.75, -0.05, 0), at(cyl(0.12, 0.16, 0.5, m.M), -0.15, -0.6, -0.2), at(box(1.1, 0.1, 0.6, m.M, 0.05), -0.15, -0.88, -0.15), at(box(0.78, 1.45, 0.13, m.O, 0.13), 0.95, -0.35, 0.45), at(box(0.64, 1.25, 0.04, m.D, 0.07), 0.95, -0.35, 0.52), at(tick(0.32, m.gC), 0.95, -0.3, 0.57), bob(at(cursor, 0.1, 0.1, 0.45), 0.06));
  },
  ClipboardList(m) {
    const g = board(m); [0.52, 0.02, -0.48].forEach((y, i) => { g.add(at(line(1.05, m.G, 0.05), 0, y, 0.15), at(line([0.8, 0.5, 0.95][i], [m.gC, m.gO, m.gC][i], 0.05), [-0.125, -0.275, -0.05][i], y, 0.17), bob(at(ball(0.13, m.W, 24), [0.28, -0.02, 0.42][i], y, 0.2), 0)); });
    return group(g, bob(at(group(box(0.95, 0.7, 0.2, m.O, 0.18), ...[-0.22, 0, 0.22].map((x) => at(ball(0.07, m.W, 16), x, 0, 0.12))), 0.95, -0.85, 0.4), 0.06));
  },
  Package(m) {
    const bag = ext((s) => { s.moveTo(-0.95, -1.05); s.lineTo(0.95, -1.05); s.lineTo(0.78, 0.6); s.lineTo(-0.78, 0.6); s.closePath(); }, 0.75, m.V, 0.09);
    const h = (z: number, c: T.Material) => at(ring(0.38, 0.055, c, Math.PI), 0, 0.62, z);
    return group(bag, h(0.36, m.M), h(-0.36, m.M), at(star(0.52, 0.08, m.gO), 0, -0.3, 0.5), bob(at(box(0.42, 0.42, 0.42, m.B, 0.08), 1.2, 0.75, 0.2, 0.5, 0.6), 0.08), bob(at(box(0.28, 0.28, 0.28, m.O, 0.06), -1.15, 0.95, 0.1, 0.3, 0.9), 0.08, 2));
  },
  Link2(m) {
    const n = [[-1.05, 0.6, 0.1, 0.24], [1.0, 0.8, -0.2, 0.28], [1.15, -0.55, 0.3, 0.22], [-0.8, -0.85, 0.35, 0.28], [0.1, 1.2, 0.3, 0.17], [0.25, -1.2, -0.2, 0.18]], c = [m.O, m.P, m.B, m.V, m.gC, m.gO];
    return group(ball(0.48, m.V, 40), at(star(0.3, 0.05, m.gW), 0, 0, 0.47), ...n.map((p, i) => bob(at(ball(p[3], c[i]), p[0], p[1], p[2]), 0.0, i)), ...n.map((p) => tube([[0, 0, 0], [p[0] / 2, p[1] / 2, p[2] / 2], p], 0.035, m.M)), tube([n[0], [-0.5, 1.05, 0.25], n[4]], 0.02, m.gC), tube([n[1], [1.25, 0.1, 0.1], n[2]], 0.02, m.gC), tube([n[3], [-0.3, -1.2, 0.1], n[5]], 0.02, m.gC));
  },
  PenTool(m) {
    const pen = group(cyl(0.2, 0.2, 1.35, m.V, 6), at(cyl(0.2, 0.05, 0.42, m.W, 6), 0, -0.88, 0), at(cyl(0.055, 0.005, 0.16, m.D, 6), 0, -1.13, 0), at(cyl(0.21, 0.21, 0.16, m.M, 6), 0, 0.74, 0), at(cyl(0.2, 0.18, 0.26, m.O, 6), 0, 0.94, 0));
    return group(bob(at(pen, 0.45, 0.32, 0.25, 0.1, 0, -0.62), 0.04), tube([[-1.3, -0.5, 0.1], [-0.95, 0.05, 0.1], [-0.65, -0.75, 0.1], [-0.3, -0.95, 0.15], [-0.25, -0.62, 0.2]], 0.055, m.gC), at(box(2.4, 0.12, 1.3, m.D, 0.05), -0.1, -1.18, 0), bob(at(star(0.32, 0.06, m.gO), -0.75, 0.85, 0), 0.07), bob(at(star(0.18, 0.05, m.gW), -0.2, 1.2, 0), 0.07, 2));
  },
  Video(m) {
    return group(at(box(1.75, 1.2, 0.85, m.V, 0.2), -0.25, -0.1, 0), at(cyl(0.36, 0.62, 0.6, m.O, 4), 0.98, -0.1, 0, 0, 0, Math.PI / 2).rotateY(Math.PI / 4), at(cyl(0.4, 0.4, 0.18, m.M), -0.3, -0.1, 0.45, Math.PI / 2), at(cyl(0.3, 0.3, 0.1, m.D), -0.3, -0.1, 0.52, Math.PI / 2), at(ring(0.2, 0.03, m.gC), -0.3, -0.1, 0.58), at(cyl(0.34, 0.34, 0.24, m.P), -0.72, 0.78, 0, Math.PI / 2), at(cyl(0.42, 0.42, 0.24, m.P), 0.12, 0.85, 0, Math.PI / 2), at(ring(0.2, 0.04, m.gO), 0.12, 0.85, 0.13), at(ring(0.15, 0.04, m.gO), -0.72, 0.78, 0.13), bob(at(ball(0.09, m.gO, 16), 0.4, 0.28, 0.46), 0));
  },
  Megaphone(m) {
    const horn = at(lathe([[0.24, -0.55], [0.3, -0.2], [0.42, 0.2], [0.68, 0.6], [0.92, 0.82], [0.86, 0.84], [0.6, 0.6], [0.34, 0.2], [0.18, -0.2]], m.V), 0.15, 0.15, 0, 0, 0, -Math.PI / 2 + 0.25); (horn.material as T.Material).side = T.DoubleSide;
    return group(horn, at(pill(0.33, 0.28, m.O), -0.62, -0.06, 0, 0, 0, -Math.PI / 2 + 0.25), at(box(0.24, 0.8, 0.26, m.M, 0.1), -0.32, -0.62, 0, 0, 0, -0.18), ...[0, 1, 2].map((i) => bob(at(ring(0.3 + i * 0.24, 0.04, m.gC, 1.3), 1.0, 0.36, 0, 0, 0, -0.4), 0.03, i)));
  },
  Users(m) {
    const p = (c: T.Material, s: number) => { const g = group(at(ball(0.36, c), 0, 0.55, 0), at(lathe([[0, 0.12], [0.2, 0.12], [0.42, 0], [0.56, -0.3], [0.58, -0.72], [0, -0.72]], c), 0, 0, 0)); g.scale.setScalar(s); return g; };
    return group(at(p(m.V, 1.15), 0, 0.18, 0.35), bob(at(p(m.O, 0.85), -1.02, -0.05, -0.3), 0.03), bob(at(p(m.P, 0.85), 1.02, -0.05, -0.3), 0.03, 2), at(ring(1.25, 0.03, m.gC), 0, -0.72, 0, Math.PI / 2), bob(at(coin(0.24, m), 0.62, 1.12, 0.4, 0, -0.3), 0.07));
  },
  GraduationCap(m) {
    return group(at(cyl(0.72, 0.8, 0.62, m.V, 48), 0, -0.22, 0), at(box(2.1, 0.13, 2.1, m.P, 0.05), 0, 0.2, 0, 0, Math.PI / 4), at(cyl(0.1, 0.1, 0.08, m.M), 0, 0.3, 0), tube([[0, 0.32, 0], [0.6, 0.34, 0.5], [1.02, 0.25, 0.72], [1.06, -0.25, 0.74]], 0.035, m.gO), bob(at(pill(0.08, 0.28, m.O), 1.06, -0.45, 0.74), 0.02), at(box(1.7, 0.2, 1.2, m.O, 0.05), 0, -0.85, 0, 0, 0.2), at(box(1.6, 0.13, 1.1, m.W, 0.02), 0.04, -0.85, 0.05, 0, 0.2), at(box(1.85, 0.22, 1.3, m.D, 0.05), 0, -1.08, 0, 0, -0.1));
  },
  CalendarCheck(m) {
    const g = group(box(2.1, 2.0, 0.3, m.W, 0.16), at(box(2.12, 0.55, 0.32, m.V, 0.14), 0, 0.74, 0), ...[-0.55, 0.55].map((x) => at(box(0.13, 0.42, 0.18, m.M, 0.06), x, 1.05, 0.08)));
    for (let i = 0; i < 12; i++) g.add(at(box(0.32, 0.28, 0.08, i === 5 ? m.O : i === 10 ? m.B : m.P, 0.05), (i % 4) * 0.46 - 0.69, 0.2 - Math.floor(i / 4) * 0.42, 0.17));
    return group(g, bob(at(group(at(cyl(0.48, 0.48, 0.18, m.O), 0, 0, 0, Math.PI / 2), at(tick(0.42, m.W), 0, 0, 0.13)), 0.9, -0.8, 0.45), 0.05));
  },
  Microscope(m) {
    const flask: [number, number][] = [[0, -1.05], [0.9, -1.05], [0.98, -0.92], [0.92, -0.76], [0.3, 0.3], [0.27, 0.42], [0.27, 0.98], [0.35, 1.04]];
    return group(at(lathe([[0, -0.98], [0.86, -0.98], [0.9, -0.88], [0.52, -0.22], [0, -0.22]], m.O)), lathe(flask, m.G), at(ring(0.33, 0.05, m.M), 0, 1.04, 0, Math.PI / 2), ...([[0.1, 0.05, 0.12, 0.1], [-0.12, 0.35, 0, 0.08], [0.08, 0.7, 0.05, 0.06], [-0.05, 1.3, 0, 0.1], [0.3, 1.5, 0, 0.07]] as const).map(([x, y, z, r], i) => bob(at(ball(r, m.gC, 20), x, y - 0.1, z), 0.09, i * 1.3)), at(ring(1.12, 0.03, m.M), 0, -0.45, 0, 1.35, 0.2), at(ball(0.1, m.gC, 16), 1.08, -0.4, 0.25));
  },
  Gamepad2(m) {
    const body = ext((s) => { s.moveTo(-0.7, 0.62); s.lineTo(0.7, 0.62); s.bezierCurveTo(1.15, 0.62, 1.4, 0.1, 1.5, -0.5); s.bezierCurveTo(1.55, -0.95, 1.05, -1.05, 0.8, -0.65); s.lineTo(0.55, -0.32); s.lineTo(-0.55, -0.32); s.lineTo(-0.8, -0.65); s.bezierCurveTo(-1.05, -1.05, -1.55, -0.95, -1.5, -0.5); s.bezierCurveTo(-1.4, 0.1, -1.15, 0.62, -0.7, 0.62); }, 0.32, m.V, 0.14);
    const stick = (x: number) => at(group(at(cyl(0.23, 0.26, 0.1, m.D), 0, 0, 0, Math.PI / 2), at(cyl(0.17, 0.13, 0.16, m.M), 0, 0, 0.1, Math.PI / 2)), x, -0.12, 0.32);
    return group(body, at(box(0.5, 0.16, 0.14, m.W, 0.05), -0.82, 0.24, 0.32), at(box(0.16, 0.5, 0.14, m.W, 0.05), -0.82, 0.24, 0.32), ...([[0.82, 0.44, m.gC], [0.82, 0.04, m.gO], [0.62, 0.24, m.B], [1.02, 0.24, m.O]] as const).map(([x, y, c], i) => bob(at(cyl(0.095, 0.095, 0.12, c, 24), x, y, 0.33, Math.PI / 2), 0.0, i)), stick(-0.36), stick(0.36), at(star(0.15, 0.03, m.gW), 0, 0.36, 0.32), bob(at(coin(0.26, m), 0, 1.15, 0.1), 0.07));
  },
  Shirt(m) {
    const tee = ext((s) => { s.moveTo(-0.32, 0.95); s.quadraticCurveTo(0, 0.68, 0.32, 0.95); s.lineTo(0.72, 0.84); s.lineTo(1.35, 0.28); s.lineTo(0.98, -0.12); s.lineTo(0.7, 0.1); s.lineTo(0.7, -1.05); s.lineTo(-0.7, -1.05); s.lineTo(-0.7, 0.1); s.lineTo(-0.98, -0.12); s.lineTo(-1.35, 0.28); s.lineTo(-0.72, 0.84); s.closePath(); }, 0.22, m.V, 0.1);
    return group(tee, at(star(0.4, 0.05, m.gO), 0, -0.15, 0.24), at(ring(0.52, 0.03, m.gC), 0, -0.15, 0.23), bob(at(box(0.5, 0.18, 0.18, m.B, 0.06), 0.95, -0.95, 0.35, 0, 0, 0.7), 0.05), bob(at(cyl(0.16, 0.05, 0.3, m.W), 0.72, -1.17, 0.35, 0, 0, -0.87), 0.05));
  },
  Sprout(m) {
    return group(lathe([[0, -1.15], [0.52, -1.15], [0.62, -1.08], [0.74, -0.42], [0.84, -0.4], [0.86, -0.22], [0.66, -0.2], [0.62, -0.34], [0, -0.34]], m.V), tube([[0, -0.4, 0], [0.04, 0, 0], [-0.03, 0.4, 0], [0, 0.72, 0]], 0.05, m.B), at(leaf(m.B), 0, 0.1, 0.02), at(leaf(m.P), 0, -0.02, -0.02, 0, Math.PI, 0), bob(at(coin(0.36, m), 0, 1.12, 0, 0, 0.3), 0.05), ...([[0.95, 0.85, 0.2], [-1.0, 0.65, 0.1], [0.75, 1.5, 0]] as const).map((p, i) => bob(at(star(0.12, 0.03, m.gO), ...p), 0.08, i)));
  },
  Sparkles: (m) => group(bob(coin(0.95, m), 0.04), bob(at(star(0.3, 0.06, m.gC), 1.15, 0.9, 0), 0.07), bob(at(star(0.22, 0.05, m.gO), -1.1, -0.85, 0.2), 0.07, 2)),
};
/** Resting pose, shared by the pre-rendered still and the live model so one replaces the other without a jump. */
export const REST = { x: 0.24, y: -0.5 }, VIEW = { fov: 26, z: 8.6 };
export function build(name: string) {
  const o = (MODELS[name] ?? MODELS.Sparkles)(mats()), b = new T.Box3().setFromObject(o), s = b.getBoundingSphere(new T.Sphere());
  o.position.sub(s.center); const g = group(o); g.scale.setScalar(1.86 / Math.min(s.radius, 1.95)); g.rotation.set(REST.x, REST.y, 0);
  return g;
}
export function animate(o: T.Object3D, t: number, dt: number) {
  o.traverse((c) => { const b = c.userData.bob; if (b) c.position.y = b.y + (Math.sin(t * 1.6 + b.phase) - Math.sin(b.phase)) * b.amp; if (c.userData.spin) c.rotation.y += c.userData.spin * dt; });
}
