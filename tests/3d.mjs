// Browser test of the 3D layer and its fallbacks. Needs a running site: BASE_URL=http://localhost:3000 npm run test:3d
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const B = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); let pass = 0; const failed = [], errors = [];
const page = async (o = {}) => { const c = await browser.newContext({ baseURL: B, viewport: { width: 1280, height: 800 }, ...o }); c.setDefaultTimeout(12000); const p = await c.newPage(); p.on("pageerror", (e) => errors.push(e.message)); return p; };
const step = async (name, fn) => { try { await fn(); pass++; console.log("ok  ", name); } catch (e) { failed.push(name); console.log("FAIL", name, "\n     ", e.message.slice(0, 400)); } };
const loads3d = (p) => { const seen = []; p.on("request", (r) => r.url().includes("land.bin") && seen.push(r.url())); return seen; };

await Promise.all([
  step("globe turns to the chosen country, drags, and opens a country", async () => {
    const p = await page(); await p.goto("/?3d=force"); await p.locator("[data-live]").waitFor(); assert.ok(await p.evaluate(() => performance.getEntriesByType("resource").some((r) => r.name.includes("land.bin"))));
    const tip = p.locator("[data-live] > span[aria-hidden]"), anchor = await p.locator("[data-live]").boundingBox(), off = async () => { const b = await tip.boundingBox(); return Math.abs(b.x + b.width / 2 - anchor.x - anchor.width / 2) / anchor.width; };
    for (const [code, name] of [["PK", "Pakistan"], ["BR", "Brazil"]]) { await p.locator("main select[name=country]").first().selectOption(code); await p.waitForFunction((n) => { const t = document.querySelector("[data-live] > span[aria-hidden]"); return t.textContent === n && t.style.opacity === "1"; }, name); await p.waitForTimeout(3500); assert.ok((await off()) < 0.09, `${name} is not facing the visitor`); }
    const b = await tip.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height + 14;
    const before = await off(); await p.mouse.move(x, y + 60); await p.mouse.down(); await p.mouse.move(x + 130, y + 60, { steps: 6 }); await p.waitForTimeout(400); assert.ok(Math.abs((await off()) - before) > 0.05, "dragging did not turn the globe"); await p.mouse.up();
    await p.locator("main select[name=country]").first().selectOption("PK"); await p.waitForTimeout(3500); const q = await tip.boundingBox(); await p.mouse.move(q.x + q.width / 2, q.y + q.height + 14); await p.mouse.click(q.x + q.width / 2, q.y + q.height + 14); await p.waitForURL(/\/country\//);
  }),
  step("a category comes alive on hover and is released afterwards", async () => {
    const p = await page(); await p.goto("/categories?3d=force"); const card = p.locator("[data-model-area]").nth(3); await card.hover(); await card.locator("canvas").waitFor(); assert.equal(await p.locator(".model canvas").count(), 1);
    await p.mouse.move(2, 2); await p.waitForFunction(() => !document.querySelector(".model canvas")); assert.equal(await card.locator("img").evaluate((i) => i.style.opacity), "1");
  }),
  step("category page shows a live model", async () => { const p = await page(); await p.goto("/category/remote-jobs?3d=force"); await p.locator("header .model canvas").waitFor(); }),
  step("reduced motion keeps the still image", async () => { const p = await page({ reducedMotion: "reduce" }), seen = loads3d(p); await p.goto("/?3d=force"); await p.waitForTimeout(2500); assert.equal(seen.length, 0); assert.equal(await p.locator("[data-live]").count(), 0); assert.ok(await p.locator('img[src="/3d/earth.webp"]').evaluate((i) => i.complete && i.naturalWidth > 0)); }),
  step("devices without a GPU never download 3D", async () => { const p = await page(), seen = loads3d(p); await p.goto("/"); await p.waitForTimeout(2500); assert.equal(seen.length, 0); assert.equal(await p.locator("[data-live]").count(), 0); }),
  step("every category has its own picture", async () => { const p = await page(); await p.goto("/categories"); const src = await p.locator(".model img").evaluateAll((x) => x.map((i) => i.getAttribute("src"))); assert.equal(new Set(src).size, src.length); for (const s of src) assert.equal((await p.request.get(s)).status(), 200, s); }),
  step("category details expand", async () => { const p = await page(); await p.goto("/categories"); const b = p.getByRole("button", { name: "How it works" }).first(); await b.click(); assert.equal(await b.getAttribute("aria-expanded"), "true"); await p.waitForFunction(() => document.querySelector(".fold").offsetHeight > 40); }),
  step("everything revealed on scroll ends up visible", async () => { const p = await page(); await p.goto("/"); for (let y = 0; y < 12000; y += 500) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(120); } await p.waitForTimeout(1500); assert.equal(await p.evaluate(() => [...document.querySelectorAll("[data-reveal], [data-stagger] > *")].filter((e) => getComputedStyle(e).opacity !== "1").length), 0); }),
  step("theme choice is remembered", async () => { const p = await page(); await p.goto("/"); const dark = () => p.evaluate(() => document.documentElement.classList.contains("dark")); assert.equal(await dark(), true); await p.locator("header").getByRole("button", { name: /theme|light|dark/i }).first().click(); await p.reload(); assert.equal(await dark(), false); }),
  step("no horizontal scrolling with 3D on a phone", async () => { const p = await page({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }); for (const u of ["/?3d=force", "/categories", "/category/remote-jobs"]) { await p.goto(u); await p.waitForTimeout(1200); assert.ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, u); } }),
]);
await step("no script errors", async () => assert.deepEqual(errors, []));
await browser.close(); console.log(`${pass} passed, ${failed.length} failed`); process.exit(failed.length ? 1 : 0);
