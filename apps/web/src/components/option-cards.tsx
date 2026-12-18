import Link from "next/link";
import { Icon, type IconName } from "./icons";

export type Option = { icon: IconName; title: string; body: string; cta: string; href: string };

export function OptionCards({ options }: { options: Option[] }) {
  return (
    <div className="mt-6 grid gap-6 md:grid-cols-3">
      {options.map((o) => (
        <article key={o.title} className="rounded-2xl border border-brand-100 bg-white p-6 shadow-sm shadow-brand-900/5">
          <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-700">
            <Icon name={o.icon} />
          </span>
          <h3 className="mt-5 text-xl font-semibold text-brand-900">{o.title}</h3>
          <p className="mt-3 text-sm leading-6 text-slate-600">{o.body}</p>
          <Link href={o.href} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-600">
            {o.cta} <Icon name="arrowRight" width={16} height={16} />
          </Link>
        </article>
      ))}
    </div>
  );
}
