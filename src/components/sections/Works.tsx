import { indices, projects, type Project } from "@/lib/content";
import { Arrow, Beat, Fx, Lines } from "../dom/Beat";
import { GoLink } from "../dom/GoLink";

const by = (id: string) => projects.find((p) => p.id === id)!;

function Links({ p, i = 0 }: { p: Project; i?: number }) {
  return (
    <Fx i={i} className="flex flex-wrap items-center gap-x-7 gap-y-1">
      {p.live && <a className="cta" href={p.live} target="_blank" rel="noreferrer" data-cursor="View project">Visit project<Arrow out /><span className="sr-only"> {p.name}, opens in a new tab</span></a>}
      {p.source && <a className={p.live ? "link" : "cta"} href={p.source} target="_blank" rel="noreferrer" data-cursor="View source">Source code{!p.live && <Arrow out />}<span className="sr-only"> for {p.name}, opens in a new tab</span></a>}
    </Fx>
  );
}
const Tech = ({ p, i = 0, className = "" }: { p: Project; i?: number; className?: string }) => (
  <Fx i={i} as="p" className={`t-mono text-fg-2 ${className}`}><span className="sr-only">Technology: </span>{p.tech.join(", ")}</Fx>
);
const Highlights = ({ p, i = 0, className = "" }: { p: Project; i?: number; className?: string }) => (
  <ul className={className}>{p.highlights.map((h, k) => <Fx key={h} as="li" i={i + k} className="border-t border-[var(--line)] py-[0.5rem] text-[clamp(0.95rem,1.05vw,1.12rem)] leading-snug tracking-[-0.01em]">{h}</Fx>)}</ul>
);
const Category = ({ p, className = "" }: { p: Project; className?: string }) => (
  <Fx as="p" className={`t-serif text-[clamp(1.3rem,1.95vw,2.2rem)] ${className}`}><span className="text-signal">{p.number}</span>&ensp;{p.category}</Fx>
);
const PHONE = "tall:[--scrim:linear-gradient(0deg,rgb(8_9_10/.95)_38%,rgb(8_9_10/.6)_54%,transparent_70%)]";

export function WorkIntro() {
  return (
    <section id="work" className="scene h-[190svh]" data-tone="dark" aria-labelledby="work-title">
      <div className="pin flex flex-col justify-between">
        <Beat from={-0.35} to={0.78} className="pt-[7vh]">
          <h2 id="work-title" className="t-display text-[clamp(2.6rem,min(8.4vw,15vh),10.6rem)] tall:text-[12vw]"><span className="hinge block"><Lines lines={["Selected works.", <span key="b" className="wide:pl-[11vw]">Engineered</span>, <span key="c" className="wide:pl-[11vw]">with intent.</span>]} /></span></h2>
        </Beat>
        <Beat from={0.02} to={0.86}>
          <ul className="grid wide:grid-cols-4 wide:gap-x-6">
            {projects.map((p, i) => (
              <Fx key={p.id} as="li" i={i}>
                <GoLink to={`work-${p.id}`} at={0.34} cursor="View project" className="group block border-t border-[var(--line)] py-4">
                  <span className="block font-display text-[clamp(1.05rem,1.5vw,1.6rem)] font-medium leading-[1.05] tracking-[-0.035em] transition-transform duration-500 ease-out group-hover:translate-x-2">{p.name}</span>
                  <span className="t-serif mt-1 block text-[1.1rem] text-fg-2">{p.category}</span>
                </GoLink>
              </Fx>
            ))}
          </ul>
        </Beat>
      </div>
    </section>
  );
}

/** 01: the title is the ground line; the network hangs over it. */
export function OmnivraSection() {
  const p = by("omnivra");
  return (
    <section id="work-omnivra" className="scene h-[380svh]" data-tone="dark" aria-labelledby="p1">
      <div className={`pin [--scrim:linear-gradient(75deg,rgb(8_9_10/.8)_8%,rgb(8_9_10/.3)_38%,transparent_58%)] ${PHONE}`}>
        <Beat as="article" from={-0.02} to={0.9} className="flex h-full flex-col justify-between tall:justify-end">
          <div className="max-w-[27rem] pt-[3vh] tall:order-2 tall:pt-3">
            <Category p={p} className="tall:hidden" />
            <Fx i={2}><p className="t-body mt-5 tall:mt-0">{p.description}</p></Fx>
            <Highlights p={p} i={4} className="mt-6 tall:hidden short:hidden" />
            <Tech p={p} i={9} className="mt-5 tall:mt-3" />
            <div className="mt-4 wide:hidden"><Links p={p} i={10} /></div>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-6 tall:order-1">
            <h3 id="p1" className="t-display text-[clamp(4rem,min(16.4vw,52vh-12.5rem),21rem)] tall:text-[clamp(4rem,16.4vw,9rem)] short:text-[26vh] normal-case leading-[0.8] tracking-[-0.065em]">
              <Category p={p} className="mb-2 leading-tight tracking-[-0.01em] wide:hidden" />
              <Lines lines={[p.name]} start={1} />
            </h3>
            <div className="pb-[1.6vw] tall:hidden"><Links p={p} i={10} /></div>
          </div>
        </Beat>
      </div>
    </section>
  );
}

