import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const now = new Date();
    const promotions = await prisma.promotion.findMany({
      where: {
        published: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }
        ]
      },
      select: { id: true, title: true, description: true, imageUrl: true, imageAlt: true, href: true },
      orderBy: { createdAt: "desc" },
      take: 4
    });
    return NextResponse.json({ promotions }, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" }
    });
  } catch (error) {
    console.error("[promotions]", error);
    return NextResponse.json({ error: "Unable to load campaigns." }, { status: 500 });
  }
}
