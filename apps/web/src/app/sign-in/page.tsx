import { CurrentYear } from "@/components/current-year";
import type { Metadata } from "next";
import Link from "next/link";
import { PortalHeader } from "@/components/portal-header";
import { SignInForm } from "@/components/sign-in-form";
import { SkyIllustration } from "@/components/sky-illustration";
import { Icon } from "@/components/icons";
import { ADMIN_URL } from "@/components/site-shell";

export const metadata: Metadata = { title: "Client sign in" };

export default function SignInPage() {
  return (
    <>
      <PortalHeader>
        <Link href="/" className="inline-flex items-center gap-2 text-[15px] font-semibold text-brand-700 hover:text-brand-600">
          <Icon name="arrowLeft" width={16} height={16} /> Back to website
        </Link>
        <a href={ADMIN_URL} className="rounded-lg border border-brand-100 px-4 py-2.5 text-[15px] font-semibold text-brand-700 hover:bg-brand-50">
          Admin sign in
        </a>
      </PortalHeader>

      <main className="flex-1 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-11 px-6 py-12 lg:grid-cols-2">
          <section className="relative flex min-h-160 flex-col overflow-hidden rounded-2xl bg-brand-900 text-white">
            <div className="relative z-10 p-10">
              <p className="text-xs font-semibold tracking-[0.15em] text-brand-100 uppercase">Your client portal</p>
              <h1 className="mt-6 text-5xl leading-tight font-semibold tracking-tight">
                Everything you&apos;re covered for, in one place.
              </h1>
              <p className="mt-5 max-w-md text-lg leading-7 text-brand-100">
                Check your policy details, keep track of payments and find your important documents.
              </p>
            </div>
            <div className="relative mt-auto h-80">
              <div className="absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-brand-900 to-transparent" aria-hidden="true" />
              <SkyIllustration fade={false} className="absolute inset-0 h-full w-full" />
            </div>
          </section>

          <section className="rounded-2xl border border-brand-100 bg-white p-10 lg:px-14">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">
              <Icon name="lock" width={14} height={14} /> Client access
            </span>
            <h2 className="mt-5 text-4xl font-semibold tracking-tight text-ink">Client sign in</h2>
            <p className="mt-4 text-slate-600">Use the email address you registered with.</p>
            <SignInForm />
            <div className="mt-6 border-t border-slate-200 pt-6">
              <p className="text-sm font-semibold text-ink">New to online account access?</p>
              <Link href="/contact" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-600">
                Set up online access <Icon name="arrowRight" width={16} height={16} />
              </Link>
            </div>
          </section>
        </div>
      </main>

      <footer className="bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4 px-6 py-8 text-sm">
          <p className="text-slate-500">© <CurrentYear /> DKM Financials</p>
          <nav aria-label="Footer" className="flex gap-3 font-semibold text-brand-700">
            <Link href="/privacy">Privacy notice</Link><span aria-hidden="true">·</span>
            <Link href="/about">Accessibility</Link><span aria-hidden="true">·</span>
            <Link href="/contact">Contact support</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
