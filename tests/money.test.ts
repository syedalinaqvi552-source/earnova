// Money logic against a real, temporary database. Run with: npm test
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const dir = mkdtempSync(path.join(tmpdir(), "earnova-")); process.env.PGLITE_DIR = dir; delete process.env.DATABASE_URL; process.env.SITE_URL = "https://earnova.test"; delete process.env.ADMIN_EMAIL;
process.env.STRIPE_WEBHOOK_SECRET = "whsec_unit";
const { db, one, q, tx } = await import("@/lib/db");
const { setSetting, getSettings } = await import("@/lib/settings");
const L = await import("@/lib/ledger"), R = await import("@/lib/referrals"), S = await import("@/lib/sponsors"), T = await import("@/lib/tracking"), A = await import("@/lib/ads"), P = await import("@/lib/payments"), U = await import("@/lib/uploads"), I = await import("@/lib/integrations");
const { can } = await import("@/lib/roles"); const { migrate } = await import("@/lib/migrate");

let net = 0, offer = 0, link = 0, inf = 0, plat = 0, n = 0; const uid: Record<string, number> = {};
const click = async (o: Record<string, any> = {}) => { const id = T.newClickId(); await q("insert into outbound_clicks (platform_id, visitor, click_id, link_id, network_id, offer_id, influencer_id, user_id, kind, country, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, now() - interval '1 hour')", [plat, o.visitor ?? `v${++n}`, id, o.link ?? null, net, o.offer ?? null, o.inf ?? null, o.user ?? null, o.offer ? "cpa" : "affiliate", "PK"]); return id; };
const post = (clickId: string, txid: string, status: string, amount: number | null = null, currency = "USD", event = "") => L.recordConversion({ networkId: net, clickId, txid, event, amount, currency, status });
const total = async (w = "true") => (await one<{ s: number }>(`select coalesce(sum(amount_usd) filter (where status='confirmed'),0)::float8 s from ledger where ${w}`))!.s;
before(async () => {
  for (const x of ["star", "fan", "sponsor"]) uid[x] = (await one<{ id: number }>("insert into users (email, name, password_hash) values ($1,$1,'x') returning id", [`${x}@example.com`]))!.id;
  plat = (await one<{ id: number }>("select id from platforms order by id limit 1"))!.id;
  net = (await one<{ id: number }>("insert into affiliate_networks (name, tracking_domains, callback_enabled) values ('Net','{track.example}',true) returning id"))!.id;
  offer = (await one<{ id: number }>("insert into cpa_offers (name, offer_type, tracking_url, network_id, commission, downstream, status) values ('Offer','Free registration','https://track.example/o',$1,10,'allowed','active') returning id", [net]))!.id;
  link = (await one<{ id: number }>("insert into affiliate_links (name, platform_id, network_id, url, status, commission_value) values ('Link',$1,$2,'https://track.example/l','active',5) returning id", [plat, net]))!.id;
  inf = (await one<{ id: number }>("insert into influencers (user_id, code, status, channel_url) values ($1,'ANEESA123','active','https://x.example') returning id", [uid.star]))!.id;
  await setSetting("referral_percent", "20"); await setSetting("referral_hold_days", "0"); await setSetting("fx_rates", "EUR=1.10");
});
after(async () => { await (await db()).end(); rmSync(dir, { recursive: true, force: true }); });

