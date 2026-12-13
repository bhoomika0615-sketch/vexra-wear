import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { adminOrResponse } from "@/lib/guards";
import { assertSameOrigin, jsonError, serverError } from "@/lib/http";
import { runwaySchema } from "@/lib/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    const { id } = await context.params;
    const parsed = runwaySchema.safeParse(await request.json());
    if (!parsed.success) return jsonError("Invalid runway collection details.", 400);
    const { looks, startsAt, endsAt, ...data } = parsed.data;

    await prisma.$transaction(async (tx) => {
      await tx.runwayCollection.update({
        where: { id },
        data: { ...data, startsAt: startsAt ? new Date(startsAt) : null, endsAt: endsAt ? new Date(endsAt) : null }
      });
      await tx.runwayLook.deleteMany({ where: { collectionId: id } });
      for (const [lookPosition, look] of looks.entries()) {
        await tx.runwayLook.create({
          data: {
            collectionId: id,
            title: look.title,
            description: look.description,
            mediaUrl: look.mediaUrl,
            mediaType: look.mediaType,
            mediaAlt: look.mediaAlt,
            position: look.position ?? lookPosition,
            products: { create: look.productIds.map((productId, position) => ({ productId, position })) }
          }
        });
      }
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return jsonError("Runway collection not found.", 404);
    return serverError(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    const { id } = await context.params;
    await prisma.runwayCollection.delete({ where: { id } });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return jsonError("Runway collection not found.", 404);
    return serverError(error);
  }
}
