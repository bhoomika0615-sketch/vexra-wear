import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adminOrResponse } from "@/lib/guards";
import { assertSameOrigin, jsonError, serverError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    if (!await enforceRateLimit(`admin-campaign-update:${admin.id}`,120,3600)) {
      return jsonError("Campaign update limit reached. Try again later.", 429);
    }

    const { id } = await params;
    const body = await request.json().catch(() => null) as { published?: unknown } | null;
    if (typeof body?.published !== "boolean") return jsonError("Choose a valid campaign status.", 400);
    const exists = await prisma.promotion.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return jsonError("Campaign not found.", 404);
    const promotion = await prisma.promotion.update({ where: { id }, data: { published: body.published } });
    return NextResponse.json({ promotion }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError(error);
  }
}