test("a click alone never earns anything", async () => { await click({ offer }); assert.equal(await total(), 0); assert.equal((await q("select 1 from conversions")).length, 0); });
test("a conversion moves from pending to confirmed to reversed, and is counted once", async () => {
  const c = await click({ offer });
  assert.equal((await post(c, "t1", "")).code, 201, "no status means pending"); assert.equal(await total(), 0);
  assert.equal((await post(c, "t1", "approved", 12)).message, "Updated"); assert.equal(await total(), 12);
  assert.equal((await post(c, "t1", "approved", 99)).message, "Already recorded"); assert.equal(await total(), 12);
  assert.equal((await post(c, "t1", "pending")).message, "Already recorded", "confirmed cannot go back to pending");
  await post(c, "t1", "rejected"); assert.equal(await total(), 0);
  await post(c, "t1", "approved"); assert.equal(await total(), 0, "reversed stays reversed");
});
test("bad conversions are refused and flagged", async () => {
  const a = await click({ offer }), b = await click({ offer });
  assert.equal((await post("f".repeat(24), "x", "approved")).code, 404);
  await post(a, "same", "approved"); assert.equal((await post(b, "same", "approved")).code, 409);
  assert.equal((await post(a, "another", "approved")).message, "Duplicate ignored", "an offer pays once per click");
  assert.equal((await post(b, "z", "banana")).code, 400); assert.equal((await post(b, "z", "approved", -5)).code, 400);
  const other = (await one<{ id: number }>("insert into affiliate_networks (name) values ('Other') returning id"))!.id;
  assert.equal((await L.recordConversion({ networkId: other, clickId: b, txid: "q", event: "", amount: 5, currency: "USD", status: "approved" })).code, 404, "another network cannot claim the click");
  const kinds = (await q("select distinct kind from fraud_flags")).map((x) => x.kind); for (const k of ["Unknown click", "Reused transaction ID", "Duplicate conversion"]) assert.ok(kinds.includes(k), k);
  await post(a, "same", "rejected");
});
test("simultaneous callbacks create one conversion", async () => { const c = await click({ offer }); await Promise.all(Array.from({ length: 6 }, () => post(c, "race", "approved"))); assert.equal((await q("select 1 from conversions where click_id = $1", [c])).length, 1); assert.equal(await total("dedupe_key like '%:race'"), 10); await post(c, "race", "reversed"); });
test("currencies convert, and unknown ones wait for a rate", async () => {
  const c = await click({ link }), d = await click({ link }); await post(c, "eur", "approved", 10, "EUR"); assert.equal(await total("dedupe_key like '%:eur'"), 11);
  await post(d, "gbp", "approved", 10, "GBP"); assert.equal((await one("select amount_usd from ledger where dedupe_key like '%:gbp'"))!.amount_usd, null);
  await post(c, "eur", "reversed"); await post(d, "gbp", "reversed");
});
test("influencers earn a share of confirmed partner revenue only", async () => {
  const get = (tx: string) => one("select m.*, m.amount::float8 amount from commissions m join ledger l on l.id = m.ledger_id where l.dedupe_key like $1 and m.kind = 'revenue'", [`%:${tx}`]);
  const a = await click({ offer, inf }); await post(a, "c1", "pending"); assert.equal(await get("c1"), undefined);
  await post(a, "c1", "approved"); assert.equal((await get("c1"))!.amount, 2); assert.equal((await get("c1"))!.status, "pending");
  const b = await click({ link, inf }); await post(b, "c2", "approved", 50); assert.equal(await get("c2"), undefined, "partner terms are unknown");
  const own = await click({ offer, inf, user: uid.star }); await post(own, "c3", "approved"); assert.equal(await get("c3"), undefined, "self-referral");
  const rev = await click({ offer, inf }); await post(rev, "c4", "approved"); await post(rev, "c4", "chargeback"); assert.equal((await get("c4"))!.status, "rejected");
});
test("flags block approval, and withdrawals cannot spend a balance twice", async () => {
  const m = (await one("select m.id, l.conversion_id from commissions m join ledger l on l.id = m.ledger_id where l.dedupe_key like '%:c1'"))!;
  await L.flag("Test", `conversion:${m.conversion_id}`, "high", "x"); assert.equal(await R.decideCommission(m.id, "approved", ""), false);
  await q("update fraud_flags set status = 'cleared' where kind = 'Test'"); assert.equal(await R.decideCommission(m.id, "approved", ""), true);
  assert.match(await R.openWithdrawal(uid.star, "Bank", "1", 50), /minimum/);
  const r = await Promise.all([1, 2, 3].map(() => R.openWithdrawal(uid.star, "Bank", "1", 1))); assert.equal(r.filter((x) => x === "").length, 1);
  const w = (await one("select * from withdrawals"))!; assert.equal(Number(w.amount), 2);
  await R.closeWithdrawal(w.id, "rejected", "typo"); assert.equal((await R.influencerStats(inf))!.approved, 2, "a declined request returns the money");
  await R.openWithdrawal(uid.star, "Bank", "1", 1); const w2 = (await one("select * from withdrawals where status = 'requested'"))!; await R.closeWithdrawal(w2.id, "paid", "ref"); assert.equal(await R.closeWithdrawal(w2.id, "paid", "ref"), null);
  const c1 = (await one("select click_id from conversions where external_id = 'c1'"))!.click_id; await post(c1, "c1", "reversed"); const s = (await R.influencerStats(inf))!; assert.equal(s.paid, 2); assert.equal(s.approved, -2, "money paid for reversed revenue is taken from the next commission");
});
test("manual and imported revenue is not counted twice", async () => {
  const m = await L.moneyRules(), add = (e: any, how: any = "csv", force = false) => tx((t) => L.addEntry(t, { currency: "USD", status: "confirmed", ...e }, how, null, m, force));
  const day = "2026-11-10", base = await total();
  assert.equal((await add({ source: "adsense", status: "estimated", occurred_on: day, amount: 5 }, "api")).action, "Add"); assert.equal((await add({ source: "adsense", status: "estimated", occurred_on: day, amount: 6 }, "api")).action, "Update");
  assert.equal((await add({ source: "adsense", occurred_on: day, amount: 2, country: "PK" })).action, "Skip", "a country row cannot join a full total");
  assert.equal(await total(), base, "estimates are not confirmed revenue"); assert.equal((await add({ source: "adsense", occurred_on: day, amount: 6 })).action, "Update"); assert.equal(await total(), base + 6);
  assert.equal((await add({ source: "adsense", status: "estimated", occurred_on: day, amount: 9 }, "api")).action, "Skip", "a confirmed day is final");
  assert.equal((await add({ source: "cpa", occurred_on: day, amount: 7, reference: "R1" })).action, "Add"); assert.equal((await add({ source: "cpa", occurred_on: day, amount: 7, reference: "R1" }, "manual")).action, "Skip");
  assert.equal((await add({ source: "cpa", occurred_on: day, amount: 7, reference: "race" })).action, "Skip", "already tracked by callback");
  const today = new Date().toISOString().slice(0, 10); assert.equal((await add({ source: "cpa", occurred_on: today, amount: 10 }, "manual")).action, "Error"); assert.equal((await add({ source: "cpa", occurred_on: today, amount: 10 }, "manual", true)).action, "Add");
  for (const bad of [{ occurred_on: "2026-02-31" }, { occurred_on: "2999-01-01" }, { amount: 0 }, { amount: -4 }, { currency: "JPY" }, { source: "fake" }, { country: "Pakistan" }]) assert.equal((await add({ source: "other", occurred_on: day, amount: 1, ...bad })).action, "Error", JSON.stringify(bad));
});
test("dashboard queries run and agree with the ledger", async () => {
  const h = (await L.headline())!, r = L.parseRange({ from: "2020-01-01", to: new Date().toISOString().slice(0, 10) }); assert.equal(h.lifetime, await total());
  const p = await L.periodStats(r); assert.equal(p.confirmed, h.lifetime); const sum = (x: { confirmed: number }[]) => Math.round(x.reduce((a, b) => a + b.confirmed, 0) * 100) / 100;
  for (const x of [await L.series(r), await L.bySource(r), await L.byCountry(r)]) assert.equal(sum(x), h.lifetime);
  const { REPORTS } = await import("@/lib/reports"); for (const [k, x] of Object.entries(REPORTS)) await q(x.sql, x.country ? [r.from, r.to, "PK"] : [r.from, r.to]).catch((e) => assert.fail(`${k}: ${e.message}`));
});
test("closing a month confirms it at the amount paid", async () => {
  const m = await L.moneyRules(); await tx(async (t) => { for (const d of ["01", "02"]) await L.addEntry(t, { source: "adsterra", status: "estimated", amount: 3, currency: "USD", occurred_on: `2026-10-${d}` }, "api", null, m); });
  const r = await L.settleMonth("adsterra", "2026-10", 5.5, uid.star); assert.ok("diff" in r && r.diff === -0.5); assert.equal(await total("source = 'adsterra'"), 5.5); assert.ok("error" in (await L.settleMonth("adsterra", "2026-10", 9, uid.star))); assert.ok("error" in (await L.settleMonth("adsterra", "2999-01", 9, uid.star)));
});
test("financial and audit records cannot be deleted", async () => { for (const t of ["ledger", "commissions", "withdrawals"]) await assert.rejects(q(`delete from ${t}`), /cannot be deleted/); await q("insert into audit_log (action) values ('x')"); await assert.rejects(q("delete from audit_log"), /cannot be deleted/); await q("delete from users where id = $1", [uid.star]); assert.ok((await one<{ n: number }>("select count(*)::int n from withdrawals"))!.n > 0, "history survives a deleted account"); });

