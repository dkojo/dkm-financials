// Server-side only: the browser never talks to the API directly.
import { cookies } from "next/headers";

export const API_URL = process.env.API_URL ?? "http://localhost:4000";
export const SESSION_COOKIE = "dkm_admin_session";

export async function sessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

export class Unauthorized extends Error {}

export async function apiGet<T>(path: string): Promise<T> {
  const token = await sessionToken();
  if (!token) throw new Unauthorized();
  const res = await fetch(`${API_URL}${path}`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
  if (res.status === 401 || res.status === 403) throw new Unauthorized();
  if (!res.ok) throw new Error(`API ${path} failed with ${res.status}`);
  return res.json() as Promise<T>;
}
