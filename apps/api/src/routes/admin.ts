import type { FastifyInstance } from "fastify";
import { db } from "../db.js";
import { requireSession } from "./auth.js";
import { adminOverviewSchema, authErrors, bearer } from "../schemas.js";

export async function adminRoutes(app: FastifyInstance) {
  app.get("/admin/me", {
    preHandler: requireSession("admin"),
    schema: {
      tags: ["admin"],
      summary: "The signed-in staff member",
      security: bearer,
      response: {
        200: { type: "object", properties: { firstName: { type: "string" }, lastName: { type: "string" } } },
        ...authErrors,
      },
    },
  }, async (req) => {
    const { rows } = await db.query("select first_name, last_name from users where id = $1", [req.session!.userId]);
    return { firstName: rows[0]?.first_name, lastName: rows[0]?.last_name };
  });

  app.get("/admin/overview", {
    preHandler: requireSession("admin"),
    schema: {
      tags: ["admin"],
      summary: "Counts, service queue and latest activity for the admin overview",
      security: bearer,
      response: { 200: adminOverviewSchema, ...authErrors },
    },
  }, async () => {
    const [counts, byStatus, queue, activity] = await Promise.all([
      db.query(`
        select
          (select count(*) from service_requests where status <> 'resolved')::int as open_requests,
          (select count(*) from service_requests where status = 'needs_review')::int as needs_review,
          (select count(*) from policies where status = 'active')::int as active_policies,
          (select count(*) from users where role = 'client')::int as clients,
          (select count(*) from users where role = 'client' and created_at >= date_trunc('month', now()))::int as new_clients`),
      db.query(`
        select status, count(*)::int as count from service_requests
         where status <> 'resolved' group by status`),
      db.query(`
        select r.ref, u.first_name || ' ' || u.last_name as client, r.type, r.status,
               to_char(r.created_at at time zone 'UTC', 'YYYY-MM-DD') as received
          from service_requests r join users u on u.id = r.user_id
         order by r.created_at desc limit 5`),
      db.query(`
        select actor_label, action, target, detail, created_at
          from audit_log order by created_at desc limit 1`),
    ]);

    const c = counts.rows[0];
    const statusCount = (s: string) => byStatus.rows.find((r) => r.status === s)?.count ?? 0;
    const a = activity.rows[0];

    return {
      openRequests: c.open_requests,
      needsReview: c.needs_review,
      activePolicies: c.active_policies,
      clients: c.clients,
      newClientsThisMonth: c.new_clients,
      openByStatus: [
        { status: "needs_review", count: statusCount("needs_review") },
        { status: "in_progress", count: statusCount("in_progress") },
        { status: "waiting_on_client", count: statusCount("waiting_on_client") },
      ],
      queue: queue.rows,
      latestActivity: a
        ? { summary: `${a.actor_label} ${a.action}${a.target ? ` ${a.target}` : ""}`, detail: a.detail, at: a.created_at }
        : null,
    };
  });
}
