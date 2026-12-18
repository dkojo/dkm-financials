import { createHash, randomBytes } from "node:crypto";
import { redis } from "./redis.js";

export type Role = "client" | "admin";
export type Session = { userId: string; role: Role };

export const SESSION_TTL = 60 * 60 * 8; // 8 hours
export const REMEMBER_TTL = 60 * 60 * 24 * 30; // 30 days

// Redis only ever sees a hash of the token, so a leaked Redis dump can't be replayed as cookies.
const key = (token: string) => `session:${createHash("sha256").update(token).digest("hex")}`;

export async function createSession(session: Session, ttl: number) {
  const token = randomBytes(32).toString("base64url");
  await redis.set(key(token), JSON.stringify(session), "EX", ttl);
  return token;
}

export async function getSession(token: string): Promise<Session | null> {
  const raw = await redis.get(key(token));
  return raw ? (JSON.parse(raw) as Session) : null;
}

export async function deleteSession(token: string) {
  await redis.del(key(token));
}
