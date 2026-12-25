import { site } from "@/lib/content";
import { Beat, Fx, Lines } from "../dom/Beat";
import { EmailAction } from "../dom/EmailAction";

export function ContactSection() {
  return (
    <section id="contact" className="scene h-[210svh]" data-tone="dark" aria-labelledby="contact-title">
      <div className="pin flex flex-col justify-between !pb-0 [--scrim:linear-gradient(90deg,rgb(8_9_10/.66)_8%,rgb(8_9_10/.2)_46%,transparent_62%)] tall:[--scrim:linear-gradient(0deg,rgb(8_9_10/.95)_44%,transparent_74%)]">
        <Beat from={0.02} className="flex flex-1 flex-col justify-center tall:justify-end tall:pb-7">
          <h2 id="contact-title" className="t-display text-[clamp(2.7rem,min(7.2vw,12.4vh),9.4rem)] short:text-[2.8rem]"><span className="hinge block"><Lines lines={["Have an idea?", "Let's", "engineer it."]} /></span></h2>
          <Fx i={3}><p className="t-body mt-[clamp(1rem,2.6vh,2rem)]">I&apos;m interested in engineering meaningful products, exploring advanced AI systems, and collaborating on challenging technical ideas.</p></Fx>
          <Fx i={5} className="mt-[clamp(1.2rem,3.4vh,2.6rem)]"><EmailAction /></Fx>
        </Beat>
        <footer>
          <Beat from={0.2} className="grid gap-x-8 gap-y-2 border-t border-[var(--line)] py-5 short:py-1.5 text-[0.98rem] tracking-[-0.012em] wide:grid-cols-12 wide:items-center">
            <Fx className="font-display font-medium uppercase leading-tight tracking-[-0.02em] wide:col-span-4">{site.name}<br />{site.role}</Fx>
            <Fx i={1} className="t-serif text-[1.15rem] text-fg-2 wide:col-span-5">Designed with intent. Engineered with precision.</Fx>
            <Fx i={2} className="flex flex-wrap gap-x-6 wide:col-span-3 wide:justify-end">
              <a className="link" href="/profile">Profile</a>
              <a className="link" href={site.linkedin} target="_blank" rel="me noreferrer">LinkedIn<span className="sr-only">, opens in a new tab</span></a>
              <a className="link" href={site.github} target="_blank" rel="me noreferrer">GitHub<span className="sr-only">, opens in a new tab</span></a>
            </Fx>
          </Beat>
        </footer>
      </div>
    </section>
  );
}
