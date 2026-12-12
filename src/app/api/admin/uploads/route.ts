import { NextResponse } from "next/server";
import { adminOrResponse } from "@/lib/guards";
import { assertSameOrigin, jsonError, serverError } from "@/lib/http";
import { removeUnreferencedProductImage, storeProductImage } from "@/lib/image-storage";
import { identifyImage } from "@/lib/image-validation";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_FILE_BYTES + 128 * 1024;

export async function POST(request: Request) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);

    const declaredLength = Number(request.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
      return jsonError("Image uploads are limited to 5 MB.", 413);
    }
    if (!await enforceRateLimit(`admin-image-upload:${admin.id}`, 40, 3600)) {
      return jsonError("Upload limit reached. Try again later.", 429);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return jsonError("Choose an image to upload.", 400);
    if (file.size < 1 || file.size > MAX_FILE_BYTES) return jsonError("Images must be 5 MB or smaller.", 413);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = identifyImage(bytes);
    if (!type) return jsonError("Use a valid JPEG, PNG, or WebP image.", 415);

    const url = await storeProductImage(bytes, type);
    const alt = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 160);
    return NextResponse.json({ image: { url, alt } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);

    const body = await request.json().catch(() => null) as { url?: unknown } | null;
    if (typeof body?.url !== "string" || body.url.length > 2000) return jsonError("Choose a valid uploaded image.", 400);

    const removed = await removeUnreferencedProductImage(body.url);
    if (!removed) return jsonError("This image is already used by published content.", 409);
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError(error);
  }
}
