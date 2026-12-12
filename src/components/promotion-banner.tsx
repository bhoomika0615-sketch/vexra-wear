import Link from "next/link";

type Promotion = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  href: string;
};

export function PromotionBanner({ promotions }: { promotions: Promotion[] }) {
  if (promotions.length === 0) return null;
  return (
    <section className="container promotion-grid" aria-label="Current campaigns">
      {promotions.map((promotion) => (
        <Link className="promotion-card" href={promotion.href} key={promotion.id}>
          <img src={promotion.imageUrl} alt={promotion.imageAlt} />
          <span className="promotion-card-copy">
            <span className="eyebrow">Atelier Noir / Campaign</span>
            <strong>{promotion.title}</strong>
            {promotion.description && <span>{promotion.description}</span>}
            <span className="text-link">Explore campaign <span aria-hidden="true">↗</span></span>
          </span>
        </Link>
      ))}
    </section>
  );
}
