import { Shell } from "@/components/dom/Shell";
import { ContactSection } from "@/components/sections/Closing";
import { AboutSection, CapabilitiesSection, HeroSection } from "@/components/sections/Opening";
import { EducationSection, ExperienceSection, MetricsSection, ResearchSection, ToolkitSection } from "@/components/sections/Record";
import { HumanizerSection, LulcSection, NasSection, OmnivraSection, WorkIntro } from "@/components/sections/Works";

export default function Page() {
  return (
    <Shell>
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
