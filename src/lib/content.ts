/** Every word on the site. Facts come from the brief; links were checked before use. */
export const site = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.devprithwiraj.in",
  name: "Prithwiraj Das",
  role: "AI Full Stack Engineer",
  title: "Prithwiraj Das | AI Full Stack Engineer",
  description:
    "Prithwiraj Das is an AI Full Stack Engineer building multi-agent systems, intelligent applications and scalable backends with LangGraph, FastAPI and Next.js.",
  email: "prithwirajdas84@gmail.com",
  linkedin: "https://www.linkedin.com/in/prithwiraj-das-953407266/",
  github: "https://github.com/prithwiraj84",
  /** When the facts last changed: shown on /profile and given to search engines */
  updated: "2026-12-25",
} as const;

export const nav = [
  { label: "Home", target: "hero" },
  { label: "About", target: "about" },
  { label: "Work", target: "work" },
  { label: "Experience", target: "experience" },
  { label: "Contact", target: "contact" },
] as const;

export const disciplines = [
  { title: "Artificial Intelligence", items: ["LLM Integration", "AI Applications", "Multi-Agent Systems", "NLP", "AI Workflows"] },
  { title: "Full Stack Engineering", items: ["Next.js", "React", "TypeScript", "JavaScript", "Python", "FastAPI", "Node.js"] },
  { title: "Backend Architecture", items: ["REST APIs", "Authentication", "RBAC", "API Security", "Scalable Services"] },
  { title: "Database Engineering", items: ["PostgreSQL", "SQLite", "Supabase", "Database Design"] },
  { title: "Cloud & Infrastructure", items: ["AWS", "Oracle Cloud", "Docker", "GitHub CI/CD"] },
  { title: "Intelligent Automation", items: ["LangGraph", "Autonomous Agents", "Workflow Automation", "API Orchestration"] },
] as const;

export type ProjectId = "omnivra" | "humanizer" | "lulc" | "nas";
export type Project = {
  id: ProjectId;
  number: string;
  name: string;
  category: string;
  tech: string[];
  description: string;
  highlights: string[];
  live?: string;
  source?: string;
};

const gh = site.github;
export const projects: Project[] = [
  {
    id: "omnivra",
    number: "01",
    name: "Omnivra",
    category: "Multi-agent AI platform",
    tech: ["Next.js", "FastAPI", "LangGraph", "Supabase", "Gemini", "Groq", "OpenRouter"],
    description:
      "A multi-agent AI platform designed to coordinate specialized autonomous agents across the software development lifecycle.",
    highlights: [
      "12+ specialized agents",
      "Frontend, backend, database, DevOps, QA and marketing workflows",
      "Real-time workflow tracking",
      "Multi-user collaboration",
      "AI-powered code generation",
    ],
    live: "https://multi-agent-ai.devprithwiraj.in/",
    source: `${gh}/Omnivra-AI---Multi-Agent-AI-Platform-`,
  },
  {
    id: "humanizer",
    number: "02",
    name: "AI Humanizer Pro",
    category: "AI text processing platform",
    tech: ["Python", "Flask", "SQLite", "JavaScript", "NLTK"],
    description:
      "An NLP-powered text transformation application with tone customization, text processing, and SaaS authentication functionality.",
    highlights: ["Tone customization", "NLP text processing", "SaaS authentication"],
    source: `${gh}/AI-Humanizer-Pro`,
  },
  {
    id: "lulc",
    number: "03",
    name: "Multi-Temporal LULC System",
    category: "Geointelligence, Earth observation",
    tech: ["Google Earth Engine", "JavaScript", "Remote Sensing", "Machine Learning"],
    description:
      "An Earth observation system designed to analyze land-use and land-cover changes across multiple temporal periods using satellite imagery.",
    highlights: ["Eight temporal periods", "Three satellite missions", "30-metre spatial resolution", "Six spectral indices", "Six land-cover classes"],
    live: "https://elite-thunder-468215-t4.projects.earthengine.app/view/amulti-temporallulcmapmonitoringsystem",
    source: `${gh}/A-Multi-Temporal-lulc-map-monitoring-system`,
  },
  {
    id: "nas",
    number: "04",
    name: "ESP32 NAS & Web File Server",
    category: "Embedded systems, network engineering",
    tech: ["C/C++", "ESP32", "HTML", "CSS", "JavaScript"],
    description:
      "An embedded wireless file-sharing system with web-based administration, role-based access control, and network monitoring.",
    highlights: ["Three user roles", "Wi-Fi access point mode", "File management", "IP ban/unban", "Admin activity logs"],
    source: `${gh}/Wireless-NAS-File-Sharing-server`,
  },
];

/** Omnivra's six departments, in the same order as the hubs modelled in cortex.glb. */
export const departments = ["Frontend", "Backend", "Database", "DevOps", "QA", "Marketing"] as const;

/** The six spectral indices and six classes used by the published Earth Engine app. */
export const indices = [
  { code: "NDVI", name: "Vegetation" },
  { code: "EVI", name: "Enhanced vegetation" },
  { code: "NDBI", name: "Built-up" },
  { code: "MNDWI", name: "Water" },
  { code: "BSI", name: "Bare soil" },
  { code: "UI", name: "Urban" },
] as const;
export const epochs = [1995, 2000, 2005, 2010, 2015, 2020, 2023, 2025] as const;
export const landClasses = [
  { name: "Vegetation", color: "#6f8a72" },
  { name: "Water", color: "#3f9fb4" },
  { name: "Urban", color: "#e9dfcf" },
  { name: "Cultivation", color: "#a9ab84" },
  { name: "Sand", color: "#c9b898" },
  { name: "Bare", color: "#80756a" },
] as const;

