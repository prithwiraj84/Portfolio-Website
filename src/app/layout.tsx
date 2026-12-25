import type { Metadata, Viewport } from "next";
import { Geist, Host_Grotesk, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import { site } from "@/lib/content";
import { Vitals } from "@/components/dom/Vitals";
import "./globals.css";

const display = Host_Grotesk({ subsets: ["latin"], weight: "variable", variable: "--f-display", display: "swap" });
const body = Geist({ subsets: ["latin"], weight: "variable", variable: "--f-body", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--f-serif", display: "swap", preload: false });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: "400", variable: "--f-mono", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  keywords: ["Prithwiraj Das", "AI Full Stack Engineer", "multi-agent systems", "LangGraph", "Next.js", "FastAPI", "LLM integration"],
  openGraph: { type: "website", url: "/", siteName: site.name, title: site.title, description: site.description, locale: "en_US" },
  twitter: { card: "summary_large_image", title: site.title, description: site.description, creator: "@prithwirajdas84" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
};
export const viewport: Viewport = { themeColor: "#08090a", colorScheme: "dark", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-tone="dark" className={`${display.variable} ${body.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        {/* Without this class every line of copy is simply visible: the page works with no JavaScript */}
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add("js");if(matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.motion="reduced"` }} />
      </head>
      <body>
        {children}
        <Vitals />
      </body>
    </html>
  );
}
