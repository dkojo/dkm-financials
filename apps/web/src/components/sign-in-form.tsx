"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Icon } from "./icons";

const input =
  "mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-[15px] text-ink placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 focus:outline-none";

export function SignInForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Not connected to the API yet: the next phase adds real sign-in.
  // preventDefault also keeps the password out of the URL.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice("Sign-in isn't connected yet. For now, open the sample account below.");
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
      <div>
        <label htmlFor="email" className="text-sm font-semibold text-ink">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required placeholder="name@example.com" className={input} />
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-semibold text-ink">Password</label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Enter your password"
            className={`${input} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-500 hover:text-brand-700"
          >
            <Icon name={showPassword ? "eyeOff" : "eye"} width={18} height={18} />
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between text-sm">
        <label className="flex items-center gap-2 text-slate-600">
          <input type="checkbox" name="remember" className="size-4 rounded border-slate-300 accent-brand-600" />
          Remember me
        </label>
        <Link href="/contact" className="font-semibold text-brand-700 hover:text-brand-600">Forgot password?</Link>
      </div>
      <button type="submit" className="w-full rounded-lg bg-brand-700 py-3 text-[15px] font-semibold text-white hover:bg-brand-800">
        Sign in
      </button>
      {notice && (
        <p role="status" className="rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">
          {notice} <Link href="/portal" className="font-semibold underline">Open sample account</Link>
        </p>
      )}
    </form>
  );
}
