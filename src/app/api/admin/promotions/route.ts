import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adminOrResponse } from "@/lib/guards";
import { assertSameOrigin, jsonError, serverError } from "@/lib/http";
import { promotionSchema } from "@/lib/validation";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET() {
  const admin = await adminOrResponse();
  if (admin instanceof NextResponse) return admin;
  const promotions = await prisma.promotion.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ promotions }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    if (!await enforceRateLimit(`admin-campaign-create:${admin.id}`,20,3600)) {
      return jsonError("Campaign creation limit reached. Try again later.", 429);
    }

    const parsed = promotionSchema.safeParse(await request.json());
    if (!parsed.success) return jsonError("Invalid campaign details.", 400);
    const promotion = await prisma.promotion.create({
      data: {
        ...parsed.data,
        startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
        endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null
      }
    });
    return NextResponse.json({ promotion }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError(error);
  }
}
