import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const still = (n: string) => `${site.url}/stills/${n}.webp`;
  return [
    { url: site.url, lastModified: site.updated, images: ["hero", "work-omnivra", "work-humanizer", "work-lulc", "work-nas", "toolkit"].map(still) },
    { url: `${site.url}/profile`, lastModified: site.updated },
  ];
}
