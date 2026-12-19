import type { FastifyInstance, FastifyRequest } from "fastify";
import { hash, verify } from "@node-rs/argon2";
import { audit } from "../audit.js";
import { db } from "../db.js";
import { loginAttempts } from "../metrics.js";
import { errorSchema } from "../schemas.js";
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
      tags: ["auth"],
      summary: "Sign in and get a session token",
      description: `After ${MAX_FAILURES} failed attempts an email is locked for ${LOCKOUT_SECONDS / 60} minutes (429). ` +
        "A wrong password, an unknown email and the wrong portal all return the same 401.",
      body: {
        type: "object",
        required: ["email", "password", "portal"],
        additionalProperties: false,
        properties: {
          email: { type: "string", minLength: 3, maxLength: 254 },
          password: { type: "string", minLength: 1, maxLength: 200 },
          portal: { type: "string", enum: ["client", "admin"] },
          remember: { type: "boolean", description: "Clients only: 30-day session instead of 8 hours" },
        },
      },
      response: {
        200: {
          type: "object",
          properties: {
            token: { type: "string", description: "Send as `Authorization: Bearer <token>`" },
            expiresIn: { type: "integer", description: "Seconds until the session expires" },
            user: {
              type: "object",
              properties: { firstName: { type: "string" }, role: { type: "string", enum: ["client", "admin"] } },
            },
          },
        },
        401: { description: "Invalid credentials", ...errorSchema },
        429: { description: "Too many failed attempts", ...errorSchema },
      },
    },
  }, async (req, reply) => {
    const email = req.body.email.trim().toLowerCase();
    const failKey = `login-fail:${email}`;

    if (Number(await redis.get(failKey)) >= MAX_FAILURES) {
      loginAttempts.inc({ portal: req.body.portal, outcome: "locked" });
      return reply.code(429).send({ error: "too_many_attempts" });
    }

    const { rows } = await db.query<{ id: string; password_hash: string; first_name: string; last_name: string; role: Role }>(
      "select id, password_hash, first_name, last_name, role from users where email = $1",
      [email],
    );
    const user = rows[0];
    const ok = await verify(user?.password_hash ?? dummyHash, req.body.password);

    // A wrong password and a user signing in to the wrong portal get the same answer.
    if (!user || !ok || user.role !== req.body.portal) {
      await redis.multi().incr(failKey).expire(failKey, LOCKOUT_SECONDS).exec();
      loginAttempts.inc({ portal: req.body.portal, outcome: "invalid" });
      return reply.code(401).send({ error: "invalid_credentials" });
    }

    await redis.del(failKey);
    loginAttempts.inc({ portal: req.body.portal, outcome: "success" });
    // "Remember me" is for clients only; staff sessions always expire after a working day.
    const ttl = req.body.remember && user.role === "client" ? REMEMBER_TTL : SESSION_TTL;
    const token = await createSession({ userId: user.id, role: user.role }, ttl);
    req.log.info({ userId: user.id, role: user.role }, "signed in");
    if (user.role === "admin") {
      await audit({ actorId: user.id, actorLabel: `${user.first_name} ${user.last_name}`, action: "signed in to", target: "the admin workspace" });
    }
    return { token, expiresIn: ttl, user: { firstName: user.first_name, role: user.role } };
  });

  app.post("/auth/logout", {
    schema: {
      tags: ["auth"],
      summary: "End the session (always succeeds)",
      security: [{ bearerAuth: [] }],
      response: { 204: { description: "Signed out", type: "null" } },
    },
  }, async (req, reply) => {
    const token = bearer(req);
    if (token) await deleteSession(token);
    return reply.code(204).send();
  });
}
