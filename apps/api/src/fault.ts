import type { FastifyInstance } from "fastify";

// Fault injection for canary demos. FAULT_ERROR_RATE (0 to 1, default 0 = off) makes
// that share of requests fail with 500, so a "bad release" can be simulated with a
// config change alone. Probes are never failed: the pods stay Ready and take traffic,
// and the Argo Rollouts analysis has to spot the errors in Prometheus.
const rate = Math.min(Math.max(Number(process.env.FAULT_ERROR_RATE ?? 0) || 0, 0), 1);
const PROBES = new Set(["/health", "/ready"]);

export function registerFaultInjection(app: FastifyInstance) {
  if (rate === 0) return;
  app.log.warn({ rate }, "fault injection is ON: failing this share of requests with 500");
  app.addHook("onRequest", async (req, reply) => {
    if (PROBES.has(req.routeOptions.url ?? "")) return;
    if (Math.random() < rate) {
      return reply.code(500).send({ error: "injected fault (FAULT_ERROR_RATE)" });
    }
  });
}
