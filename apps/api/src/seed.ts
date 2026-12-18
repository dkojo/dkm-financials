// Dev-only test data: one client (Morgan Taylor) with two policies, and one admin.
// Passwords come from .env so none are committed.
import { hash } from "@node-rs/argon2";
import { db } from "./db.js";

const clientPassword = process.env.SEED_CLIENT_PASSWORD;
const adminPassword = process.env.SEED_ADMIN_PASSWORD;
if (!clientPassword || !adminPassword) {
  console.error("Set SEED_CLIENT_PASSWORD and SEED_ADMIN_PASSWORD in .env first.");
  process.exit(1);
}

async function upsertUser(email: string, password: string, first: string, last: string, role: "client" | "admin") {
  const { rows } = await db.query<{ id: string }>(
    `insert into users (email, password_hash, first_name, last_name, role) values ($1, $2, $3, $4, $5)
     on conflict (email) do update set password_hash = excluded.password_hash, first_name = excluded.first_name,
       last_name = excluded.last_name, role = excluded.role
     returning id`,
    [email, await hash(password), first, last, role],
  );
  return rows[0].id;
}

const morgan = await upsertUser("morgan.taylor@example.com", clientPassword, "Morgan", "Taylor", "client");
await upsertUser("admin@example.com", adminPassword, "Dana", "Admin", "admin");

// Reset Morgan's policies and documents so the seed can be re-run safely.
await db.query("delete from documents where user_id = $1", [morgan]);
await db.query("delete from policies where user_id = $1", [morgan]);
const { rows } = await db.query<{ id: string }>(
  `insert into policies (user_id, product, policy_number, coverage_cents, premium_cents, next_due, status) values
     ($1, 'Term Life · 20 years', 'TL-20481', 25000000, 4860, '2027-01-15', 'active'),
     ($1, 'Whole Life', 'WL-30529', 10000000, 11250, '2027-02-01', 'active')
   returning id`,
  [morgan],
);
await db.query(
  `insert into documents (user_id, policy_id, title, posted_at) values
     ($1, $2, '2026 annual policy statement', '2026-12-12T09:00:00Z')`,
  [morgan, rows[0].id],
);

console.log("seeded morgan.taylor@example.com (client) and admin@example.com (admin)");
await db.end();
