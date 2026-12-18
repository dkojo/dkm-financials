import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PortalHeader } from "@/components/portal-header";
import { Icon, type IconName } from "@/components/icons";
import { getOverview, type Overview } from "@/lib/account";
import { Unauthorized } from "@/lib/api";
import { signOut } from "@/lib/auth-actions";
import { longDate, shortDate, usd } from "@/lib/format";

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

async function loadOverview(): Promise<Overview> {
  try {
    return await getOverview();
  } catch (err) {
    if (err instanceof Unauthorized) redirect("/sign-in");
    throw err;
  }
}

async function AccountName() {
  const o = await loadOverview();
  return <span className="text-[15px] font-semibold text-ink">{o.firstName} {o.lastName}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const tone = status === "active" ? "bg-emerald-50 text-emerald-700" : status === "lapsed" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${tone}`}>{status}</span>;
}

function OverviewSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading your account">
      <div className="h-4 w-32 rounded bg-slate-200" />
      <div className="mt-3 h-9 w-72 rounded bg-slate-200" />
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-36 rounded-2xl bg-white" />)}
      </div>
      <div className="mt-5 h-48 rounded-2xl bg-white" />
    </div>
  );
}

async function OverviewBody() {
  const o = await loadOverview();
  return (
    <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.15em] text-brand-700 uppercase">Account overview</p>
              <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">Welcome, {o.firstName}</h1>
              <p className="mt-2 text-slate-600">Your coverage, upcoming payments and recent activity.</p>
            </div>
            <Link href="/portal/policies" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-[15px] font-semibold text-white hover:bg-brand-700">
              View policies <Icon name="arrowRight" width={16} height={16} />
            </Link>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <Stat icon="shield" label="Active policies" value={String(o.activePolicies)} note={o.policies.filter((p) => p.status === "active").map((p) => p.product.split(" · ")[0]).join(" and ") || "No active policies"} />
            <Stat icon="card" label="Next payment" value={o.nextPayment ? usd(o.nextPayment.amount, true) : "None due"} note={o.nextPayment ? `Due ${longDate(o.nextPayment.due)}` : "You're all paid up"} />
            <Stat icon="file" label="New documents" value={String(o.newDocuments.count)} note={o.newDocuments.latestTitle ?? "Nothing new"} />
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
                  {o.policies.map((p) => (
                    <tr key={p.number}>
                      <th scope="row" className="px-5 py-3.5 font-semibold text-ink">{p.product}</th>
                      <td className="px-5 py-3.5 tabular-nums">{p.number}</td>
                      <td className="px-5 py-3.5 tabular-nums">{usd(p.coverage)}</td>
                      <td className="px-5 py-3.5">{p.nextDue ? shortDate(p.nextDue) : "—"}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={p.status} />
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
              {o.latestDocument ? (
                <>
                  <p className="mt-3 font-semibold text-ink">{o.latestDocument.title}</p>
                  <p className="mt-2 text-sm text-slate-600">
                    {o.latestDocument.product && `${o.latestDocument.product.split(" · ")[0]} · ${o.latestDocument.policyNumber} · `}
                    Posted {shortDate(o.latestDocument.postedOn)}
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-600">No documents yet.</p>
              )}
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
    </>
  );
}

export default function PortalHome() {
  return (
    <>
      <PortalHeader>
        <Suspense fallback={<span className="h-5 w-28 animate-pulse rounded bg-slate-100" />}>
          <AccountName />
        </Suspense>
        <form action={signOut}>
          <button className="rounded-lg border border-brand-100 px-4 py-2.5 text-[15px] font-semibold text-brand-700 hover:bg-brand-50">
            Sign out
          </button>
        </form>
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
          <Suspense fallback={<OverviewSkeleton />}>
            <OverviewBody />
          </Suspense>
        </main>
      </div>
    </>
  );
}
