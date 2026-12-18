import { SiteShell } from "@/components/site-shell";
import { OptionCards, type Option } from "@/components/option-cards";
import { Icon } from "@/components/icons";

const options: Option[] = [
  { icon: "shield", title: "Term life insurance", body: "Coverage for a set number of years, such as while you pay off a mortgage or raise children.", cta: "Explore term life", href: "/contact" },
  { icon: "bank", title: "Whole life insurance", body: "Lifelong coverage that can build cash value you can draw on later.", cta: "Explore whole life", href: "/contact" },
  { icon: "book", title: "Compare coverage", body: "See how term and permanent coverage differ before you choose a policy.", cta: "Compare options", href: "/contact" },
];

function SkyIllustration() {
  return (
    <svg viewBox="0 0 640 460" className="absolute inset-y-0 right-0 hidden h-full w-auto lg:block" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-brand-100)" />
          <stop offset="1" stopColor="var(--color-brand-300)" />
        </linearGradient>
        <linearGradient id="fade" x1="0" x2="1">
          <stop offset="0" stopColor="var(--color-brand-50)" />
          <stop offset="0.35" stopColor="var(--color-brand-50)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="640" height="460" fill="url(#sky)" />
      <circle cx="470" cy="150" r="70" fill="white" opacity="0.7" />
      <path d="M0 380 C140 330 240 360 360 320 S560 250 640 270 V460 H0 Z" fill="var(--color-brand-400)" opacity="0.45" />
      <path d="M0 420 C160 380 300 410 420 370 S580 330 640 340 V460 H0 Z" fill="var(--color-brand-600)" opacity="0.55" />
      <polyline points="200,330 300,280 380,300 470,220 560,170" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="560" cy="170" r="10" fill="white" />
      <rect width="640" height="460" fill="url(#fade)" />
    </svg>
  );
}

export default function Home() {
  return (
    <SiteShell active="/">
      <section className="relative overflow-hidden bg-brand-50">
        <SkyIllustration />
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
