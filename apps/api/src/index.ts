import Fastify from "fastify";
import { db } from "./db.js";
import { redis } from "./redis.js";
import { authRoutes } from "./routes/auth.js";
import { meRoutes } from "./routes/me.js";
import { adminRoutes } from "./routes/admin.js";
import { registerSpec, registerUi } from "./docs.js";
import { registerHttpMetrics, startMetricsServer } from "./metrics.js";
import { registerFaultInjection } from "./fault.js";

const app = Fastify({ logger: true });

await registerSpec(app);
registerHttpMetrics(app);
registerFaultInjection(app); // off unless FAULT_ERROR_RATE > 0 (canary demo)

// Liveness: the process is up.
app.get("/health", {
  schema: {
    tags: ["health"],
    summary: "Liveness: is the process up?",
    response: { 200: { type: "object", properties: { status: { type: "string", enum: ["ok"] } } } },
  },
}, async () => ({ status: "ok" }));

// Readiness: Postgres and Redis both answer. Kubernetes will probe this later.
const readySchema = {
  type: "object",
  properties: {
    status: { type: "string", enum: ["ready", "not ready"] },
    checks: { type: "object", properties: { postgres: { type: "boolean" }, redis: { type: "boolean" } } },
  },
} as const;

app.get("/ready", {
  schema: {
    tags: ["health"],
    summary: "Readiness: can it reach Postgres and Redis?",
    response: { 200: readySchema, 503: readySchema },
  },
}, async (_req, reply) => {
  const checks = { postgres: false, redis: false };
  try {
    await db.query("select 1");
    checks.postgres = true;
  } catch (err) {
    app.log.warn({ err }, "postgres check failed");
  }
  try {
    checks.redis = (await redis.ping()) === "PONG";
  } catch (err) {
    app.log.warn({ err }, "redis check failed");
  }
  const ok = checks.postgres && checks.redis;
  return reply.code(ok ? 200 : 503).send({ status: ok ? "ready" : "not ready", checks });
});

await app.register(authRoutes);
await app.register(meRoutes);
await app.register(adminRoutes);
await registerUi(app);

const metricsServer = startMetricsServer(Number(process.env.METRICS_PORT ?? 9464));

const shutdown = async () => {
  metricsServer.close();
  await app.close();
  await db.end();
  redis.disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await redis.connect().catch((err) => app.log.warn({ err }, "redis not reachable at startup"));
await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 4000) });
