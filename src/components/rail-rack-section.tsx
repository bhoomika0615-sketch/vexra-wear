"use client";

import { useEffect, useState } from "react";
import { ProductRail, type ProductRailItem } from "@/components/product-rail";

type ApiProduct = {
  id: string;
  slug: string;
  name: string;
  category: string;
  pricePaise: number;
  compareAtPaise: number | null;
  images: { id: string; url: string; alt: string }[];
  variants: { stock: number; reserved: number }[];
};

export function RailRackSection() {
  const [products, setProducts] = useState<ProductRailItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(`/api/products?ts=${Date.now()}`, { cache: "no-store" });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data || !Array.isArray(data.products)) throw new Error("Unable to load the rail.");
        if (!active) return;
        setProducts((data.products as ApiProduct[])
          .map((product) => ({
            id: product.id,
            slug: product.slug,
            name: product.name,
            category: product.category,
            pricePaise: product.pricePaise,
            compareAtPaise: product.compareAtPaise,
            images: product.images,
            availableQuantity: product.variants.reduce(
              (total, variant) => total + Math.max(variant.stock - variant.reserved, 0),
              0
            )
          }))
          .filter((product) => product.availableQuantity > 0));
      } catch (error) {
        console.error("[rail-rack]", error);
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    const interval = window.setInterval(load, 10_000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("storage", handleVisibility);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("storage", handleVisibility);
    };
  }, []);

  if (loading) {
    return <p className="admin-note" role="status">Loading the live rail…</p>;
  }

  return (
    <ProductRail
      sectionId="live-rail-rack"
      eyebrow="VEXRA / Live catalogue"
      title="The rail rack"
      description="Published pieces, stock, and prices updated directly from the store."
      products={products}
      href="/shop"
      emptyMessage="The live rail is empty while the next edit is being prepared."
    />
  );
}
