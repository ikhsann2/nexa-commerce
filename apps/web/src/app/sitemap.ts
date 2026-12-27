import type { MetadataRoute } from "next";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:4100";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/features", "/pricing", "/about", "/contact", "/privacy", "/terms"].map((path) => ({ url: `${site}${path}` }));
}