/** 02: the pin screen is the headline; copy sits below it like a caption plate. */
export function HumanizerSection() {
  const p = by("humanizer");
  return (
    <section id="work-humanizer" className="scene h-[340svh]" data-tone="dark" aria-labelledby="p2">
      <div className={`pin [--scrim:linear-gradient(0deg,rgb(8_9_10/.88)_18%,rgb(8_9_10/.35)_40%,transparent_52%)] ${PHONE}`}>
        <Beat as="article" from={-0.02} to={0.93} className="flex h-full flex-col justify-end">
          <div className="grid items-end gap-x-10 gap-y-4 wide:grid-cols-12">
            <div className="wide:col-span-6">
              <Category p={p} />
              <h3 id="p2" className="t-title mt-2 text-[clamp(2.8rem,min(6.6vw,11.8vh),8.2rem)] short:text-[2.4rem] normal-case leading-[0.88]"><Lines lines={["AI Humanizer", "Pro"]} start={1} /></h3>
            </div>
            <div className="wide:col-span-6 xwide:col-span-5 xwide:col-start-8">
              <Fx i={3}><p className="t-body">{p.description}</p></Fx>
              <Fx i={4} className="short:hidden"><p className="mt-3 text-[clamp(0.98rem,1.1vw,1.15rem)] tracking-[-0.01em]">{p.highlights.join(". ")}.</p></Fx>
              <Tech p={p} i={5} className="mt-3" />
              <div className="mt-4"><Links p={p} i={6} /></div>
            </div>
          </div>
        </Beat>
      </div>
    </section>
  );
}

/** 03: planet left, reading column right. */
export function LulcSection() {
  const p = by("lulc");
  return (
    <section id="work-lulc" className="scene h-[400svh]" data-tone="dark" aria-labelledby="p3">
      <div className={`pin [--scrim:linear-gradient(270deg,rgb(8_9_10/.78)_12%,rgb(8_9_10/.35)_40%,transparent_56%)] ${PHONE}`}>
        <Beat as="article" from={0} to={0.96} className="ml-auto flex h-full w-[min(36rem,40vw)] flex-col justify-center tall:w-auto tall:justify-end">
          <Category p={p} />
          <h3 id="p3" className="t-title mt-3 whitespace-nowrap text-[clamp(2.4rem,min(4.7vw,8.4vh),5.9rem)] short:text-[2rem] normal-case leading-[0.92]"><Lines lines={["Multi-Temporal", "LULC System"]} start={1} /></h3>
          <Fx i={3}><p className="t-body mt-5">{p.description}</p></Fx>
          <Highlights p={p} i={4} className="mt-5 grid-cols-2 gap-x-6 wide:grid tall:hidden short:hidden" />
          <Fx i={9} as="p" className="mt-4 text-[0.98rem] leading-snug text-fg-2 tall:hidden short:hidden">Sheets above the surface: {indices.map((x) => `${x.code} (${x.name.toLowerCase()})`).join(", ")}.</Fx>
          <Tech p={p} i={10} className="mt-4" />
          <div className="mt-5"><Links p={p} i={11} /></div>
        </Beat>
      </div>
    </section>
  );
}

/** 04: an overhead bench view; the name runs along the bench edge. */
export function NasSection() {
  const p = by("nas");
  return (
    <section id="work-nas" className="scene h-[380svh]" data-tone="dark" aria-labelledby="p4">
      <div className={`pin [--scrim:linear-gradient(0deg,rgb(8_9_10/.92)_22%,rgb(8_9_10/.45)_40%,transparent_54%)] ${PHONE}`}>
        <Beat as="article" from={0} to={0.93} className="flex h-full flex-col justify-end">
          <Category p={p} />
          <h3 id="p4" className="t-title mt-2 text-[clamp(2.3rem,6.15vw,7.7rem)] normal-case leading-[0.9]">
            <span className="tall:hidden"><Lines lines={["ESP32 NAS & Web File Server"]} start={1} /></span>
            <span className="wide:hidden"><Lines lines={["ESP32 NAS & Web", "File Server"]} start={1} /></span>
          </h3>
          <div className="mt-[clamp(0.9rem,2.6vh,1.8rem)] grid gap-x-10 gap-y-4 wide:grid-cols-12">
            <Fx i={3} className="wide:col-span-4 short:col-span-6"><p className="t-body">{p.description}</p></Fx>
            <ul className="columns-2 gap-x-8 wide:col-span-4 tall:hidden short:hidden">
              {p.highlights.map((h, k) => <Fx key={h} as="li" i={4 + k} className="py-[0.2rem] text-[clamp(0.95rem,1.08vw,1.15rem)] tracking-[-0.01em]">{h}</Fx>)}
            </ul>
            <div className="wide:col-span-4 short:col-span-6"><Tech p={p} i={6} /><div className="mt-3"><Links p={p} i={7} /></div></div>
          </div>
        </Beat>
      </div>
    </section>
  );
}
