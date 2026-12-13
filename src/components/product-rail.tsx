import Link from "next/link";
import ClothingRailHero, { type GarmentKind, type RailGarment } from "@/components/ui/product-rail-gallery";

export type ProductRailItem = {
  id: string;
  slug: string;
  name: string;
  category: string;
  pricePaise: number;
  compareAtPaise: number | null;
  images: { id: string; url: string; alt: string }[];
  availableQuantity: number;
};

type ProductRailProps = {
  sectionId?: string;
  eyebrow: string;
  title: string;
  description: string;
  products: ProductRailItem[];
  href: string;
  emptyMessage: string;
};

function EmptyRailDisplay() {
  return (
    <div className="product-rail-empty-display" aria-hidden="true">
      <div className="product-rail-empty-bar" />
      <div className="product-rail-empty-hangers">
        {Array.from({ length: 5 }, (_, index) => (
          <svg key={index} viewBox="0 0 100 64" fill="none">
            <path d="M50 25c0-8 12-8 12 0 0 4-3 6-7 6v5l34 21c3 2 1 6-2 6H13c-3 0-5-4-2-6l34-21v-5c-4 0-7-2-7-6" />
          </svg>
        ))}
      </div>
      <div className="product-rail-empty-caption">THE RAIL · READY FOR THE NEXT EDIT</div>
    </div>
  );
}

function formatPrice(pricePaise: number) {
  return `₹${(pricePaise / 100).toLocaleString("en-IN")}`;
}

function garmentKind(category: string): GarmentKind {
  const normalized = category.toLowerCase();
  if (normalized.includes("knit") || normalized.includes("sweater")) return "knit";
  if (normalized.includes("hood")) return "hoodie";
  if (normalized.includes("shirt")) return "shirt";
  if (normalized.includes("jacket")) return "jacket";
  if (normalized.includes("coat") || normalized.includes("outer")) return "coat";
  return "tee";
}

export function ProductRail({ sectionId, eyebrow, title, description, products, href, emptyMessage }: ProductRailProps) {
  const headingId = sectionId ? `${sectionId}-heading` : undefined;

  return (
    <section
      id={sectionId}
      className="container product-rail-section"
      aria-labelledby={headingId}
    >
      <header className="product-rail-heading">
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h2 className="section-title" id={headingId}>{title}<span className="title-period">.</span></h2>
          <p>{description}</p>
        </div>
        <Link className="text-link" href={href}>Explore the edit <span aria-hidden="true">↗</span></Link>
      </header>

      {products.length ? (
        <ClothingRailHero
          items={products.map((product): RailGarment => ({
            id: product.id,
            href: `/product/${product.slug}`,
            name: product.name,
            description: `${product.category} · ${formatPrice(product.pricePaise)}${product.availableQuantity <= 3 ? ` · Only ${product.availableQuantity} left` : ""}`,
            kind: garmentKind(product.category),
            image: product.images[0]?.url,
            tag: formatPrice(product.pricePaise),
            details: [product.category, `${product.availableQuantity} available`]
          }))}
          caption={description}
          action={
            <Link className="button" href={href}>Shop the edit <span aria-hidden="true">↗</span></Link>
          }
          autoplay
          interval={2600}
          hanger="none"
          className="vexra-clothing-rail"
        />
      ) : (
        <div className="product-rail-empty">
          <EmptyRailDisplay />
          <div className="product-rail-empty-copy">
            <span className="eyebrow">Nothing on the rail just yet</span>
            <p>{emptyMessage}</p>
            <Link className="text-link" href="/shop">Browse the collection <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      )}
    </section>
  );
}
