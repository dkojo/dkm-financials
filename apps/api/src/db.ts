import { readFileSync } from "node:fs";
import pg from "pg";

const env = process.env;

// On AWS, RDS requires TLS. POSTGRES_SSL_CA points at the RDS CA bundle baked into the image,
// so the server certificate (and its hostname) is verified. Locally it's unset: plain connection.
const ssl = env.POSTGRES_SSL_CA ? { ca: readFileSync(env.POSTGRES_SSL_CA, "utf8") } : undefined;

export const db = new pg.Pool({
  host: env.POSTGRES_HOST ?? "localhost",
  port: Number(env.POSTGRES_PORT ?? 5432),
  user: env.POSTGRES_USER,
  password: env.POSTGRES_PASSWORD,
  database: env.POSTGRES_DB,
  ssl,
});