let camp = 0;
test("a sponsor pays once and the campaign starts, then refunds end it", async () => {
  const cat = (await one("select id from categories limit 1"))!.id, p = (await one("select * from ad_packages where name = 'Professional'"))!; assert.equal(Number(p.price), 149);
  const adv = (await one("insert into advertisers (user_id, company, website, contact_name, email) values ($1,'Co','https://co.example','C','c@example.com') returning id", [uid.sponsor]))!.id;
  const make = async (from = "current_date") => (await one(`insert into sponsor_campaigns (advertiser_id, package_id, package_name, price, days, category_slot, home_slot, banner_slot, report, priority, name, target_url, category_id, starts_on, ends_on) values ($1,$2,'Professional',149,30,true,true,false,false,20,'Camp','https://co.example',$3,${from},${from} + 29) returning id`, [adv, p.id, cat]))!.id as number;
  camp = await make("current_date - 3"); assert.match((await S.approveCampaign(camp, "")).error!, /company first/); await q("update advertisers set status = 'approved' where id = $1", [adv]);
  const { number } = await S.approveCampaign(camp, ""); assert.match(number!, /^INV-\d{4}-\d{4}$/); assert.ok((await S.approveCampaign(camp, "")).error); assert.equal((await S.liveSponsors("home", 5)).length, 0, "not live before payment");
  const v = (await one("select * from invoices where campaign_id = $1", [camp]))!, base = await total();
  assert.match((await S.confirmPayment({ invoiceId: v.id, provider: "manual", ref: "B1", amount: 100, currency: "USD", by: uid.sponsor })).error!, /must match/);
  const pay = { invoiceId: v.id, provider: "stripe" as const, ref: "cs_1", intent: "pi_1", amount: 149, currency: "USD" }; await Promise.all([S.confirmPayment(pay), S.confirmPayment(pay)]);
  assert.equal(await total(), base + 149); const live = (await one("select status, starts_on, ends_on, (ends_on - starts_on + 1)::int days, (starts_on = current_date) fresh from sponsor_campaigns where id = $1", [camp]))!; assert.equal(live.status, "active"); assert.equal(live.days, 30); assert.ok(live.fresh, "a late payment still gives every paid day");
  assert.equal((await S.liveSponsors("home", 5)).length, 1); assert.equal((await S.liveSponsors("category", 5, cat)).length, 1); assert.equal((await S.liveSponsors("category", 5, cat + 1)).length, 0);
  await S.confirmPayment({ ...pay, ref: "cs_2", intent: "pi_2" }); assert.equal(await total(), base + 298, "a second payment is recorded and flagged"); await S.refundPayment({ intent: "pi_2" }, 149, ""); assert.equal(await total(), base + 149); assert.equal((await one("select status from sponsor_campaigns where id = $1", [camp]))!.status, "active", "returning the extra payment keeps the campaign");
  await S.refundPayment({ intent: "pi_1" }, 49, ""); assert.equal(await total(), base + 100); await S.refundPayment({ intent: "pi_1" }, 49, ""); assert.equal(await total(), base + 100, "a repeated refund changes nothing"); await S.refundPayment({ intent: "pi_1" }, 149, ""); assert.equal(await total(), base); assert.equal((await one("select status from sponsor_campaigns where id = $1", [camp]))!.status, "cancelled");
  const old = await make("current_date - 40"); await q("update sponsor_campaigns set status = 'active' where id = $1", [old]); assert.equal(await S.expireCampaigns(), 1);
});
test("sponsorship and commissions leave listings and the finder alone", () => { const s = readFileSync("lib/recommend.ts", "utf8"); assert.ok(!/sponsor|affiliate|monetized|commission/i.test(s)); const p = readFileSync("lib/platforms.ts", "utf8"); assert.ok(!/order by[^`"]*(sponsored|affiliate|monetized)/i.test(p)); });

test("the owner's referral links are valid and active on their listings", async () => {
  const { REFERRAL_LINKS } = await import("@/db/seed/links");
  for (const l of REFERRAL_LINKS) { assert.equal(T.checkDestination(l.url, [], "earnova.test"), "", l.platform); const p = (await one<{ id: number; domain: string }>("select id, domain from platforms where slug = $1", [l.platform]))!; const h = new URL(l.url).hostname; assert.ok(h.endsWith(p.domain) || [".onelink.me", ".app", ".cello.so"].some((x) => h === p.domain.split(".")[0] + x), l.platform); assert.equal((await T.activeLink(p.id, "PK", false))!.url, l.url); }
});
test("category picks lead in the chosen order, but not in searches or chosen sorts", async () => {
  const { listPlatforms: list } = await import("@/lib/platforms"), c = "ai-training-jobs", all = await list({ category: c, limit: 50 });
  const picks = ["micro1", "atlas-capture", "claru", "adwa", "braintrust"]; assert.deepEqual(all.slice(0, 5).map((p) => p.slug), picks); assert.deepEqual(all.filter((p) => p.pinned).map((p) => p.slug), picks); assert.equal(new Set(all.map((p) => p.id)).size, all.length);
  for (const f of [{ category: c, sort: "name" }, { category: c, q: "data" }, {}]) assert.ok(!(await list(f)).some((p) => p.pinned)); assert.notEqual((await list({ category: "remote-jobs" }))[0].slug, "micro1");
});
test("partner links are validated", () => {
  const bad = ["http://track.example/a", "https://user:pw@track.example", "https://track.example:8443/", "https://127.0.0.1/", "https://localhost/", "javascript:alert(1)", "https://bit.ly/x", "https://evil.example/", "https://track.example.evil.example/", "https://earnova.test/go/x", "nonsense"];
  for (const u of bad) assert.ok(T.checkDestination(u, ["track.example"], "earnova.test"), u);
  assert.equal(T.checkDestination("https://go.track.example/a?b=1", ["track.example"], "earnova.test"), "");
  assert.equal(T.withClickId("https://a.example/?x=1", "subid", "abc"), "https://a.example/?x=1&subid=abc"); assert.equal(T.withClickId("https://a.example/{click_id}/go", "subid", "abc"), "https://a.example/abc/go");
});
test("targeting by country and device", () => { assert.ok(T.targeted({ countries: ["PK"] }, "PK")); assert.ok(!T.targeted({ countries: ["PK"] }, "US")); assert.ok(!T.targeted({ excluded_countries: ["US"] }, "US")); assert.ok(T.targeted({ countries: ["PK"] }, "")); assert.equal(T.deviceOf("iPhone"), "ios"); assert.equal(T.deviceOf("Linux; Android 14"), "android"); });
test("callback keys differ by network and change when replaced", () => { const k = T.callbackKey("s", 1, 1); assert.notEqual(k, T.callbackKey("s", 2, 1)); assert.notEqual(k, T.callbackKey("s", 1, 2)); assert.ok(T.sameKey(k, k)); assert.ok(!T.sameKey(k, "")); });
test("Stripe signatures are checked", () => { const t = Math.floor(Date.now() / 1000), b = "{}", sig = createHmac("sha256", "s").update(`${t}.${b}`).digest("hex"); assert.ok(P.verifyStripe(b, `t=${t},v1=${sig}`, "s")); assert.ok(!P.verifyStripe("{ }", `t=${t},v1=${sig}`, "s")); assert.ok(!P.verifyStripe(b, `t=${t},v1=${sig}`, "other")); assert.ok(!P.verifyStripe(b, `t=${t},v1=${sig}`, "s", Date.now() + 600e3), "old messages"); assert.ok(!P.verifyStripe(b, null, "s")); });

test("advertising rules", async () => {
  const s = { ...(await getSettings()), ads_adsense: "1", adsense_client: "ca-pub-1234567890123456", ads_adsterra: "1", ads_monetag: "1", ads_direct: "1" }, v = { country: "PK", device: "desktop" as const, consent: "all", gpc: false };
  assert.deepEqual(A.allowedNetworks(s, v), ["direct", "adsense"], "one outside network by default"); assert.equal(A.allowedNetworks({ ...s, ads_mix: "1" }, v).length, 4);
  assert.deepEqual(A.allowedNetworks({ ...s, ads_master: "0" }, v), []); assert.deepEqual(A.allowedNetworks(s, { ...v, consent: "" }), ["direct"]); assert.deepEqual(A.allowedNetworks(s, { ...v, gpc: true }), ["direct"]);
  assert.ok(!A.allowedNetworks({ ...s, ads_adsterra: "0", ads_monetag: "0" }, { ...v, country: "DE" }).includes("adsense"), "Europe needs a certified platform"); assert.ok(A.allowedNetworks({ ...s, cmp: "google" }, { ...v, country: "DE", consent: "" }).includes("adsense")); assert.equal(A.region(""), "europe");
  assert.ok(A.adsenseTag(s, { ...v, consent: "" })); assert.ok(!A.adsenseTag(s, { ...v, consent: "essential" })); assert.ok(!A.adsenseTag(s, { ...v, gpc: true })); assert.ok(!A.adsenseTag(s, { ...v, country: "DE" })); assert.ok(A.adsenseTag({ ...s, cmp: "google" }, { ...v, country: "DE" })); assert.ok(!A.adsenseTag({ ...s, adsense_client: "" }, v));
  const place = { key: "a", enabled: true, networks: ["adsense", "direct"], device: "all", countries: [], excluded_countries: [], daily_cap: 0 }, d = { id: 1, network: "direct", headline: "x", device: "all", countries: [], daily_cap: 2 }, g = { id: 2, network: "adsense", adsense_slot: "1234567890", device: "all", countries: [], daily_cap: 0 };
  const pick = (p: any, ads: any[], seen = {}, vv: any = v) => A.chooseAd(p, ads, ["direct", "adsense"], vv, seen);
  assert.equal(pick(place, [d, g])!.ad.id, 2); assert.equal(pick(place, [d, g])!.backup!.id, 1); assert.equal(pick(place, [d])!.ad.id, 1, "fallback"); assert.equal(pick(place, [d], { "ad:1": 2 }), null, "daily limit"); assert.equal(pick({ ...place, enabled: false }, [d]), null); assert.equal(pick({ ...place, device: "mobile" }, [d]), null); assert.equal(pick({ ...place, excluded_countries: ["PK"] }, [d]), null);
});
test("ad units accept IDs only, never scripts", () => {
  const ok = { network: "adsterra", unit_id: "a".repeat(32), unit_format: "banner", script_host: "www.highperformanceformat.com", width: 300, height: 250 }; assert.equal(A.unitProblem(ok), "");
  for (const bad of [{ unit_id: '"><script>' }, { script_host: "evil.example" }, { unit_format: "popunder" }, { width: 9000 }]) assert.ok(A.unitProblem({ ...ok, ...bad }), JSON.stringify(bad));
  assert.ok(A.unitProblem({ ...ok, network: "monetag", unit_id: "12345", unit_format: "banner" })); assert.match(A.unitHtml(ok), /invoke\.js/);
});
test("uploads are checked by content", () => { const png = Buffer.alloc(40); Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png); png.writeUInt32BE(200, 16); png.writeUInt32BE(100, 20); assert.deepEqual(U.readImage(png), { mime: "image/png", width: 200, height: 100 }); assert.equal(U.readImage(Buffer.from("<svg onload=alert(1)>".padEnd(60))), null); assert.equal(U.readImage(Buffer.from("GIF89a".padEnd(60))), null); });
test("report imports read each network's format and record failures", async () => {
  Object.assign(process.env, { ADSTERRA_API_KEY: "k", GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b", ADSENSE_REFRESH_TOKEN: "c" }); await setSetting("adsense_client", "ca-pub-1234567890123456");
  const day = new Date(Date.now() - 86400e3).toISOString().slice(0, 10), reply = (b: any, s = 200) => (async (u: any) => Response.json(String(u).includes("oauth2") ? { access_token: "t" } : b, { status: String(u).includes("oauth2") ? 200 : s })) as unknown as typeof fetch;
  assert.match((await I.syncReport("adsterra", reply({ items: [{ date: day, revenue: 1.5 }, { date: day, revenue: 0 }] }))).message, /^1 added/); assert.equal((await one("select status from ledger where source = 'adsterra' and occurred_on = $1", [day]))!.status, "estimated");
  assert.match((await I.syncReport("adsense", reply({ rows: [{ cells: [{ value: day }, { value: "PK" }, { value: "2.25" }] }] }))).message, /^1 added/);
  assert.equal((await I.syncReport("adsterra", reply({ surprise: 1 }))).ok, false); assert.equal((await I.syncReport("adsense", reply({}, 403))).ok, false); assert.equal((await one("select ok from integration_runs order by id desc limit 1"))!.ok, false);
});
test("staff roles only open their own areas", () => { assert.ok(can("admin", "integrations")); assert.ok(can("finance", "payouts")); assert.ok(!can("finance", "ads")); assert.ok(can("marketing", "ads")); assert.ok(!can("marketing", "ledger")); assert.ok(!can("user", "overview")); assert.ok(!can(undefined, "overview")); });
test("an older database is upgraded without losing balances, and only once", async () => {
  const { PGlite } = await import("@electric-sql/pglite"), l = await PGlite.create(), d = { q: async (t: string, p?: any[]) => (await l.query(t, p)).rows as any[], exec: async (s: string) => void (await l.exec(s)) };
  await d.exec(readFileSync("db/schema.sql", "utf8"));
  await d.exec(`insert into users (email,name,password_hash) values ('i@x.co','I','x'),('f@x.co','F','x'); insert into influencers (user_id, code, status) values (1,'oldcode','active'); insert into referral_signups (influencer_id,user_id,status,commission) values (1,2,'valid',9); insert into withdrawals (influencer_id, amount, status) values (1,4,'paid');
    insert into ads (name, placement, network, enabled, embed_code) values ('old','home-middle','adsterra',true,'<script>x</script>');`);
  assert.deepEqual(await migrate(d as any), ["001_monetization.sql", "002_category_pick.sql", "003_trending_pins.sql", "004_category_order.sql", "005_clipping_links.sql", "006_microtasks_picks.sql", "007_adsense_account.sql"]); assert.deepEqual(await migrate(d as any), []);
  assert.equal(Number((await d.q("select sum(amount) s from commissions where status = 'approved' and withdrawal_id is null"))[0].s), 5); const a = (await d.q("select * from ads"))[0]; assert.equal(a.enabled, false); assert.equal(a.embed_code, "");
  assert.equal((await d.q("select count(*)::int n from pg_tables where schemaname='public' and not rowsecurity"))[0].n, 0, "row level security on every table"); await l.close();
});
test("the owner can reset the admin login from the environment, once per change", async () => {
  const { ensureAdmin } = await import("@/db/setup"), { verifyPassword, hashPassword } = await import("@/lib/password"), old = { e: process.env.ADMIN_EMAIL, p: process.env.ADMIN_PASSWORD };
  const hash = async () => (await one<{ password_hash: string }>("select password_hash from users where email = 'locked@example.com' and role = 'admin' and status = 'active'"))!.password_hash;
  process.env.ADMIN_EMAIL = " Locked@Example.com "; process.env.ADMIN_PASSWORD = "first-password-1"; await ensureAdmin(q); assert.ok(await verifyPassword("first-password-1", await hash()));
  await q("update users set password_hash = $1, status = 'suspended' where email = 'locked@example.com'", [await hashPassword("changed-on-site-1")]); await ensureAdmin(q);
  await q("update users set status = 'active' where email = 'locked@example.com'"); assert.ok(await verifyPassword("changed-on-site-1", await hash()), "the same pair is not applied twice");
  process.env.ADMIN_PASSWORD = "second-password-2"; await ensureAdmin(q); assert.ok(await verifyPassword("second-password-2", await hash()));
  assert.ok(!(await one<{ value: string }>("select value from settings where key = '_admin_login'"))!.value.includes("second"));
  process.env.ADMIN_EMAIL = old.e ?? ""; process.env.ADMIN_PASSWORD = old.p ?? "";
});
test("outside units run in a page that is kept apart from the site", async () => {
  const E = await import("@/lib/env"), A = await import("@/lib/ads"), old = { a: process.env.AD_FRAME_ORIGIN, s: process.env.SITE_URL };
  process.env.SITE_URL = "https://site.example"; process.env.AD_FRAME_ORIGIN = "https://site.example/"; assert.equal(E.adOrigin(), "", "the site's own address is never used");
  process.env.AD_FRAME_ORIGIN = "https://main--site.example/x"; assert.equal(E.adOrigin(), "https://main--site.example"); process.env.AD_FRAME_ORIGIN = "nonsense"; assert.equal(E.adOrigin(), "");
  for (const [k, v] of [["AD_FRAME_ORIGIN", old.a], ["SITE_URL", old.s]] as const) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  const html = A.unitHtml({ network: "adsterra", unit_id: "a".repeat(32), unit_format: "banner", script_host: "www.highperformanceformat.com", width: 320, height: 50 });
  assert.match(html, /name="color-scheme" content="light"/); assert.match(html, /https:\/\/www\.highperformanceformat\.com\/a{32}\/invoke\.js/);
});
test("the owner's built-in units come only from the approved host and known names", async () => {
  const U = await import("@/lib/earnova-units");
  for (const n of ["wide", "mobile", "square", "native", "extra"]) { const h = U.bundleHtml(n)!; assert.ok([...h.matchAll(/src="https:\/\/([^/"]+)/g)].every((m) => m[1] === U.UNIT_HOST), n); assert.match(h, /earnova-ad:/); }
  for (const n of ["", "toString", "constructor", "nope"]) assert.equal(U.bundleHtml(n), null);
});
