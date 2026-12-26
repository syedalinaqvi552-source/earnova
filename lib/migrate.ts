import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Driver } from "./db";

/** Applies each file in db/migrations once, in name order. A file and its record are saved together, so a failed file leaves nothing behind. */
export async function migrate(d: Pick<Driver, "q" | "exec">) {
  await d.exec("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await d.q<{ name: string }>("select name from schema_migrations")).map((r) => r.name));
  const dir = path.join(process.cwd(), "db/migrations"), applied: string[] = [];
  for (const f of (await readdir(dir)).filter((x) => /^\d{3}_[\w-]+\.sql$/.test(x)).sort()) {
    if (done.has(f)) continue;
    await d.exec(`insert into schema_migrations (name) values ('${f}');\n${await readFile(path.join(dir, f), "utf8")}`);
    applied.push(f);
  }
  return applied;
}
