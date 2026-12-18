import type { Metadata } from "next";
import Link from "next/link";
import { PortalHeader } from "@/components/portal-header";
import { Icon, type IconName } from "@/components/icons";
import { sampleAccount as acct, usd } from "@/content/sample-account";

export const metadata: Metadata = { title: "Account overview" };

const nav: { icon: IconName; label: string; href: string }[] = [
  { icon: "home", label: "Overview", href: "/portal" },
  { icon: "shield", label: "My policies", href: "/portal/policies" },
  { icon: "card", label: "Payments", href: "/portal/payments" },
  { icon: "file", label: "Documents", href: "/portal/documents" },
  { icon: "user", label: "Profile", href: "/portal/profile" },
  { icon: "help", label: "Support", href: "/contact" },
];

function Stat({ icon, label, value, note }: { icon: IconName; label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-brand-100 bg-white p-5">
      <div className="flex items-start justify-between">
        <p className="text-[15px] font-medium text-slate-700">{label}</p>
        <span className="grid size-7 place-items-center rounded-md bg-brand-50 text-brand-700"><Icon name={icon} width={16} height={16} /></span>
      </div>
      <p className="mt-3 text-3xl font-semibold text-ink">{value}</p>
      <p className="mt-2 text-sm text-slate-600">{note}</p>
    </div>
  );
}

export default function PortalHome() {
  return (
    <>
      <PortalHeader>
        <span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">Sample account</span>
        <span className="text-[15px] font-semibold text-ink">{acct.fullName}</span>
        <Link href="/sign-in" className="rounded-lg border border-brand-100 px-4 py-2.5 text-[15px] font-semibold text-brand-700 hover:bg-brand-50">
          Sign out
        </Link>
      </PortalHeader>

      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 border-r border-brand-100 bg-white px-4 py-9 md:block">
          <p className="px-2 text-xs font-semibold tracking-[0.15em] text-slate-500 uppercase">My account</p>
          <nav aria-label="Account" className="mt-3 space-y-1">
            {nav.map((n, i) => (
              <Link
                key={n.label}
                href={n.href}
                aria-current={i === 0 ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3.5 py-3 text-[15px] ${
                  i === 0 ? "bg-brand-50 font-semibold text-brand-800" : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Icon name={n.icon} width={18} height={18} /> {n.label}
              </Link>
            ))}
          </nav>
        </aside>

        <main className="flex-1 bg-slate-50 px-6 py-9 lg:px-11">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.15em] text-brand-700 uppercase">Account overview</p>
              <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">Welcome, {acct.firstName}</h1>
              <p className="mt-2 text-slate-600">Your coverage, upcoming payments and recent activity.</p>
            </div>
            <Link href="/portal/policies" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-[15px] font-semibold text-white hover:bg-brand-700">
              View policies <Icon name="arrowRight" width={16} height={16} />
            </Link>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <Stat icon="shield" label="Active policies" value={String(acct.policies.length)} note="Term life and whole life" />
            <Stat icon="card" label="Next payment" value={usd(acct.nextPayment.amount, true)} note={`Due ${acct.nextPayment.due}`} />
            <Stat icon="file" label="New documents" value={String(acct.newDocuments.count)} note={acct.newDocuments.label} />
          </div>

          <section className="mt-5 overflow-hidden rounded-2xl border border-brand-100 bg-white">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-2xl font-semibold text-ink">My policies</h2>
              <Link href="/portal/policies" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                All policies <Icon name="arrowRight" width={16} height={16} />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    {["Policy", "Policy number", "Coverage", "Next due", "Status"].map((h) => (
                      <th key={h} scope="col" className="px-5 py-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {acct.policies.map((p) => (
                    <tr key={p.number}>
                      <th scope="row" className="px-5 py-3.5 font-semibold text-ink">{p.name}</th>
                      <td className="px-5 py-3.5 tabular-nums">{p.number}</td>
                      <td className="px-5 py-3.5 tabular-nums">{usd(p.coverage)}</td>
                      <td className="px-5 py-3.5">{p.nextDue}</td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">{p.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-brand-100 bg-white p-5">
              <h2 className="text-xl font-semibold text-ink">Latest document</h2>
              <p className="mt-3 font-semibold text-ink">{acct.latestDocument.title}</p>
              <p className="mt-2 text-sm text-slate-600">{acct.latestDocument.policy} · Posted {acct.latestDocument.posted}</p>
              <Link href="/portal/documents" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                View statement <Icon name="arrowRight" width={16} height={16} />
              </Link>
            </section>
            <section className="rounded-2xl border border-brand-100 bg-brand-50 p-5">
              <h2 className="text-xl font-semibold text-ink">Need help with a policy?</h2>
              <p className="mt-3 text-sm text-slate-600">Get help with coverage, billing or updating your details.</p>
              <Link href="/contact" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                Contact policy support <Icon name="arrowRight" width={16} height={16} />
              </Link>
            </section>
          </div>
        </main>
      </div>
    </>
  );
}
