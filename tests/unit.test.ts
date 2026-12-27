import { countryFrom, ipFrom } from "../lib/env";
import test from "node:test";
import assert from "node:assert/strict";
import { parseCsv, toCsv } from "../lib/csv";
import { domainOf, httpUrl, nameKey, slugify } from "../lib/listing";
import { classify, privateIp } from "../lib/links";
import { groupDuplicates } from "../lib/maintenance";
import { normaliseImport } from "../lib/platform-write";
import { rank, scorePlatform, SKILLS, type Answers } from "../lib/recommend";
import { isDisposable } from "../lib/referrals";
import { hashPassword, verifyPassword } from "../lib/password";
import { parseFilters } from "../lib/platforms";
import { CATEGORIES, fileUnder } from "../db/seed/categories";
import { COUNTRIES } from "../db/seed/countries";
import { PICKS, PLATFORMS, CODE } from "../db/seed/platforms";

test("CSV handles quotes, commas, line breaks and round trips", () => {
  const src = [{ name: 'A "quoted", name', note: "two\nlines", tags: ["x", "y"] }];
  const [r] = parseCsv("\uFEFF" + toCsv(src, ["name", "note", "tags"]));
  assert.deepEqual(r, { name: 'A "quoted", name', note: "two\nlines", tags: "x|y" });
  assert.deepEqual(parseCsv(""), []);
});
test("CSV export neutralises spreadsheet formulas", () => assert.match(toCsv([{ a: "=HYPERLINK(1)" }], ["a"]), /'=HYPERLINK/));
test("URL and slug helpers", () => {
  assert.equal(slugify("Café & Co's Déjà"), "cafe-and-cos-deja");
  assert.equal(domainOf("https://www.Example.com/x"), "example.com");
  assert.equal(httpUrl("javascript:alert(1)"), null);
  assert.equal(nameKey("Click Worker Inc"), nameKey("clickworker"));
});
test("link checker refuses private addresses", () => {
  for (const ip of ["127.0.0.1", "10.1.1.1", "169.254.169.254", "172.16.0.1", "192.168.1.1", "100.64.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) assert.ok(privateIp(ip), ip);
  for (const ip of ["8.8.8.8", "172.32.0.1", "2606:4700::1111"]) assert.ok(!privateIp(ip), ip);
});
test("a site that refuses robots is not called broken", () => { assert.equal(classify(403), "blocked"); assert.equal(classify(404), "broken"); assert.equal(classify(301), "ok"); });
test("duplicates are found by domain and by name", () => {
  const g = groupDuplicates([{ id: 1, name: "Foo Bar", website_url: "https://foo.com" }, { id: 2, name: "foobar.io", website_url: "https://other.com" }, { id: 3, name: "Baz", website_url: "https://www.foo.com/x" }, { id: 4, name: "Solo", website_url: "https://solo.com" }]);
  assert.equal(g.length, 2); assert.ok(!g.some((x) => x.items.some((i) => i.id === 4)));
});
test("import validation reports bad rows", () => {
  const cats = new Set(["microtasks"]);
  assert.deepEqual(normaliseImport({ name: "X", website_url: "https://x.com", categories: "microtasks", payment_methods: "PayPal|Wise", supported_countries: "us|pk" }, cats).data.supported_countries, ["US", "PK"]);
  assert.equal(normaliseImport({ name: "X", website_url: "nope", categories: "wrong" }, cats).errors.length, 2);
  assert.ok(normaliseImport({}, cats).errors.length >= 2);
});
test("filters ignore unexpected values", () => { const f = parseFilters({ category: "'; drop table", sort: "evil", page: "-4" }); assert.ok((f as any).page >= 1 || (f as any).page === undefined); });

const P: any = { id: 1, slug: "x", cat_slugs: ["remote-jobs"], cat_names: ["Remote Jobs"], restricted_countries: [], supported_countries: [], country_scope: "worldwide", country_confidence: "verified", payment_methods: ["PayPal", "Payoneer"], mobile: false, desktop: true, experience_level: "none", beginner_friendly: true, budget_required: 0, skills: ["typing"], pay_max_hourly: null, last_verified_at: null, featured: false };
const A: Answers = { country: "PK", skills: [Object.keys(SKILLS)[0]], experience: "none", hours: 2, goal: 100, devices: ["computer"], payments: ["Payoneer"], budget: 0 };
const PK: any = { code: "PK", name: "Pakistan", blocked_methods: ["PayPal"] };
test("finder enforces hard limits", () => {
  assert.ok(scorePlatform(P, A, PK));
  assert.equal(scorePlatform({ ...P, payment_methods: ["PayPal"] }, A, PK), null, "only pays through a blocked service");
  assert.equal(scorePlatform({ ...P, restricted_countries: ["PK"] }, A, PK), null);
  assert.equal(scorePlatform({ ...P, country_scope: "selected", supported_countries: ["US"] }, A, PK), null);
  assert.equal(scorePlatform({ ...P, desktop: false, mobile: true }, A, PK), null);
  assert.equal(scorePlatform({ ...P, budget_required: 50 }, A, PK), null);
  assert.equal(scorePlatform({ ...P, experience_level: "professional" }, A, PK), null);
});
test("finder limits each category", () => assert.equal(rank(Array.from({ length: 9 }, (_, i) => ({ platform: { ...P, id: i }, score: 5, reasons: [], cautions: [] }))).length, 3));
test("passwords hash and verify", async () => { const h = await hashPassword("correct horse"); assert.ok(await verifyPassword("correct horse", h)); assert.ok(!(await verifyPassword("wrong", h))); assert.ok(!h.includes("correct")); });
test("disposable email detection", () => { assert.ok(isDisposable("a@Mailinator.com")); assert.ok(!isDisposable("a@example.com")); });

test("visitor address cannot be spoofed on known hosts", () => {
  const h = new Headers({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2, 9.9.9.9", "cf-connecting-ip": "3.3.3.3" });
  assert.equal(ipFrom(h, "render"), "3.3.3.3"); assert.equal(ipFrom(h, ""), "1.1.1.1"); h.delete("cf-connecting-ip"); assert.equal(ipFrom(h, "render"), "9.9.9.9");
  assert.equal(ipFrom(h, "netlify"), "unknown"); h.set("x-nf-client-connection-ip", "4.4.4.4"); assert.equal(ipFrom(h, "netlify"), "4.4.4.4");
  h.set("x-nf-geo", Buffer.from(JSON.stringify({ country: { code: "PK" } })).toString("base64")); assert.equal(countryFrom(h, "netlify"), "PK"); assert.equal(countryFrom(h, ""), "");
});

test("seed data is consistent", () => {
  const codes = new Set(COUNTRIES.map((c) => c[0])), slugs = new Set(CATEGORIES.map((c) => c.slug)), seen = new Set<string>();
  assert.equal(CATEGORIES.length, 10);
  for (const [cat, names] of Object.entries(PICKS)) for (const n of names) {
    const p = (PLATFORMS as any[]).find((x) => x[0] === n); assert.ok(p && fileUnder(p[2].split(" ").map((c: string) => CODE[c]), p[4]).includes(cat), `${n} is missing from ${cat}`);
    if (cat !== "ai-training-jobs") assert.ok(!p[4].st && [p[4].pc, p[4].mc, p[4].minc, p[4].cc].includes("v"), `${n} has no verified detail`);
  }
  for (const [c, s] of Object.entries(PICKS)) if (c !== "ai-training-jobs") assert.equal(s.size, c === "microtasks" ? 2 : 20, c);
  for (const [name, url, cats, , o = {}] of PLATFORMS as any[]) {
    const s = slugify(name); assert.ok(!seen.has(s), `duplicate slug ${s}`); seen.add(s);
    assert.ok(httpUrl(url)?.startsWith("https://"), `${name} url`);
    for (const c of cats.split(" ")) assert.ok(fileUnder([CODE[c as keyof typeof CODE]]).every((s) => slugs.has(s)), `${name} category ${c}`);
    if (o.c && o.c !== "W") for (const c of o.c.split(" ")) assert.ok(codes.has(c), `${name} country ${c}`);
    if ([o.pc, o.mc, o.minc, o.cc].includes("v")) assert.ok(o.src, `${name} claims a verified fact without a source`);
    if (o.h) assert.ok(o.pay && o.pc, `${name} has an hourly figure without a published or reported rate`);
  }
});
