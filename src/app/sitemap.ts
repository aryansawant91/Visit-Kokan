import type { MetadataRoute } from "next";
import { buildDynamicSitemapUrls } from "@/lib/sitemap";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls = await buildDynamicSitemapUrls();
  return urls.map((u) => ({
    url: u.loc,
    lastModified: u.lastmod ? new Date(u.lastmod) : new Date(),
    changeFrequency: u.changefreq as MetadataRoute.Sitemap[number]["changeFrequency"],
    priority: Number(u.priority),
  }));
}
