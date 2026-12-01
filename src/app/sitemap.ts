import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { abs } from "@/lib/seo";
import { CATEGORY_META } from "@/lib/site";
import { ROOMS } from "@/lib/rooms";
import { LEGAL } from "@/lib/legal";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalog();
  const latest = products.reduce((a, p) => (p.updated_at > a ? p.updated_at : a), "2026-01-01T00:00:00.000Z");
  return [
    { url: abs("/"), lastModified: latest, changeFrequency: "daily", priority: 1 },
    ...Object.keys(CATEGORY_META).map((c) => {
      const lm = products.filter((p) => p.category.slug === c).reduce((a, p) => (p.updated_at > a ? p.updated_at : a), "2026-01-01T00:00:00.000Z");
      return { url: abs(`/c/${c}`), lastModified: lm, changeFrequency: "daily" as const, priority: 0.9 };
    }),
    ...products.map((p) => ({ url: abs(`/p/${p.slug}`), lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.8, images: [abs(`/p/${p.slug}/opengraph-image`)] })),
    { url: abs("/rooms"), changeFrequency: "monthly", priority: 0.6 },
    ...ROOMS.map((r) => ({ url: abs(`/rooms/${r.slug}`), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...["/planner", "/style-quiz", "/workshop", "/stores", "/contact", "/ig"].map((u) => ({ url: abs(u), changeFrequency: "monthly" as const, priority: 0.5 })),
    ...LEGAL.map((d) => ({ url: abs(`/legal/${d.slug}`), changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
