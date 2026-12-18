import Fastify from "fastify";
import pg from "pg";
import { Redis } from "ioredis";

const env = process.env;

const db = new pg.Pool({
  host: env.POSTGRES_HOST ?? "localhost",
  port: Number(env.POSTGRES_PORT ?? 5432),
  user: env.POSTGRES_USER,
  password: env.POSTGRES_PASSWORD,
  database: env.POSTGRES_DB,
});

const redis = new Redis(env.REDIS_URL ?? "redis://localhost:6379", {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
});

const app = Fastify({ logger: true });

// Liveness: the process is up.
app.get("/health", async () => ({ status: "ok" }));

// Readiness: Postgres and Redis both answer. Kubernetes will probe this later.
app.get("/ready", async (_req, reply) => {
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

const shutdown = async () => {
  await app.close();
  await db.end();
  redis.disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await redis.connect().catch((err) => app.log.warn({ err }, "redis not reachable at startup"));
await app.listen({ host: "0.0.0.0", port: Number(env.PORT ?? 4000) });
