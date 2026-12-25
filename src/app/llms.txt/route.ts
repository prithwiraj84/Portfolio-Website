import { llms } from "@/lib/seo";

/** A plain-text summary for language models: https://llmstxt.org */
export const dynamic = "force-static";
export function GET() {
  return new Response(llms, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
