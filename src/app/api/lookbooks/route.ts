import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const now = new Date();
  const lookbooks = await prisma.lookbook.findMany({
    where: {
      published: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }
      ]
    },
    include: {
      sheets: {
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
  const lookbook = lookbooks[0];
  const sheets = lookbook?.sheets.map((sheet) => ({
    id: sheet.id,
    title: sheet.title,
    detail: sheet.detail,
    code: sheet.code,
    image: sheet.imageUrl,
    alt: sheet.imageAlt,
    position: sheet.position,
    products: sheet.products.map((link) => link.product).filter((product) => product.published)
  })) ?? [];
  return NextResponse.json({
    lookbook: lookbook ? {
      id: lookbook.id,
      title: lookbook.title,
      slug: lookbook.slug,
      subtitle: lookbook.subtitle,
      line: lookbook.line,
      footer: lookbook.footer,
      wordmark: lookbook.wordmark,
      tint: lookbook.tint,
      paper: lookbook.paper,
      background: lookbook.background
    } : null,
    sheets
  }, { headers: { "Cache-Control": "no-store" } });
}
