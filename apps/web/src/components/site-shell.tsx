import { CurrentYear } from "@/components/current-year";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@dkm/ui";

export const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL ?? "http://localhost:3001";

const utilityLinks = [
  { href: "/contact", label: "Contact" },
  { href: "/about", label: "About" },
  { href: "/careers", label: "Careers" },
  { href: "/family-of-companies", label: "Family of Companies" },
];

const mainLinks = [
  { href: "/", label: "Life Insurance" },
  { href: "/retirement", label: "Retirement" },
  { href: "/investments", label: "Investments" },
  { href: "/personal-finance", label: "Personal Finance" },
];

export function SiteShell({ active, children }: { active: string; children: ReactNode }) {
  return (
    <>
      <div className="bg-brand-900 text-sm text-white">
        <div className="mx-auto flex h-11 max-w-7xl items-center justify-between px-6">
          <span className="flex gap-1" aria-hidden="true">
            <span className="h-1 w-4 rounded-full bg-brand-300" />
            <span className="h-1 w-1.5 rounded-full bg-white" />
          </span>
          <nav aria-label="Company" className="flex items-center gap-6">
            {utilityLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active === l.href ? "page" : undefined}
                className={active === l.href ? "font-semibold text-brand-200" : "hover:text-brand-200"}
              >
                {l.label}
              </Link>
            ))}
            <a href={ADMIN_URL} className="ml-4 hover:text-brand-200">Admin sign in</a>
          </nav>
        </div>
      </div>

      <header className="border-b border-brand-100 bg-white">
        <div className="mx-auto flex h-24 max-w-7xl items-center justify-between px-6">
          <Link href="/" aria-label="DKM Financials home"><Logo /></Link>
          <nav aria-label="Main" className="flex items-center gap-7">
            {mainLinks.map((l) => {
              const isActive = active === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative py-2 text-[15px] text-brand-900 hover:text-brand-600 ${
                    isActive ? "font-semibold after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-8 after:bg-brand-500" : ""
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
            <Link
              href="/sign-in"
              className="rounded-full bg-brand-800 px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-brand-900"
            >
              Client sign in
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-brand-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-6 px-6 py-9">
          <div>
            <p className="text-lg font-semibold">DKM Financials</p>
            <p className="mt-3 text-sm text-brand-100">© <CurrentYear /> DKM Financials · Demo project</p>
          </div>
          <nav aria-label="Footer" className="flex gap-6 text-sm">
            <Link href="/contact" className="hover:text-brand-200">Contact</Link>
            <Link href="/privacy" className="hover:text-brand-200">Privacy</Link>
            <Link href="/sign-in" className="hover:text-brand-200">Client sign in</Link>
            <a href={ADMIN_URL} className="hover:text-brand-200">Admin sign in</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
