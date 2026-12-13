import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { adminOrResponse } from "@/lib/guards";
import { assertSameOrigin, jsonError, serverError } from "@/lib/http";
import { runwaySchema } from "@/lib/validation";

export async function GET() {
  const admin = await adminOrResponse();
  if (admin instanceof NextResponse) return admin;
  const collections = await prisma.runwayCollection.findMany({
    include: { looks: { orderBy: { position: "asc" }, include: { products: { orderBy: { position: "asc" }, include: { product: { include: { images: { orderBy: { position: "asc" }, take: 1 }, variants: true } } } } } } },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ collections }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    const parsed = runwaySchema.safeParse(await request.json());
    if (!parsed.success) return jsonError("Invalid runway collection details.", 400);
    const { looks, startsAt, endsAt, ...data } = parsed.data;

    const collection = await prisma.runwayCollection.create({
      data: {
        ...data,
        startsAt: startsAt ? new Date(startsAt) : null,
        endsAt: endsAt ? new Date(endsAt) : null,
        looks: {
          create: looks.map((look, lookPosition) => ({
            title: look.title,
            description: look.description,
            mediaUrl: look.mediaUrl,
            mediaType: look.mediaType,
            mediaAlt: look.mediaAlt,
            position: look.position ?? lookPosition,
            products: {
              create: look.productIds.map((productId, productPosition) => ({ productId, position: productPosition }))
            }
          }))
        }
      },
      include: { looks: { include: { products: true } } }
    });
    return NextResponse.json({ collection }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError("A runway collection with this slug already exists.", 409);
    }
    return serverError(error);
  }
}
