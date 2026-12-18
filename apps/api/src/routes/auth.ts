import type { FastifyInstance, FastifyRequest } from "fastify";
import { hash, verify } from "@node-rs/argon2";
import { db } from "../db.js";
import { redis } from "../redis.js";
import { createSession, deleteSession, getSession, REMEMBER_TTL, SESSION_TTL, type Role, type Session } from "../sessions.js";

const MAX_FAILURES = 5;
const LOCKOUT_SECONDS = 15 * 60;

declare module "fastify" {
  interface FastifyRequest {
    session?: Session;
  }
}

export function bearer(req: FastifyRequest) {
  const h = req.headers.authorization;
  return h?.startsWith("Bearer ") ? h.slice(7) : null;
}

// preHandler for routes that need a signed-in user, optionally with a given role.
export function requireSession(role?: Role) {
  return async (req: FastifyRequest, reply: import("fastify").FastifyReply) => {
    const token = bearer(req);
    const session = token ? await getSession(token) : null;
    if (!session) return reply.code(401).send({ error: "unauthorized" });
    if (role && session.role !== role) return reply.code(403).send({ error: "forbidden" });
    req.session = session;
  };
}

type LoginBody = { email: string; password: string; portal: Role; remember?: boolean };

export async function authRoutes(app: FastifyInstance) {
  // Verified against when the email doesn't exist, so response time doesn't reveal which emails are registered.
  const dummyHash = await hash("not-a-real-password");

  app.post<{ Body: LoginBody }>("/auth/login", {
    schema: {
      body: {
        type: "object",
        required: ["email", "password", "portal"],
        additionalProperties: false,
        properties: {
          email: { type: "string", minLength: 3, maxLength: 254 },
          password: { type: "string", minLength: 1, maxLength: 200 },
          portal: { type: "string", enum: ["client", "admin"] },
          remember: { type: "boolean" },
        },
      },
    },
  }, async (req, reply) => {
    const email = req.body.email.trim().toLowerCase();
    const failKey = `login-fail:${email}`;

    if (Number(await redis.get(failKey)) >= MAX_FAILURES) {
      return reply.code(429).send({ error: "too_many_attempts" });
    }

    const { rows } = await db.query<{ id: string; password_hash: string; first_name: string; role: Role }>(
      "select id, password_hash, first_name, role from users where email = $1",
      [email],
    );
    const user = rows[0];
    const ok = await verify(user?.password_hash ?? dummyHash, req.body.password);

    // A wrong password and a user signing in to the wrong portal get the same answer.
    if (!user || !ok || user.role !== req.body.portal) {
      await redis.multi().incr(failKey).expire(failKey, LOCKOUT_SECONDS).exec();
      return reply.code(401).send({ error: "invalid_credentials" });
    }

    await redis.del(failKey);
    const ttl = req.body.remember ? REMEMBER_TTL : SESSION_TTL;
    const token = await createSession({ userId: user.id, role: user.role }, ttl);
    req.log.info({ userId: user.id, role: user.role }, "signed in");
    return { token, expiresIn: ttl, user: { firstName: user.first_name, role: user.role } };
  });

  app.post("/auth/logout", async (req, reply) => {
    const token = bearer(req);
    if (token) await deleteSession(token);
    return reply.code(204).send();
  });
}
