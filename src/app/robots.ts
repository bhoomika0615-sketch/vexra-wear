import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.SITE_URL || "http://localhost:3000";
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/account", "/cart", "/login", "/register"] }
    ],
    sitemap: new URL("/sitemap.xml", siteUrl).toString()
  };
}
