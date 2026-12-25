/**
 * What search and answer engines read. Everything here is derived from content.ts, so a fact
 * is only ever changed in one place, and nothing is claimed that the site itself does not say.
 */
import { education, epochs, experience, indices, metrics, projects, research, site, toolkit } from "./content";

const list = (a: readonly string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
const omnivra = projects.find((p) => p.id === "omnivra")!;
const lulc = projects.find((p) => p.id === "lulc")!;
const since = experience.period.split(" — ")[0];

/** Questions people and assistants ask, each answered in full on its own, without the rest of the page. */
export const answers: { id: string; q: string; a: string; items?: string[] }[] = [
  { id: "who", q: `Who is ${site.name}?`, a: `${site.name} is an ${site.role} who builds intelligent applications, autonomous multi-agent systems and scalable full-stack products. The work combines software engineering, artificial intelligence and system architecture.` },
  { id: "current-role", q: `Where does ${site.name} work?`, a: `${site.name} has been an ${experience.role} at ${experience.company} since ${since}. The role includes:`, items: experience.work.map((w) => w.text) },
  { id: "projects", q: `What has ${site.name} built?`, a: `Four projects are published, each with its source code on GitHub:`, items: projects.map((p) => `${p.name}: ${p.description}`) },
  { id: "omnivra", q: "What is Omnivra?", a: `Omnivra is a multi-agent AI platform by ${site.name}. It coordinates specialized autonomous agents across the software development lifecycle and is built with ${list(omnivra.tech)}. Its features:`, items: omnivra.highlights },
  { id: "skills", q: `Which technologies does ${site.name} use?`, a: "The toolkit covers seven areas:", items: toolkit.map((c) => `${c.cluster}: ${list(c.items.map((t) => t.name))}.`) },
  { id: "results", q: `What results does ${site.name} report?`, a: "These totals are reported on the résumé, from professional experience:", items: metrics.map((m) => `${m.value}${m.suffix} ${m.label.replace("Reported ", "").replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`) },
  { id: "research", q: `What is ${site.name}'s research about?`, a: `${research.title}. The system reads satellite imagery from three missions at 30-metre resolution, over eight periods from ${epochs[0]} to ${epochs[epochs.length - 1]}. It uses ${indices.length} spectral indices (${indices.map((i) => i.code).join(", ")}) to sort the ground into six land-cover classes, and runs on ${lulc.tech[0]}.` },
  { id: "education", q: `What does ${site.name} study?`, a: `${site.name} is studying for a ${education.degree.replace(" — ", " in ")} with a minor in ${education.minor} at the ${education.school}, since ${education.period.split(" — ")[0]}. Certifications:`, items: education.certifications.map((c) => `${c.name}, ${c.issuer}${c.award ? ` (${c.award})` : ""}`) },
  { id: "contact", q: `How can I contact ${site.name}?`, a: `Write to ${site.email}, or use LinkedIn or GitHub. ${site.name} is interested in engineering meaningful products, exploring advanced AI systems and collaborating on challenging technical ideas.` },
];
const flat = (x: (typeof answers)[number]) => (x.items ? `${x.a} ${x.items.map((i) => i.replace(/\.$/, "")).join("; ")}.` : x.a);

/* ------------------------------------------------------------- schema.org */
const me = { "@id": `${site.url}/#person` };
const LANGUAGES = ["Python", "JavaScript", "TypeScript", "C/C++", "HTML", "CSS"];

const person = {
  "@type": "Person", ...me, name: site.name, url: site.url, mainEntityOfPage: `${site.url}/profile`, jobTitle: site.role, email: `mailto:${site.email}`,
  description: site.description, sameAs: [site.github, site.linkedin],
  worksFor: { "@type": "Organization", name: experience.company },
  affiliation: { "@type": "CollegeOrUniversity", name: education.school },
  hasOccupation: { "@type": "Occupation", name: site.role, skills: toolkit.flatMap((c) => c.items.map((t) => t.name)).join(", ") },
  hasCredential: education.certifications.map((c) => ({ "@type": "EducationalOccupationalCredential", name: c.name, credentialCategory: "certificate", recognizedBy: { "@type": "Organization", name: c.issuer } })),
  knowsAbout: ["Artificial intelligence", "Multi-agent systems", "LLM integration", "Natural language processing", "Full stack engineering", "Backend architecture", "Remote sensing", "Geospatial analysis", ...toolkit.flatMap((c) => c.items.map((t) => t.name))],
};
const website = { "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: site.name, alternateName: site.title, description: site.description, inLanguage: "en", publisher: me };
const works = projects.map((p) => ({
  "@type": "SoftwareSourceCode", "@id": `${site.url}/#work-${p.id}`, name: p.name, description: p.description, abstract: p.highlights.join(". "), codeRepository: p.source, url: p.live ?? p.source,
  programmingLanguage: p.tech.filter((t) => LANGUAGES.includes(t)), keywords: [p.category, ...p.tech].join(", "), author: me,
  ...(p.live && { targetProduct: { "@type": "WebApplication", name: p.name, url: p.live, applicationCategory: p.category, author: me } }),
}));
const graph = (...nodes: object[]) => ({ "@context": "https://schema.org", "@graph": nodes });

export const homeGraph = graph(
  person, website,
  { "@type": "WebPage", "@id": `${site.url}/#page`, url: site.url, name: site.title, description: site.description, isPartOf: { "@id": website["@id"] }, about: me, dateModified: site.updated, inLanguage: "en", hasPart: works.map((w) => ({ "@id": w["@id"] })) },
  ...works,
);
export const profileGraph = graph(
  person, website,
  { "@type": "ProfilePage", "@id": `${site.url}/profile#page`, url: `${site.url}/profile`, name: `About ${site.name}`, isPartOf: { "@id": website["@id"] }, mainEntity: me, dateModified: site.updated, inLanguage: "en" },
  { "@type": "FAQPage", "@id": `${site.url}/profile#faq`, url: `${site.url}/profile`, about: me, mainEntity: answers.map((x) => ({ "@type": "Question", name: x.q, url: `${site.url}/profile#${x.id}`, acceptedAnswer: { "@type": "Answer", text: flat(x) } })) },
  ...works,
);

/* --------------------------------------------------------------- llms.txt */
export const llms = [
  `# ${site.name}`, "", `> ${site.description}`, "",
  "Every fact below also appears on the website. Metrics are totals reported on the résumé, not live measurements.", "",
  ...answers.flatMap((x) => [`## ${x.q}`, "", x.a, ...(x.items ? ["", ...x.items.map((i) => `- ${i}`)] : []), ""]),
  "## Projects", "",
  ...projects.flatMap((p) => [`- [${p.name}](${p.live ?? p.source}): ${p.category}. Built with ${list(p.tech)}.${p.live && p.source ? ` [Source code](${p.source})` : ""}`]), "",
  "## Pages", "", `- [Portfolio](${site.url}/): the interactive 3D site`, `- [Profile](${site.url}/profile): the same facts as plain text`, "",
  "## Contact", "", `- Email: ${site.email}`, `- [LinkedIn](${site.linkedin})`, `- [GitHub](${site.github})`, "",
].join("\n");
