import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { AddToCart } from "@/components/add-to-cart";
export const dynamic = "force-dynamic";

type ProductParams = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProductParams): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, published: true },
    select: { name: true, description: true, slug: true, images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 1 } }
  });
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    alternates: { canonical: `/product/${encodeURIComponent(product.slug)}` },
    openGraph: {
      type: "website",
      title: product.name,
      description: product.description.slice(0, 160),
      images: product.images.map((image) => ({ url: image.url, alt: image.alt }))
    }
  };
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export default async function ProductPage({ params }: ProductParams) {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, published: true },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { where: { stock: { gt: 0 } }, orderBy: { size: "asc" } }
    }
  });

  if (!product) notFound();

  const availableVariants = product.variants
    .filter((variant) => variant.stock - variant.reserved > 0)
    .map((variant) => ({
      id: variant.id,
      size: variant.size,
      stock: variant.stock - variant.reserved,
    }));

  const siteUrl = process.env.SITE_URL || "http://localhost:3000";
  const availableQuantity = availableVariants.reduce((sum, variant) => sum + variant.stock, 0);
  const productStructuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.variants[0]?.sku,
    image: product.images.map((image) => image.url),
    brand: { "@type": "Brand", name: "Atelier Noir" },
    offers: {
      "@type": "Offer",
      url: new URL(`/product/${encodeURIComponent(product.slug)}`, siteUrl).toString(),
      priceCurrency: "INR",
      price: (product.pricePaise / 100).toFixed(2),
      availability: availableQuantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition"
    }
  };

  return (
    <main className="container section product-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(productStructuredData) }} />
      <nav className="product-breadcrumb eyebrow" aria-label="Breadcrumb">
        <Link href="/shop">The collection</Link>
        <span aria-hidden="true">/</span>
        <span>{product.category}</span>
      </nav>
      <div className="product-detail">
        <div className="product-gallery">
          {product.images.map((image) => (
            <div className="product-image" key={image.id}>
              <img src={image.url} alt={image.alt} />
            </div>
          ))}
        </div>
        <div className="product-details">
          <div className="eyebrow">{product.category} / ATELIER NOIR</div>
          <h1 className="serif product-title">{product.name}</h1>
          <p className="product-price">
            ₹{(product.pricePaise / 100).toLocaleString("en-IN")}
            {product.compareAtPaise !== null && product.compareAtPaise > product.pricePaise && (
              <>
                <del>₹{(product.compareAtPaise / 100).toLocaleString("en-IN")}</del>
                <span className="product-sale-label">Sale</span>
              </>
            )}
          </p>
          <p className="product-description">{product.description}</p>
          <AddToCart variants={availableVariants} />
          <p className="product-assurance">Considered materials. Made to be worn on repeat.</p>
        </div>
      </div>
    </main>
  );
}
