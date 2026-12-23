import { education, experience, metrics, research } from "@/lib/content";
import { Beat, Fx, Lines } from "../dom/Beat";
import { EpochControl } from "../dom/EpochControl";
import { Toolkit } from "../dom/Toolkit";

export function ExperienceSection() {
  return (
    <section id="experience" className="scene h-[520svh]" data-tone="ivory" aria-labelledby="exp-title">
      <div className="pin [--scrim:linear-gradient(0deg,rgb(233_229_221/.94)_4%,rgb(233_229_221/.7)_24%,transparent_40%)]">
        <Beat from={-0.1} to={0.135} className="absolute inset-x-[var(--pad)] bottom-[clamp(1.5rem,3.6vh,2.75rem)]">
          <h2 id="exp-title" className="t-display"><Lines lines={["Engineering in", "the real world."]} /></h2>
        </Beat>
        <Beat from={0.165} to={1.05} className="absolute inset-x-[var(--pad)] bottom-[clamp(1.5rem,3.6vh,2.75rem)] grid items-end gap-x-10 gap-y-6 wide:grid-cols-12">
          <div className="wide:col-span-5 xwide:col-span-4">
            <h3 className="t-mid"><Lines lines={["Toshi Consulting", "Services"]} /></h3>
            <Fx i={2}><p className="mt-3 text-[clamp(1.02rem,1.2vw,1.25rem)] tracking-[-0.015em]">{experience.role}</p><p className="t-serif text-[clamp(1.15rem,1.45vw,1.6rem)] text-fg-2">{experience.period}</p></Fx>
          </div>
          <ol className="relative wide:col-span-7 xwide:col-span-7 xwide:col-start-6 wide:min-h-[15vw] tall:min-h-[9.5rem]" aria-label="Work">
            {experience.work.map((w, i) => (
              <Beat key={w.text} as="li" from={i === 0 ? 0.165 : 0.19 + i * 0.14} to={i === 5 ? 1.05 : 0.19 + (i + 1) * 0.14 - 0.012} className="absolute inset-x-0 bottom-0">
                <p className="t-title text-[clamp(1.75rem,3.7vw,4.7rem)] normal-case leading-[0.98]"><Lines lines={[w.text]} /></p>
              </Beat>
            ))}
          </ol>
        </Beat>
      </div>
    </section>
  );
}

