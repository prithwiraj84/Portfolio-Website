import { disciplines, site } from "@/lib/content";
import { Arrow, Beat, Fx, Lines } from "../dom/Beat";
import { GoLink } from "../dom/GoLink";
import { LevelGauge } from "../dom/LevelGauge";

export function HeroSection() {
  return (
    <section id="hero" className="scene h-[340svh]" data-tone="dark" aria-labelledby="hero-title">
      <div className="pin [--scrim:linear-gradient(0deg,rgb(8_9_10/.86)_0%,rgb(8_9_10/.5)_26%,transparent_52%)]">
        <Beat to={0.17} className="absolute inset-x-[var(--pad)] bottom-[clamp(1.5rem,3.6vh,2.75rem)]">
          <div className="grid items-end gap-x-8 gap-y-5 pb-[clamp(1.1rem,3.2vh,2.6rem)] tall:hidden wide:grid-cols-12">
            <Fx i={6} className="wide:col-span-4 short:hidden">
              <p className="font-display text-[clamp(1.05rem,1.35vw,1.5rem)] font-medium leading-tight tracking-[-0.03em]">{site.name}<br />{site.role}</p>
              <p className="t-serif mt-2 text-[clamp(1.25rem,1.75vw,2rem)] text-fg-2">Designing systems beyond the ordinary.</p>
            </Fx>
            <Fx i={8} className="wide:col-span-6 wide:col-start-8 xwide:col-span-4 xwide:col-start-9">
              <p className="t-body">I engineer intelligent digital products, autonomous AI systems, and scalable full-stack applications that transform complex ideas into <span className="whitespace-nowrap">real-world</span> solutions.</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-2">
                <GoLink to="work" at={0.4} className="cta" cursor="Explore">Explore my work<Arrow /></GoLink>
                <GoLink to="contact" at={1} className="link">Let&apos;s connect</GoLink>
              </div>
            </Fx>
          </div>
          <h1 id="hero-title" className="t-display text-[clamp(2.75rem,min(7.75vw,13.8vh),10rem)] tall:text-[clamp(2.5rem,12.6vw,5.4rem)] short:text-[6.4vw]">
            <span className="tall:hidden"><Lines lines={["Building intelligence.", "Engineering the future."]} /></span>
            <span className="wide:hidden"><Lines lines={["Building", "intelligence.", "Engineering", "the future."]} /></span>
          </h1>
          <div className="mt-5 wide:hidden">
            <Fx i={6}><p className="t-body text-[0.98rem]"><span className="text-[var(--fg)]">{site.name}, {site.role}.</span> I engineer intelligent digital products, autonomous AI systems, and scalable full-stack applications that transform complex ideas into <span className="whitespace-nowrap">real-world</span> solutions.</p></Fx>
            <Fx i={8} className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
              <GoLink to="work" at={0.4} className="cta">Explore my work<Arrow /></GoLink>
              <GoLink to="contact" at={1} className="link">Let&apos;s connect</GoLink>
            </Fx>
          </div>
        </Beat>
        <Beat to={0.05} className="absolute bottom-0 right-[var(--pad)] h-20 w-px overflow-hidden tall:hidden"><Fx i={16} className="h-full"><span className="scroll-cue" /></Fx></Beat>
      </div>
    </section>
  );
}

export function AboutSection() {
  return (
    <section id="about" className="scene h-[400svh]" data-tone="dark" aria-labelledby="about-title">
      <div className="pin flex flex-col justify-between tall:justify-end [--scrim:linear-gradient(90deg,rgb(8_9_10/.72)_0%,rgb(8_9_10/.35)_38%,transparent_60%)] tall:[--scrim:linear-gradient(0deg,rgb(8_9_10/.94)_30%,transparent_66%)]">
        <h2 id="about-title" className="t-title pt-[4vh] tall:pt-0 short:pt-0 short:text-[2.3rem]">
          <Beat from={-0.12} to={0.92}><span className="hinge block"><Lines lines={["Beyond", "writing code."]} /></span></Beat>
          <Beat from={0.3} to={0.92}><span className="hinge block"><Lines lines={["I engineer", "systems."]} /></span></Beat>
        </h2>
        <div className="max-w-[46ch] wide:pb-[3vh] tall:mt-6">
          <Beat from={0.4} to={0.93}><Fx><p className="text-[clamp(1.1rem,1.5vw,1.65rem)] leading-[1.38] tracking-[-0.012em]">I&apos;m Prithwiraj Das, an AI Full Stack Engineer focused on building intelligent applications, scalable backend systems, autonomous AI workflows, and meaningful digital experiences.</p></Fx></Beat>
          <Beat from={0.56} to={0.94}><Fx><p className="t-serif mt-5 text-[clamp(1.3rem,1.9vw,2.15rem)] text-fg-2">My work combines software engineering, artificial intelligence, system architecture, and experimentation.</p></Fx></Beat>
        </div>
      </div>
    </section>
  );
}

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="scene h-[820svh]" data-tone="dark" aria-labelledby="cap-title">
      <div className="pin [--scrim:none] tall:[--scrim:linear-gradient(0deg,rgb(8_9_10/.94)_24%,transparent_60%)]">
        <Beat from={-0.05} to={0.075} className="absolute inset-x-[var(--pad)] bottom-[clamp(1.75rem,6vh,5rem)] text-center">
          <h2 id="cap-title" className="t-display"><span className="hinge block"><Lines lines={["The systems", "I engineer."]} /></span></h2>
        </Beat>
        {disciplines.map((d, k) => {
          const c = 0.11 + (k + 0.5) * 0.148;
          const left = k % 2 === 0;
          return (
            <Beat key={d.title} as="article" from={c - 0.066} to={k === 5 ? 1.03 : c + 0.062}
              className={`absolute inset-y-0 flex w-[min(44rem,40vw)] flex-col justify-center tall:inset-x-[var(--pad)] tall:bottom-[clamp(1.5rem,4vh,3rem)] tall:top-auto tall:w-auto ${left ? "left-[var(--pad)]" : "right-[calc(var(--pad)+4rem)] tall:right-[var(--pad)]"}`}>
              <h3 className="t-title text-[clamp(2.3rem,min(4.7vw,8.6vh),5.9rem)] short:text-[2rem]">
                <Fx className="t-serif mb-3 block text-[0.42em] normal-case text-signal" as="span">{`0${k + 1}`}</Fx>
                <Lines lines={d.title === "Cloud & Infrastructure" ? ["Cloud &", "Infrastructure"] : d.title.split(" ").length > 2 ? ["Full Stack", "Engineering"] : d.title.split(" ")} start={1} />
              </h3>
              <ul className="mt-[clamp(1.1rem,3.6vh,2.4rem)] short:mt-2 max-w-[25rem] tall:flex tall:max-w-none tall:flex-wrap tall:gap-x-4">
                {d.items.map((it, i) => (
                  <Fx key={it} as="li" i={i + 3} className="border-t border-[var(--line)] py-[0.55rem] short:py-[0.15rem] short:text-[0.9rem] text-[clamp(1rem,1.2vw,1.25rem)] tracking-[-0.015em] last:border-b tall:border-0 tall:py-0.5 tall:last:border-b-0">{it}</Fx>
                ))}
              </ul>
            </Beat>
          );
        })}
        <LevelGauge />
      </div>
    </section>
  );
}
