import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { Shell } from "@/components/dom/Shell";
import { ContactSection } from "@/components/sections/Closing";
import { AboutSection, CapabilitiesSection, HeroSection } from "@/components/sections/Opening";
import { EducationSection, ExperienceSection, MetricsSection, ResearchSection, ToolkitSection } from "@/components/sections/Record";
import { HumanizerSection, LulcSection, NasSection, OmnivraSection, WorkIntro } from "@/components/sections/Works";
import { homeGraph } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/", types: { "text/plain": "/llms.txt" } } };

export default function Page() {
  return (
    <Shell>
      <JsonLd data={homeGraph} />
      <HeroSection />
      <AboutSection />
      <CapabilitiesSection />
      <WorkIntro />
      <OmnivraSection />
      <HumanizerSection />
      <LulcSection />
      <NasSection />
      <ExperienceSection />
      <MetricsSection />
      <ToolkitSection />
      <ResearchSection />
      <EducationSection />
      <ContactSection />
    </Shell>
  );
}
