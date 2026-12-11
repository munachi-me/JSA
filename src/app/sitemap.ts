import type { MetadataRoute } from "next";
import { DOCS } from "@/lib/site/docs";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const publicRoutes = [
    { path: "", priority: 1 },
    { path: "/features", priority: 0.9 },
    { path: "/docs", priority: 0.9 },
    { path: "/examples", priority: 0.7 },
    { path: "/changelog", priority: 0.7 },
    { path: "/roadmap", priority: 0.6 },
    { path: "/about", priority: 0.6 },
    { path: "/contact", priority: 0.5 },
    { path: "/pricing", priority: 0.5 },
    { path: "/contributing", priority: 0.6 },
  ];
  const docRoutes = DOCS.map((doc) => ({ path: `/docs/${doc.slug}`, priority: 0.8 }));
  return [...publicRoutes, ...docRoutes].map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route.priority,
  }));
}
