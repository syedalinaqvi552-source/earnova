// Renders the 3D models to small transparent WebP files in public/3d. They show first, and stay on devices without 3D.
// Run after editing components/three: npm i -D playwright && node scripts/render-3d.mjs [names or "globe"]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
const { chromium } = createRequire(import.meta.url)("playwright");
const only = process.argv.slice(2);
const js = (await build({ stdin: { contents: `
  import * as T from "three"; import { build, MODELS, REST, VIEW } from "./components/three/models"; import { renderer, studio, lights, free } from "./components/three/kit"; import { startHero } from "./components/three/hero";
  window.names = Object.keys(MODELS);
  const S = 400, c = document.createElement("canvas"), r = renderer(c), s = new T.Scene(), cam = new T.PerspectiveCamera(VIEW.fov, 1, .1, 50); r.setPixelRatio(1); r.setSize(S, S, false); cam.position.z = VIEW.z; s.environment = studio(r); s.add(lights());
  window.shot = (n) => { const o = build(n); s.add(o); r.render(s, cam); const u = c.toDataURL("image/webp", .84); s.remove(o); free(o); return u; };
  window.globe = async (b) => { const k = document.createElement("canvas"); const h = await startHero(k, { still: 1240, land: Uint8Array.from(atob(b), (x) => x.charCodeAt(0)).buffer }); return h.toDataURL("image/webp", .8); };
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "iife", alias: { "@": process.cwd() } })).outputFiles[0].text;
const b = await chromium.launch(), p = await b.newPage(); p.on("pageerror", (e) => console.error(e.message)); p.on("console", (m) => m.type() === "error" && console.error(m.text()));
await p.setContent("<body></body>"); await p.addScriptTag({ content: js });
const save = (n, u) => { const d = Buffer.from(u.split(",")[1], "base64"); writeFileSync(`public/3d/${n}.webp`, d); return d.length; };
let sum = 0; for (const n of await p.evaluate("names")) if (!only.length || only.includes(n)) sum += save(n, await p.evaluate((x) => shot(x), n));
if (!only.length || only.includes("globe")) console.log("globe", save("earth", await p.evaluate((x) => globe(x), readFileSync("public/3d/land.bin").toString("base64"))));
console.log("models", sum, "bytes"); await b.close();
