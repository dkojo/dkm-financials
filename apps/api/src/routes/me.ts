import type { FastifyInstance } from "fastify";
import { db } from "../db.js";
import { requireSession } from "./auth.js";
import { authErrors, bearer, clientOverviewSchema } from "../schemas.js";

export async function meRoutes(app: FastifyInstance) {
  // Everything the client portal's overview page needs, in one call.
  app.get("/me/overview", {
    preHandler: requireSession("client"),
    schema: {
      tags: ["client"],
      summary: "Everything the client portal's overview page shows",
      security: bearer,
      response: { 200: clientOverviewSchema, ...authErrors },
    },
  }, async (req, reply) => {
    const userId = req.session!.userId;

    const [user, policies, docs] = await Promise.all([
      db.query("select first_name, last_name from users where id = $1", [userId]),
      db.query(
        `select product, policy_number, status,
                coverage_cents::float8 / 100 as coverage,
                premium_cents::float8 / 100 as premium,
                to_char(next_due, 'YYYY-MM-DD') as next_due
           from policies where user_id = $1 order by next_due nulls last`,
        [userId],
      ),
      db.query(
        `select d.title, p.product, p.policy_number,
                to_char(d.posted_at, 'YYYY-MM-DD') as posted_on,
                d.read_at is null as unread
           from documents d left join policies p on p.id = d.policy_id
          where d.user_id = $1 order by d.posted_at desc`,
        [userId],
      ),
    ]);

    if (!user.rows[0]) return reply.code(401).send({ error: "unauthorized" });

    const active = policies.rows.filter((p) => p.status === "active");
    const next = active.find((p) => p.next_due);
    const unread = docs.rows.filter((d) => d.unread);

    return {
      firstName: user.rows[0].first_name,
      lastName: user.rows[0].last_name,
      activePolicies: active.length,
      nextPayment: next ? { amount: next.premium, due: next.next_due } : null,
      newDocuments: { count: unread.length, latestTitle: unread[0]?.title ?? null },
      policies: policies.rows.map((p) => ({
        product: p.product,
        number: p.policy_number,
        coverage: p.coverage,
        nextDue: p.next_due,
        status: p.status,
      })),
      latestDocument: docs.rows[0]
        ? { title: docs.rows[0].title, product: docs.rows[0].product, policyNumber: docs.rows[0].policy_number, postedOn: docs.rows[0].posted_on }
        : null,
    };
  });
}
