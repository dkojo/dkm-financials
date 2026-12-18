import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@dkm/ui";

export function PortalHeader({ children }: { children: ReactNode }) {
  return (
    <header className="border-b border-brand-100 bg-white">
      <div className="flex h-21 items-center justify-between px-6 lg:px-12">
        <div className="flex items-center gap-5">
          <Link href="/" aria-label="DKM Financials home"><Logo /></Link>
          <span className="h-8 w-px bg-brand-100" aria-hidden="true" />
          <span className="text-[15px] font-semibold text-brand-800">Client portal</span>
        </div>
        <div className="flex items-center gap-6">{children}</div>
      </div>
    </header>
  );
}
