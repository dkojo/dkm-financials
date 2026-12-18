import type { Metadata } from "next";
import { SectionPage } from "@/components/section-page";
import { sections } from "@/content/sections";

const section = sections.about;

export const metadata: Metadata = { title: section.label, description: section.intro };

export default function Page() {
  return <SectionPage section={section} />;
}
