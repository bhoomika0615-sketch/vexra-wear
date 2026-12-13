import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { adminOrResponse } from "@/lib/guards";
import { assertSameOrigin, jsonError, serverError } from "@/lib/http";
import { lookbookSchema } from "@/lib/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    const { id } = await context.params;
    const parsed = lookbookSchema.safeParse(await request.json());
    if (!parsed.success) return jsonError("Invalid lookbook details.", 400);
    const { sheets, startsAt, endsAt, ...data } = parsed.data;
    await prisma.$transaction(async (tx) => {
      await tx.lookbook.update({
        where: { id },
        data: { ...data, startsAt: startsAt ? new Date(startsAt) : null, endsAt: endsAt ? new Date(endsAt) : null }
      });
      await tx.lookbookSheet.deleteMany({ where: { lookbookId: id } });
      for (const [index, sheet] of sheets.entries()) {
        await tx.lookbookSheet.create({
          data: {
            lookbookId: id,
            title: sheet.title,
            detail: sheet.detail,
            code: sheet.code,
            imageUrl: sheet.imageUrl,
            imageAlt: sheet.imageAlt,
            position: sheet.position ?? index,
            products: { create: sheet.productIds.map((productId, position) => ({ productId, position })) }
          }
        });
      }
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return jsonError("Lookbook not found.", 404);
    return serverError(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    const { id } = await context.params;
    await prisma.lookbook.delete({ where: { id } });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return jsonError("Lookbook not found.", 404);
    return serverError(error);
  }
}
