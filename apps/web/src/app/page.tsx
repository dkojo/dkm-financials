import { SiteShell } from "@/components/site-shell";
import { OptionCards, type Option } from "@/components/option-cards";
import { Icon } from "@/components/icons";
import { SkyIllustration } from "@/components/sky-illustration";

const options: Option[] = [
  { icon: "shield", title: "Term life insurance", body: "Coverage for a set number of years, such as while you pay off a mortgage or raise children.", cta: "Explore term life", href: "/contact" },
  { icon: "bank", title: "Whole life insurance", body: "Lifelong coverage that can build cash value you can draw on later.", cta: "Explore whole life", href: "/contact" },
  { icon: "book", title: "Compare coverage", body: "See how term and permanent coverage differ before you choose a policy.", cta: "Compare options", href: "/contact" },
];

export default function Home() {
  return (
    <SiteShell active="/">
      <section className="relative overflow-hidden bg-brand-50">
        <SkyIllustration className="absolute inset-y-0 right-0 hidden h-full w-auto lg:block" />
        <div className="relative mx-auto max-w-7xl px-6 py-18">
          <p className="text-xs font-semibold tracking-[0.15em] text-brand-700 uppercase">Life insurance</p>
          <h1 className="mt-6 max-w-3xl text-5xl leading-tight font-semibold tracking-tight text-brand-900 text-balance">
            Life insurance that fits your life and protects the people you love
          </h1>
          <span className="mt-6 block h-1 w-21 rounded-full bg-brand-500" aria-hidden="true" />
          <p className="mt-6 max-w-md text-lg leading-7 text-slate-700">
            Coverage built around your family, your budget and the plans you&apos;re making for the years ahead.
          </p>
          <a
            href="/contact"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Get a free life quote <Icon name="arrowRight" width={16} height={16} />
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <p className="text-xs font-semibold tracking-[0.15em] text-brand-700 uppercase">Explore your options</p>
        <h2 className="mt-4 text-3xl font-semibold tracking-tight text-brand-900">Plan today for a more secure tomorrow</h2>
        <p className="mt-3 text-slate-600">Find coverage that meets your needs now and grows with you.</p>
        <OptionCards options={options} />
      </section>
    </SiteShell>
  );
}
