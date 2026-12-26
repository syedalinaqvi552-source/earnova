import { db } from "@/lib/db";
import { setup } from "@/db/setup";
// Safe to run more than once: tables use "if not exists" and seed data only loads into an empty database.
if (!process.env.DATABASE_URL && (process.env.RENDER || process.env.NETLIFY)) { console.error("Add DATABASE_URL (your Neon connection string) to the environment variables, then deploy again."); process.exit(1); }
if (!process.env.DATABASE_URL) { console.log("DATABASE_URL is not set, so the app will create its embedded database on first start."); process.exit(0); }
const d = await db();
await setup(d);
const [n] = await d.q("select (select count(*)::int from platforms) platforms, (select count(*)::int from categories) categories, (select count(*)::int from countries) countries, (select count(*)::int from users where role='admin') admins");
console.log("Database ready:", n);
await d.end();
