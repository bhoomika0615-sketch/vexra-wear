import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.SITE_URL || "http://localhost:3000";
  const products = await prisma.product.findMany({
    where: { published: true },
    select: { slug: true, updatedAt: true }
  });
  const staticPages = ["/runway", "/rail-rack", "/lookbook", "/runway.html", "/shop", "/journal", "/off-the-rail"];
  return [
    ...staticPages.map((path) => ({
      url: new URL(path, siteUrl).toString(),
      lastModified: new Date()
    })),
    ...products.map((product) => ({
      url: new URL(`/product/${encodeURIComponent(product.slug)}`, siteUrl).toString(),
      lastModified: product.updatedAt
    }))
  ];
}
