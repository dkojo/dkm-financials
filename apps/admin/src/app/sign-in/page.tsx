import { CurrentYear } from "@/components/current-year";
import type { Metadata } from "next";
import { Icon } from "@dkm/ui";
import { AdminHeader, WEB_URL } from "@/components/admin-header";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Admin sign in" };

export default function AdminSignIn() {
  return (
    <>
      <AdminHeader>
        <a href={WEB_URL} className="inline-flex items-center gap-2 text-[15px] font-semibold text-brand-700 hover:text-brand-600">
          <Icon name="arrowLeft" width={16} height={16} /> Back to website
        </a>
        <a href={`${WEB_URL}/sign-in`} className="rounded-lg border border-brand-100 px-4 py-2.5 text-[15px] font-semibold text-brand-700 hover:bg-brand-50">
          Client sign in
        </a>
      </AdminHeader>

      <main className="flex-1 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-11 px-6 py-12 lg:grid-cols-2">
          <section className="flex min-h-160 flex-col rounded-2xl bg-slate-900 p-10 text-white">
            <p className="text-xs font-semibold tracking-[0.15em] text-brand-200 uppercase">Restricted access</p>
            <h1 className="mt-6 text-5xl font-semibold tracking-tight">Admin workspace</h1>
            <p className="mt-5 max-w-lg text-lg leading-7 text-slate-200">
              For authorized staff to review client records and work through service requests.
            </p>
            <div className="mt-7 rounded-xl bg-white/8 p-6">
              <p className="flex items-center gap-3 text-lg font-semibold">
                <Icon name="shield" width={22} height={22} /> Before you sign in
              </p>
              <ul className="mt-4 list-disc space-y-3 pl-5 text-slate-200 marker:text-brand-300">
                <li>Use your company email address.</li>
                <li>Every sign-in is recorded in the audit log.</li>
                <li>Contact the IT help desk if you can&apos;t get in.</li>
              </ul>
            </div>
            <a href={`${WEB_URL}/sign-in`} className="mt-5 inline-flex w-fit items-center gap-2.5 rounded-lg bg-white/8 px-4 py-3 text-sm font-semibold hover:bg-white/12">
              <Icon name="user" width={18} height={18} /> Looking after your own policy? Use client sign in.
            </a>
          </section>

          <section className="rounded-2xl border border-brand-100 bg-white p-10 lg:px-14">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">
              <Icon name="lock" width={14} height={14} /> Staff access
            </span>
            <h2 className="mt-5 text-4xl font-semibold tracking-tight text-ink">Admin sign in</h2>
            <p className="mt-4 text-slate-600">Enter your company credentials to continue.</p>
            <SignInForm />
            <div className="mt-6 border-t border-slate-200 pt-6">
              <p className="text-sm font-semibold text-ink">Need help signing in?</p>
              <a href="mailto:it-help@example.com" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-600">
                Contact the IT help desk <Icon name="arrowRight" width={16} height={16} />
              </a>
            </div>
          </section>
        </div>
      </main>

      <footer className="bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4 px-6 py-8 text-sm">
          <p className="text-slate-500">© <CurrentYear /> DKM Financials</p>
          <nav aria-label="Footer" className="flex gap-3 font-semibold text-brand-700">
            <a href={`${WEB_URL}/privacy`}>Privacy notice</a><span aria-hidden="true">·</span>
            <a href={`${WEB_URL}/about`}>Accessibility</a><span aria-hidden="true">·</span>
            <a href={`${WEB_URL}/contact`}>Contact support</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
