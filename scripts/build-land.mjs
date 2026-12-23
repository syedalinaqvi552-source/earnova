// Regenerates public/3d/land.bin, the dots that form the globe's continents (Int16 pairs: latitude, longitude x 100).
// Source: Natural Earth 1:110m land (public domain). Needs: npm i --no-save world-atlas topojson-client d3-geo
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const req = createRequire(pathToFileURL(process.cwd() + "/"));
const { feature } = await import(pathToFileURL(req.resolve("topojson-client")));
const { geoContains } = await import(pathToFileURL(req.resolve("d3-geo")));
const topo = req("world-atlas/land-110m.json"), land = feature(topo, topo.objects.land), N = 22000, out = [];
for (let i = 0; i < N; i++) {
  const lat = (Math.asin(1 - (2 * (i + 0.5)) / N) * 180) / Math.PI, lng = (((i * 137.50776405) % 360) + 360) % 360 - 180;
  if (lat > -60 && geoContains(land, [lng, lat])) out.push(Math.round(lat * 100), Math.round(lng * 100));
}
writeFileSync(process.argv[2] ?? "public/3d/land.bin", Buffer.from(Int16Array.from(out).buffer));
console.log(out.length / 2, "points");
