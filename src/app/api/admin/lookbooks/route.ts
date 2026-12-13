import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { adminOrResponse } from "@/lib/guards";
import { assertSameOrigin, jsonError, serverError } from "@/lib/http";
import { lookbookSchema } from "@/lib/validation";

export async function GET() {
  const admin = await adminOrResponse();
  if (admin instanceof NextResponse) return admin;
  const lookbooks = await prisma.lookbook.findMany({
    include: { sheets: { orderBy: { position: "asc" }, include: { products: { orderBy: { position: "asc" }, select: { productId: true } } } } },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ lookbooks }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    const parsed = lookbookSchema.safeParse(await request.json());
    if (!parsed.success) return jsonError("Invalid lookbook details.", 400);
    const { sheets, startsAt, endsAt, ...data } = parsed.data;
    const lookbook = await prisma.lookbook.create({
      data: {
        ...data,
        startsAt: startsAt ? new Date(startsAt) : null,
        endsAt: endsAt ? new Date(endsAt) : null,
        sheets: {
          create: sheets.map((sheet, index) => ({
            title: sheet.title,
            detail: sheet.detail,
            code: sheet.code,
            imageUrl: sheet.imageUrl,
            imageAlt: sheet.imageAlt,
            position: sheet.position ?? index,
            products: { create: sheet.productIds.map((productId, position) => ({ productId, position })) }
          }))
        }
      },
      include: { sheets: { include: { products: true } } }
    });
    return NextResponse.json({ lookbook }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError("A lookbook with this slug already exists.", 409);
    }
    return serverError(error);
  }
}
