import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { projects, site } from "@/lib/content";
import { answers, profileGraph } from "@/lib/seo";

const title = `About ${site.name} | AI Full Stack Engineer, projects and skills`;
const description = `Who ${site.name} is, in plain text: current role, projects such as Omnivra, technologies, research, education and how to get in touch.`;
const image = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: `${site.name}, ${site.role}` };

export const metadata: Metadata = {
  title: { absolute: title }, description,
  alternates: { canonical: "/profile", types: { "text/plain": "/llms.txt" } },
  openGraph: { type: "profile", url: "/profile", siteName: site.name, title, description, firstName: "Prithwiraj", lastName: "Das", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

/** The whole site as text: nothing to load, nothing to scroll through, every answer linkable. */
export default function Profile() {
  return (
    <main className="mx-auto max-w-[78rem] px-[var(--pad)] pb-[clamp(3rem,9vh,7rem)]">
      <JsonLd data={profileGraph} />
      <nav aria-label="Site" className="flex min-h-[var(--nav)] items-center justify-between">
        <Link href="/" className="font-display text-[1.05rem] font-medium tracking-[-0.03em]">{site.name}</Link>
        <Link href="/" className="link">Open the 3D portfolio</Link>
      </nav>
      <header className="grid gap-x-10 gap-y-6 pb-[clamp(2.5rem,8vh,6rem)] pt-[clamp(2rem,9vh,7rem)] wide:grid-cols-12 wide:items-end">
        <h1 className="t-display wide:col-span-7">{site.name}</h1>
        <div className="wide:col-span-5">
          <p className="t-serif text-[clamp(1.4rem,2vw,2.1rem)]">{site.role}</p>
          <p className="t-body mt-3">{site.description}</p>
        </div>
      </header>
      {answers.map((x) => (
        <section key={x.id} id={x.id} aria-labelledby={`${x.id}-q`} className="grid scroll-mt-6 gap-x-10 gap-y-4 border-t border-[var(--line)] py-[clamp(1.75rem,4.6vh,3rem)] wide:grid-cols-12">
          <h2 id={`${x.id}-q`} className="font-display text-[clamp(1.35rem,1.9vw,1.9rem)] font-medium leading-[1.12] tracking-[-0.035em] wide:col-span-5">{x.q}</h2>
          <div className="max-w-[62ch] wide:col-span-7">
            <p className="text-[1.05rem]">{x.a}</p>
            {x.id === "projects" ? (
              <ul className="mt-4 grid gap-5">
                {projects.map((p) => (
                  <li key={p.id}>
                    <h3 className="font-display text-[1.15rem] font-medium tracking-[-0.025em]">{p.name}</h3>
                    <p className="text-[var(--fg-2)]">{p.description} Built with {p.tech.join(", ")}.</p>
                    <p className="flex flex-wrap gap-x-6">
                      {p.live && <a className="link" href={p.live} target="_blank" rel="noreferrer">Open {p.name}<span className="sr-only">, opens in a new tab</span></a>}
                      {p.source && <a className="link" href={p.source} target="_blank" rel="noreferrer">Source code<span className="sr-only"> of {p.name}, opens in a new tab</span></a>}
                    </p>
                  </li>
                ))}
              </ul>
            ) : x.items && <ul className="mt-3 grid gap-1.5 text-[var(--fg-2)]">{x.items.map((i) => <li key={i}>{i}</li>)}</ul>}
            {x.id === "contact" && (
              <p className="mt-2 flex flex-wrap gap-x-6">
                <a className="link" href={`mailto:${site.email}`}>{site.email}</a>
                <a className="link" href={site.linkedin} target="_blank" rel="me noreferrer">LinkedIn<span className="sr-only">, opens in a new tab</span></a>
                <a className="link" href={site.github} target="_blank" rel="me noreferrer">GitHub<span className="sr-only">, opens in a new tab</span></a>
              </p>
            )}
          </div>
        </section>
      ))}
      <footer className="border-t border-[var(--line)] pt-5 text-[0.98rem] text-[var(--fg-2)]">Last updated <time dateTime={site.updated}>{new Date(site.updated).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time></footer>
    </main>
  );
}