export const experience = {
  company: "Toshi Consulting Services",
  role: "AI Full Stack Developer",
  period: "May 2026 — Present",
  work: [
    { text: "Built 12+ AI-powered full-stack applications." },
    { text: "Worked with Next.js, PostgreSQL, and FastAPI." },
    { text: "Integrated Groq, OpenAI, and Anthropic APIs." },
    { text: "Developed conversational AI and document-processing systems." },
    { text: "Worked with REST APIs, JWT authentication, and role-based access control." },
    { text: "Contributed to systems serving 5K+ users." },
  ],
} as const;

export const metrics = [
  { value: 12, suffix: "+", label: "AI applications", scale: "Twelve blocks. One for each application." },
  { value: 5, suffix: "K+", label: "Users served", scale: "Five thousand marks. One for each person." },
  { value: 50, suffix: "K+", label: "API requests", scale: "Fifty thousand points. One for each request." },
  { value: 25, suffix: "+", label: "REST API optimizations", scale: "Twenty-five bars. One for each optimization." },
  { value: 99.9, suffix: "%", label: "Reported system uptime", scale: "A thousand tiles. One is dark." },
] as const;

export type Tech = { name: string; note: string; used: string[] };
const P = { o: "Omnivra", h: "AI Humanizer Pro", l: "LULC System", n: "ESP32 NAS", t: "Toshi Consulting" };
export const toolkit: { cluster: string; items: Tech[] }[] = [
  { cluster: "Programming", items: [
    { name: "C", note: "Firmware and low-level control on microcontrollers.", used: [P.n] },
    { name: "Python", note: "AI services, NLP pipelines and backend logic.", used: [P.o, P.h] },
    { name: "Java", note: "Object-oriented foundations and data structures.", used: [] },
    { name: "JavaScript", note: "Browser interfaces and Earth Engine analysis.", used: [P.h, P.l, P.n] },
    { name: "TypeScript", note: "Typed application code across the stack.", used: [P.o] },
  ] },
  { cluster: "Frontend", items: [
    { name: "React", note: "Component architecture for product interfaces.", used: [P.o] },
    { name: "Next.js", note: "Server-rendered applications, including this one.", used: [P.o, P.t] },
    { name: "HTML", note: "Semantic structure, down to pages served from a microcontroller.", used: [P.n] },
    { name: "CSS", note: "Layout, motion and responsive systems.", used: [P.n] },
  ] },
  { cluster: "Backend", items: [
    { name: "FastAPI", note: "Async Python services behind AI products.", used: [P.o, P.t] },
    { name: "Flask", note: "Lean web services for text processing.", used: [P.h] },
    { name: "Node.js", note: "JavaScript services and tooling.", used: [] },
  ] },
  { cluster: "AI", items: [
    { name: "LangGraph", note: "Stateful orchestration for multi-agent systems.", used: [P.o] },
    { name: "Groq", note: "Low-latency inference for interactive agents.", used: [P.o, P.t] },
    { name: "OpenAI", note: "Language model integration.", used: [P.t] },
    { name: "Anthropic", note: "Language model integration.", used: [P.t] },
    { name: "Gemini", note: "Language models for planning and design agents.", used: [P.o] },
    { name: "OpenRouter", note: "One gateway across many model providers.", used: [P.o] },
  ] },
  { cluster: "Database", items: [
    { name: "PostgreSQL", note: "Relational design for production systems.", used: [P.t] },
    { name: "SQLite", note: "Embedded storage for focused applications.", used: [P.h] },
    { name: "Supabase", note: "Managed Postgres with auth and realtime.", used: [P.o] },
  ] },
  { cluster: "Cloud & DevOps", items: [
    { name: "AWS", note: "Cloud infrastructure and deployment.", used: [] },
    { name: "Oracle Cloud", note: "Cloud infrastructure and deployment.", used: [] },
    { name: "Docker", note: "Reproducible, containerised services.", used: [] },
    { name: "GitHub CI/CD", note: "Automated build, test and release.", used: [] },
  ] },
  { cluster: "Data", items: [
    { name: "Power BI", note: "Dashboards and reporting.", used: [] },
    { name: "MS Excel", note: "Analysis and modelling.", used: [] },
  ] },
];
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/^-+|-+$/g, "");

export const research = {
  title: "Multi-Temporal Land Use and Land Cover Classification",
  focus: ["Satellite imagery analysis", "Geospatial intelligence", "Remote sensing", "Machine learning", "Temporal environmental analysis"],
} as const;

export const education = {
  school: "University of Engineering and Management, Jaipur",
  degree: "B.Tech — Computer Science",
  period: "2023 — Present",
  minor: "Cybersecurity",
  certifications: [
    { name: "Python for Data Science", issuer: "NPTEL", award: "Elite + Silver" },
    { name: "The Joy of Computing Using Python", issuer: "NPTEL", award: "Elite" },
    { name: "Smart Manufacturing & Industry 4.0", issuer: "IITD–AIA Foundation", award: "" },
  ],
} as const;
