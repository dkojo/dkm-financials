import Link from "next/link";
import { SiteShell } from "./site-shell";
import { Icon } from "./icons";
import { OptionCards } from "./option-cards";
import type { Section } from "@/content/sections";

export function SectionPage({ section }: { section: Section }) {
  return (
    <SiteShell active={section.href}>
      <section className="bg-brand-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-12 px-6 py-14">
          <div className="max-w-3xl">
            <nav aria-label="Breadcrumb" className="text-xs font-semibold tracking-[0.15em] text-brand-700 uppercase">
              <Link href="/" className="hover:text-brand-500">Home</Link>
              <span className="mx-2" aria-hidden="true">/</span>
              <span aria-current="page">{section.label}</span>
            </nav>
            <h1 className="mt-4 text-5xl leading-tight font-semibold tracking-tight text-brand-900 text-balance">
              {section.title}
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-7 text-slate-600">{section.intro}</p>
            <a
              href="#options"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              {section.cta} <Icon name="arrowDown" width={16} height={16} />
            </a>
          </div>
          <div className="hidden h-58 w-87 shrink-0 flex-col justify-between rounded-2xl bg-brand-100 p-6 lg:flex" aria-hidden="true">
            <div className="flex items-center justify-between text-brand-800">
              <span className="text-xs font-semibold tracking-[0.15em] uppercase">{section.label}</span>
              <Icon name={section.icon} width={22} height={22} />
            </div>
            <span className="text-8xl font-medium tracking-tighter text-brand-600">{section.number}</span>
          </div>
        </div>
      </section>

      <section id="options" className="mx-auto max-w-7xl scroll-mt-6 px-6 py-12">
        <h2 className="text-3xl font-semibold tracking-tight text-brand-900">{section.optionsTitle}</h2>
        <p className="mt-2 text-slate-600">{section.optionsIntro}</p>
        <OptionCards options={section.options} />
      </section>
    </SiteShell>
  );
}
