// Dev-only test data. Safe to re-run: it resets everything it creates.
// Passwords come from .env so none are committed.
import { randomBytes } from "node:crypto";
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

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const daysAgo = (d: number) => hoursAgo(d * 24);

// --- Sign-in users -----------------------------------------------------------
const morgan = await upsertUser("morgan.taylor@example.com", clientPassword, "Morgan", "Taylor", "client");
const admin = await upsertUser("admin@example.com", adminPassword, "Jordan", "Lee", "admin");

// --- Reset seeded data -----------------------------------------------------
await db.query("delete from users where email like '%@seed.example.com'"); // cascades to their policies/requests
await db.query("truncate service_requests, audit_log");
await db.query("alter sequence service_request_ref_seq restart with 1040");
await db.query("delete from documents where user_id = $1", [morgan]);
await db.query("delete from policies where user_id = $1", [morgan]);

// --- Morgan's policies and documents ----------------------------------------
const { rows: morganPolicies } = await db.query<{ id: string }>(
  `insert into policies (user_id, product, policy_number, coverage_cents, premium_cents, next_due, status) values
     ($1, 'Term Life · 20 years', 'TL-20481', 25000000, 4860, '2027-01-15', 'active'),
     ($1, 'Whole Life', 'WL-30529', 10000000, 11250, '2027-02-01', 'active')
   returning id`,
  [morgan],
);
await db.query(
  `insert into documents (user_id, policy_id, title, posted_at) values ($1, $2, '2026 annual policy statement', '2026-12-12T09:00:00Z')`,
  [morgan, morganPolicies[0].id],
);

// --- Other clients (they can't sign in: their password is random and thrown away) ---
const names = [
  ["Avery", "Reed"], ["Riley", "Chen"], ["Casey", "Patel"], ["Jamie", "Okafor"], ["Taylor", "Brooks"],
  ["Sam", "Rivera"], ["Alex", "Nguyen"], ["Jordan", "Mensah"], ["Quinn", "Walsh"], ["Drew", "Kim"],
  ["Rowan", "Silva"], ["Parker", "Hughes"], ["Emerson", "Diaz"], ["Hayden", "Boateng"],
];
const unusable = await hash(randomBytes(32).toString("hex"));
const clientIds: string[] = [];
for (const [i, [first, last]] of names.entries()) {
  const { rows } = await db.query<{ id: string }>(
    `insert into users (email, password_hash, first_name, last_name, role, created_at)
     values ($1, $2, $3, $4, 'client', $5) returning id`,
    [`${first}.${last}@seed.example.com`.toLowerCase(), unusable, first, last, daysAgo(i < 5 ? i : 40 + i * 9)],
  );
  clientIds.push(rows[0].id);
  await db.query(
    `insert into policies (user_id, product, policy_number, coverage_cents, premium_cents, next_due, status)
     values ($1, $2, $3, $4, $5, current_date + $6::int, $7)`,
    [rows[0].id, i % 2 ? "Whole Life" : "Term Life · 20 years", `${i % 2 ? "WL" : "TL"}-${31000 + i}`,
     (i % 4 + 1) * 5000000, 3500 + i * 410, 10 + i * 3, i === 9 ? "lapsed" : "active"],
  );
}

// --- Service requests (inserted oldest first so the newest gets the highest SR number) ---
const types = ["Beneficiary update", "Payment inquiry", "Document request", "Address change", "Policy loan question", "Coverage review"];
const statuses = [
  ...Array(4).fill("resolved"), ...Array(5).fill("waiting_on_client"),
  ...Array(11).fill("in_progress"), ...Array(8).fill("needs_review"),
];
// Make the three newest match the overview design: needs review, in progress, resolved.
statuses.splice(statuses.length - 3, 3, "resolved", "in_progress", "needs_review");
statuses.splice(3, 1, "needs_review");
const owners = [...clientIds, morgan];
for (const [i, status] of statuses.entries()) {
  const age = statuses.length - 1 - i; // last one is newest
  const userId = age < 3 ? clientIds[age === 0 ? 0 : age === 1 ? 1 : 2] : owners[i % owners.length];
  const type = age === 0 ? types[0] : age === 1 ? types[1] : age === 2 ? types[2] : types[i % types.length];
  await db.query(
    "insert into service_requests (user_id, type, status, created_at, updated_at) values ($1, $2, $3, $4, $4)",
    [userId, type, status, hoursAgo(1 + age * 7)],
  );
}

// --- Audit log ---------------------------------------------------------------
const { rows: latest } = await db.query<{ ref: string; type: string }>(
  "select ref, type from service_requests where status = 'in_progress' order by created_at desc limit 1",
);
await db.query(
  `insert into audit_log (actor_id, actor_label, action, target, detail, created_at) values
     ($1, 'Jordan Lee', 'assigned', $2, $3, $4),
     (null, 'Payments team', 'updated', $2, $3, $5)`,
  [admin, latest[0].ref, latest[0].type, hoursAgo(3), hoursAgo(0.5)],
);

console.log(`seeded morgan.taylor@example.com (client), admin@example.com (admin, Jordan Lee), ${names.length} more clients, ${statuses.length} service requests`);
await db.end();
