// Applies migrations/*.sql in name order, each once, each in its own transaction.
import { readdir, readFile } from "node:fs/promises";
import { db } from "./db.js";

const dir = new URL("../migrations/", import.meta.url);

await db.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
const done = new Set((await db.query<{ name: string }>("select name from schema_migrations")).rows.map((r) => r.name));
const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();

for (const file of files) {
  if (done.has(file)) continue;
  const client = await db.connect();
  try {
    await client.query("begin");
    await client.query(await readFile(new URL(file, dir), "utf8"));
    await client.query("insert into schema_migrations (name) values ($1)", [file]);
    await client.query("commit");
    console.log(`applied ${file}`);
  } catch (err) {
    await client.query("rollback");
    console.error(`failed ${file}`);
    throw err;
  } finally {
    client.release();
  }
}
console.log(files.every((f) => done.has(f)) ? "database already up to date" : "migrations complete");
await db.end();
