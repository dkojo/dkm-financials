import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Icon, type IconName } from "@dkm/ui";
import { AdminHeader } from "@/components/admin-header";
import { getAdminMe, getAdminOverview, statusLabel } from "@/lib/admin";
import { Unauthorized } from "@/lib/api";
import { signOut } from "@/lib/auth-actions";
import { shortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Admin overview" };

const nav: { icon: IconName; label: string; href: string }[] = [
  { icon: "home", label: "Overview", href: "/" },
  { icon: "users", label: "Clients", href: "/clients" },
  { icon: "file", label: "Policies", href: "/policies" },
  { icon: "clock", label: "Service requests", href: "/requests" },
  { icon: "shield", label: "Audit log", href: "/audit" },
  { icon: "sliders", label: "Settings", href: "/settings" },
];

async function guarded<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (err) {
    if (err instanceof Unauthorized) redirect("/sign-in");
    throw err;
  }
}

async function AdminName() {
  const me = await guarded(getAdminMe);
  return <span className="text-[15px] font-semibold text-ink">{me.firstName} {me.lastName}</span>;
}

function Stat({ icon, label, value, note }: { icon: IconName; label: string; value: number; note: string }) {
  return (
    <div className="rounded-2xl border border-brand-100 bg-white p-5">
      <div className="flex items-start justify-between">
        <p className="text-[15px] font-medium text-slate-700">{label}</p>
        <span className="grid size-7 place-items-center rounded-md bg-brand-50 text-brand-700"><Icon name={icon} width={16} height={16} /></span>
      </div>
      <p className="mt-3 text-3xl font-semibold text-ink tabular-nums">{value.toLocaleString("en-US")}</p>
      <p className="mt-2 text-sm text-slate-600">{note}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const tone: Record<string, string> = {
    needs_review: "bg-amber-50 text-amber-800",
    in_progress: "bg-brand-50 text-brand-800",
    waiting_on_client: "bg-slate-100 text-slate-700",
    resolved: "bg-emerald-50 text-emerald-700",
  };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone[status] ?? tone.waiting_on_client}`}>{statusLabel[status] ?? status}</span>;
}

const timeFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

async function OverviewBody() {
  const o = await guarded(getAdminOverview);
  const maxOpen = Math.max(1, ...o.openByStatus.map((s) => s.count));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.15em] text-brand-700 uppercase">Operations overview</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">Admin overview</h1>
          <p className="mt-2 text-slate-600">Review policy activity and prioritize open service requests.</p>
        </div>
        <Link href="/requests" className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-3 text-[15px] font-semibold text-white hover:bg-brand-900">
          View service queue <Icon name="arrowRight" width={16} height={16} />
        </Link>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-3">
        <Stat icon="clock" label="Open requests" value={o.openRequests} note={`${o.needsReview} awaiting review`} />
        <Stat icon="shield" label="Active policies" value={o.activePolicies} note="Across all clients" />
        <Stat icon="users" label="Clients served" value={o.clients} note={`${o.newClientsThisMonth} new this month`} />
      </div>

      <section className="mt-5 overflow-hidden rounded-2xl border border-brand-100 bg-white">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="text-2xl font-semibold text-ink">Service queue</h2>
          <Link href="/requests" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
            All requests <Icon name="arrowRight" width={16} height={16} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                {["Request", "Client", "Type", "Received", "Status"].map((h) => (
                  <th key={h} scope="col" className="px-5 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {o.queue.map((r) => (
                <tr key={r.ref}>
                  <th scope="row" className="px-5 py-3.5 font-semibold text-ink tabular-nums">{r.ref}</th>
                  <td className="px-5 py-3.5">{r.client}</td>
                  <td className="px-5 py-3.5">{r.type}</td>
                  <td className="px-5 py-3.5">{shortDate(r.received)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-brand-100 bg-white p-5">
          <h2 className="text-xl font-semibold text-ink">Open requests by status</h2>
          <dl className="mt-4 space-y-3">
            {o.openByStatus.map((s) => (
              <div key={s.status} className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-4 text-sm">
                <dt className="text-slate-700">{statusLabel[s.status]}</dt>
                <div className="h-1.5 rounded-full bg-brand-50" aria-hidden="true">
                  <div className="h-full rounded-full bg-brand-600" style={{ width: `${(s.count / maxOpen) * 100}%` }} />
                </div>
                <dd className="font-semibold text-ink tabular-nums">{s.count}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="rounded-2xl border border-brand-100 bg-white p-5">
          <h2 className="text-xl font-semibold text-ink">Recent activity</h2>
          {o.latestActivity ? (
            <>
              <p className="mt-3 font-semibold text-ink">{o.latestActivity.summary}</p>
              <p className="mt-2 text-sm text-slate-600">
                {timeFmt.format(new Date(o.latestActivity.at))}
                {o.latestActivity.detail && ` · ${o.latestActivity.detail}`}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-600">No activity yet.</p>
          )}
          <Link href="/audit" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
            View audit log <Icon name="arrowRight" width={16} height={16} />
          </Link>
        </section>
      </div>
    </>
  );
}

function OverviewSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading overview">
      <div className="h-4 w-40 rounded bg-slate-200" />
      <div className="mt-3 h-9 w-72 rounded bg-slate-200" />
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-36 rounded-2xl bg-white" />)}
      </div>
      <div className="mt-5 h-64 rounded-2xl bg-white" />
    </div>
  );
}

export default function AdminHome() {
  return (
    <>
      <AdminHeader>
        <Suspense fallback={<span className="h-5 w-24 animate-pulse rounded bg-slate-100" />}>
          <AdminName />
        </Suspense>
        <form action={signOut}>
          <button className="rounded-lg border border-brand-100 px-4 py-2.5 text-[15px] font-semibold text-brand-700 hover:bg-brand-50">
            Sign out
          </button>
        </form>
      </AdminHeader>

      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 bg-slate-900 px-4 py-9 md:block">
          <p className="px-2 text-xs font-semibold tracking-[0.15em] text-slate-400 uppercase">Administration</p>
          <nav aria-label="Administration" className="mt-3 space-y-1">
            {nav.map((n, i) => (
              <Link
                key={n.label}
                href={n.href}
                aria-current={i === 0 ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3.5 py-3 text-[15px] ${
                  i === 0 ? "bg-brand-800 font-semibold text-white" : "text-slate-200 hover:bg-white/5"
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
