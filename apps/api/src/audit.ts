import { db } from "./db.js";

export async function audit(entry: { actorId: string | null; actorLabel: string; action: string; target?: string; detail?: string }) {
  await db.query(
    "insert into audit_log (actor_id, actor_label, action, target, detail) values ($1, $2, $3, $4, $5)",
    [entry.actorId, entry.actorLabel, entry.action, entry.target ?? null, entry.detail ?? null],
  );
}