export function MetricsSection() {
  return (
    <section id="metrics" className="scene h-[640svh]" data-tone="ivory" aria-labelledby="met-title">
      <div className="pin">
        <Beat from={-0.08} to={1.04} className="flex h-full flex-col justify-between tall:justify-start tall:gap-3">
          <h2 id="met-title" className="t-mid pt-[3vh] uppercase short:pt-0 short:text-[1.3rem]"><Lines lines={["Engineering,", "measured."]} /></h2>
          <Fx i={6} as="p" className="max-w-[34ch] text-[0.98rem] leading-snug text-fg-2 tall:text-[0.9rem]">Figures as reported on my résumé, from professional experience. They are totals, not live counters.</Fx>
        </Beat>
        <dl>
          {metrics.map((m, i) => (
            <Beat key={m.label} from={i === 0 ? -0.05 : i * 0.2 + 0.012} to={i === 4 ? 1.04 : (i + 1) * 0.2 - 0.014} className="absolute left-[var(--pad)] top-1/2 flex w-[min(52rem,54vw)] -translate-y-1/2 flex-col-reverse tall:bottom-[clamp(1.5rem,4vh,3rem)] tall:right-[var(--pad)] tall:top-auto tall:w-auto tall:translate-y-0">
              <dt className="mt-[1.2vw]">
                <span className="t-mid block"><Lines lines={[m.label]} start={2} /></span>
                <Fx i={4} as="span" className="t-serif mt-3 block text-[clamp(1.3rem,1.9vw,2.1rem)] text-fg-2">{m.scale}</Fx>
              </dt>
              <dd className="t-display text-[clamp(6rem,min(16vw,30vh),21rem)] short:text-[26vh] leading-[0.78] tracking-[-0.075em] tabular-nums"><Lines lines={[<span key="v">{m.value}<span className="align-top text-[0.42em] leading-[1.1] tracking-[-0.05em]">{m.suffix}</span></span>]} /></dd>
            </Beat>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function ToolkitSection() {
  return (
    <section id="toolkit" className="scene h-[260svh]" data-tone="dark" aria-labelledby="tool-title">
      <div className="pin flex flex-col justify-between [--scrim:linear-gradient(0deg,rgb(8_9_10/.94)_30%,rgb(8_9_10/.4)_48%,transparent_60%)]">
        <Beat from={-0.2} to={1.02} className="flex h-full flex-col justify-between"><Toolkit /></Beat>
      </div>
    </section>
  );
}

export function ResearchSection() {
  return (
    <section id="research" className="scene h-[380svh]" data-tone="dark" aria-labelledby="res-title">
      <div className="pin [--scrim:linear-gradient(0deg,rgb(8_9_10/.94)_6%,rgb(8_9_10/.62)_24%,transparent_44%),linear-gradient(80deg,rgb(8_9_10/.86)_10%,rgb(8_9_10/.4)_36%,transparent_56%)] tall:[--scrim:linear-gradient(0deg,rgb(8_9_10/.95)_48%,transparent_76%)]">
        <Beat from={-0.12} to={1.02} className="flex h-full flex-col justify-between tall:justify-end">
          <div className="max-w-[44rem] pt-[3vh] tall:pt-0">
            <h2 id="res-title" className="t-title whitespace-nowrap text-[clamp(2.3rem,min(5vw,8.8vh),6.3rem)] short:text-[2rem]"><span className="hinge block"><Lines lines={["Always exploring", "what's next."]} /></span></h2>
            <Fx i={3}><h3 className="t-serif mt-5 max-w-[24ch] text-[clamp(1.4rem,2.2vw,2.5rem)] short:mt-2">{research.title}</h3></Fx>
            <ul className="mt-5 tall:hidden short:hidden">{research.focus.map((f, i) => <Fx key={f} as="li" i={4 + i} className="py-[0.16rem] text-[clamp(1rem,1.15vw,1.22rem)] tracking-[-0.012em] text-fg-2">{f}</Fx>)}</ul>
            <Fx i={4} as="p" className="mt-3 text-[0.98rem] leading-snug text-fg-2 wide:hidden">{research.focus.join(", ")}.</Fx>
          </div>
          <Fx i={9} className="tall:mt-5"><EpochControl /></Fx>
        </Beat>
      </div>
    </section>
  );
}

export function EducationSection() {
  const e = education;
  return (
    <section id="education" className="scene min-h-[230svh]" data-tone="dark" aria-labelledby="edu-title">
      <div className="pin flex flex-col justify-between tall:justify-end [--scrim:linear-gradient(90deg,rgb(8_9_10/.7)_10%,transparent_60%)] tall:[--scrim:linear-gradient(0deg,rgb(8_9_10/.95)_58%,transparent_84%)]">
        <Beat from={-0.15} to={1.02} className="flex h-full flex-col justify-between gap-6 tall:justify-end">
          <h2 id="edu-title" className="sr-only">Education and certifications</h2>
          <div className="pt-[4vh] tall:pt-0 short:pt-0">
            <h3 className="t-title max-w-[13ch] text-[clamp(2.1rem,min(4.9vw,8.6vh),6.2rem)] short:text-[2rem] normal-case leading-[0.95]"><Lines lines={["University of", "Engineering and", "Management, Jaipur"]} /></h3>
            <Fx i={4} className="mt-[clamp(0.9rem,3vh,2rem)] flex flex-wrap gap-x-10 gap-y-1 text-[clamp(1.05rem,1.45vw,1.6rem)] tracking-[-0.02em]">
              <p>{e.degree}</p><p className="text-fg-2">{e.period}</p><p>Minor: {e.minor}</p>
            </Fx>
          </div>
          <ul aria-label="Certifications">
            {e.certifications.map((c, i) => (
              <Fx key={c.name} as="li" i={6 + i} className="grid items-baseline gap-x-8 border-t border-[var(--line)] py-[clamp(0.6rem,1.9vh,1.15rem)] short:py-1.5 wide:grid-cols-12">
                <span className="font-display text-[clamp(1.2rem,2.15vw,2.5rem)] font-medium leading-[1.05] tracking-[-0.04em] wide:col-span-7">{c.name}</span>
                <span className="text-[1.02rem] text-fg-2 wide:col-span-3">{c.issuer}{c.award && <span className="wide:hidden">, {c.award}</span>}</span>
                <span className="t-serif text-[1.3rem] wide:col-span-2 wide:text-right tall:hidden">{c.award}</span>
              </Fx>
            ))}
          </ul>
        </Beat>
      </div>
    </section>
  );
}
