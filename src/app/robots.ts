import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/cart", "/checkout", "/order/", "/track", "/account", "/wishlist", "/compare", "/search"] }],
    sitemap: abs("/sitemap.xml"),
  };
}
