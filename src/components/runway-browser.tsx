"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type RunwayProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  pricePaise: number;
  compareAtPaise: number | null;
  images: { url: string; alt: string }[];
  variants: { id: string; size: string; stock: number; reserved: number }[];
};

type RunwayLook = {
  id: string;
  title: string;
  description: string;
  mediaUrl: string;
  mediaType: string;
  mediaAlt: string;
  position: number;
  products: RunwayProduct[];
};

type RunwayData = {
  collection: { name: string; slug: string; description: string; season: string; designer: string } | null;
  looks: RunwayLook[];
};

export function RunwayBrowser() {
  const [data, setData] = useState<RunwayData>({ collection: null, looks: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(`/api/runway?ts=${Date.now()}`, { cache: "no-store" });
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.error || "Unable to load runway.");
        if (active) setData(payload as RunwayData);
      } catch (error) {
        console.error("[runway-browser]", error);
        if (active) setData({ collection: null, looks: [] });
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

  if (loading) return <p className="runway-status" role="status">Loading the current runway…</p>;
  if (!data.collection) return <p className="runway-status">No published runway collection is live.</p>;

  return (
    <div className="runway-browser">
      <header className="runway-browser-heading">
        <div>
          <div className="eyebrow">{data.collection.season || "VEXRA / Runway"}</div>
          <h1 className="section-title">{data.collection.name}<span className="title-period">.</span></h1>
          {data.collection.designer && <p className="runway-designer">By {data.collection.designer}</p>}
        </div>
        {data.collection.description && <p className="runway-description">{data.collection.description}</p>}
      </header>
      {data.looks.length ? (
        <div className="runway-look-grid">
          {data.looks.map((look) => (
            <article className="runway-look-card" key={look.id}>
              {look.mediaType === "VIDEO" ? (
                <video src={look.mediaUrl} poster="" muted loop autoPlay playsInline controls={false} />
              ) : look.mediaUrl ? (
                <img src={look.mediaUrl} alt={look.mediaAlt || look.title} />
              ) : (
                <div className="runway-look-placeholder">{look.title}</div>
              )}
              <div className="runway-look-copy">
                <div className="eyebrow">Look {String(look.position + 1).padStart(2, "0")}</div>
                <h2>{look.title}</h2>
                {look.description && <p>{look.description}</p>}
                {look.products.length > 0 && (
                  <div className="runway-linked-products">
                    {look.products.map((product) => {
                      const available = product.variants.reduce((total, variant) => total + Math.max(variant.stock - variant.reserved, 0), 0);
                      return (
                        <Link href={`/product/${product.slug}`} className="runway-linked-product" key={product.id}>
                          {product.images[0] && <img src={product.images[0].url} alt={product.images[0].alt} />}
                          <span>
                            <strong>{product.name}</strong>
                            <small>₹{(product.pricePaise / 100).toLocaleString("en-IN")} · {available > 0 ? `${available} available` : "Unavailable"}</small>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : <p className="runway-status">This collection is published but has no looks yet.</p>}
    </div>
  );
}
