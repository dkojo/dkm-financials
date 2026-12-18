"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL, SESSION_COOKIE, sessionToken } from "./api";

export type SignInState = { error: string | null; email: string };

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const remember = form.get("remember") === "on";

  if (!email || !password) return { error: "Enter your email address and password.", email };

  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, remember, portal: "client" }),
      cache: "no-store",
    });
  } catch {
    return { error: "We can't reach the sign-in service right now. Please try again shortly.", email };
  }

  if (res.status === 429) return { error: "Too many attempts. Please wait 15 minutes and try again.", email };
  if (!res.ok) return { error: "That email and password don't match our records.", email };

  const { token, expiresIn } = (await res.json()) as { token: string; expiresIn: number };
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: expiresIn,
  });
  redirect("/portal");
}

export async function signOut() {
  const token = await sessionToken();
  if (token) {
    await fetch(`${API_URL}/auth/logout`, { method: "POST", headers: { authorization: `Bearer ${token}` } }).catch(() => {});
  }
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/sign-in");
}
