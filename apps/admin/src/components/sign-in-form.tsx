"use client";

import { useActionState, useState } from "react";
import { Icon } from "@dkm/ui";
import { signIn, type SignInState } from "@/lib/auth-actions";

const input =
  "mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-[15px] text-ink placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 focus:outline-none";

export function SignInForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, { error: null, email: "" });

  return (
    <form action={action} className="mt-6 space-y-5">
      <div>
        <label htmlFor="email" className="text-sm font-semibold text-ink">Company email</label>
        <input id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email} placeholder="name@company.com" className={input} />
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
        <span className="text-slate-600">Company account required</span>
        <a href="mailto:it-help@example.com" className="font-semibold text-brand-700 hover:text-brand-600">Forgot password?</a>
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-brand-800 py-3 text-[15px] font-semibold text-white hover:bg-brand-900 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in to admin workspace"}
      </button>
    </form>
  );
}
