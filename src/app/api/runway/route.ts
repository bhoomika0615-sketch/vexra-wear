import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const now = new Date();
  const collections = await prisma.runwayCollection.findMany({
    where: {
      published: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }
      ]
    },
    include: {
      looks: {
        orderBy: { position: "asc" },
        include: {
          products: {
            orderBy: { position: "asc" },
            include: {
              product: {
                include: {
                  images: { orderBy: { position: "asc" }, take: 3 },
                  variants: { select: { id: true, size: true, stock: true, reserved: true } }
                }
              }
            }
          }
        }
      }
    },
    orderBy: [{ featured: "desc" }, { startsAt: "desc" }, { createdAt: "desc" }],
    take: 1
  });
  const collection = collections[0];
  const looks = collection?.looks.map((look) => ({
    id: look.id,
    title: look.title,
    description: look.description,
    mediaUrl: look.mediaUrl,
    mediaType: look.mediaType,
    mediaAlt: look.mediaAlt,
    position: look.position,
    products: look.products
      .map((link) => link.product)
      .filter((product) => product !== null && product.published)
  })) ?? [];
  return NextResponse.json(
    { collection: collection ? { id: collection.id, name: collection.name, slug: collection.slug, description: collection.description, season: collection.season, designer: collection.designer } : null, looks },
    { headers: { "Cache-Control": "no-store" } }
  );
}
