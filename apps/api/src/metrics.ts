import { createServer, type Server } from "node:http";
import type { FastifyInstance } from "fastify";
import { Counter, Gauge, Histogram, Registry, collectDefaultMetrics } from "prom-client";
import { db } from "./db.js";

// Prometheus metrics, served on their own port (METRICS_PORT, default 9464) so
// they are never exposed on the app port that web and admin call.
export const registry = new Registry();
collectDefaultMetrics({ register: registry }); // CPU, memory, event-loop lag, GC

const httpRequests = new Counter({
  name: "http_requests_total",
  help: "HTTP requests handled by the API",
  labelNames: ["method", "route", "status_code"] as const,
  registers: [registry],
});

const httpDuration = new Histogram({
  name: "http_request_duration_seconds",
  help: "Time to handle an HTTP request",
  labelNames: ["method", "route", "status_code"] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
  registers: [registry],
});

export const loginAttempts = new Counter({
  name: "dkm_login_attempts_total",
  help: "Sign-in attempts by portal and outcome",
  labelNames: ["portal", "outcome"] as const, // outcome: success | invalid | locked
  registers: [registry],
});

new Gauge({
  name: "dkm_db_pool_connections",
  help: "Postgres pool connections by state",
  labelNames: ["state"] as const,
  registers: [registry],
  collect() {
    this.set({ state: "total" }, db.totalCount);
    this.set({ state: "idle" }, db.idleCount);
    this.set({ state: "waiting" }, db.waitingCount);
  },
});

// Probes run every few seconds and would drown out real traffic.
const SKIP = new Set(["/health", "/ready"]);

export function registerHttpMetrics(app: FastifyInstance) {
  app.addHook("onResponse", async (req, reply) => {
    // The route template (e.g. /admin/overview), never the raw URL, so labels stay few.
    const route = req.routeOptions.url ?? "unmatched";
    if (SKIP.has(route)) return;
    const labels = { method: req.method, route, status_code: String(reply.statusCode) };
    httpRequests.inc(labels);
    httpDuration.observe(labels, reply.elapsedTime / 1000);
  });
}

export function startMetricsServer(port: number): Server {
  const server = createServer(async (req, res) => {
    if (req.method === "GET" && req.url === "/metrics") {
      res.setHeader("Content-Type", registry.contentType);
      res.end(await registry.metrics());
      return;
    }
    res.statusCode = 404;
    res.end();
  });
  return server.listen(port, "0.0.0.0");
}
