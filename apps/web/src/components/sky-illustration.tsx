export function SkyIllustration({ className = "", fade = true }: { className?: string; fade?: boolean }) {
  return (
    <svg viewBox="0 0 640 460" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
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
      {fade && <rect width="640" height="460" fill="url(#fade)" />}
    </svg>
  );
}
