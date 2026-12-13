import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { adminOrResponse } from "@/lib/guards";
import { assertSameOrigin, jsonError, serverError } from "@/lib/http";
import { productUpdateSchema } from "@/lib/validation";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    if (!await enforceRateLimit(`admin-product-update:${admin.id}`,120,3600)) {
      return jsonError("Product update limit reached. Try again later.", 429);
    }

    const { id } = await params;
    const parsed = productUpdateSchema.safeParse(await request.json());
    if (!parsed.success) return jsonError("Invalid product changes.", 400);

    const current = await prisma.product.findUnique({
      where: { id },
      include: {
        variants: { select: { id: true, stock: true, reserved: true } },
        images: { select: { id: true, url: true } }
      }
    });
    if (!current) return jsonError("Product not found.", 404);

    const nextPrice = parsed.data.pricePaise ?? current.pricePaise;
    const nextCompareAt = parsed.data.compareAtPaise === undefined ? current.compareAtPaise : parsed.data.compareAtPaise;
    if (nextCompareAt !== null && nextCompareAt <= nextPrice) {
      return jsonError("The original price must be greater than the sale price.", 400);
    }
    const nextPublished = parsed.data.published ?? current.published;
    const nextImages = parsed.data.images ?? current.images;
    if (nextPublished && current.variants.length === 0) {
      return jsonError("Add at least one size variant before publishing.", 400);
    }
    if (nextPublished && nextImages.length === 0) {
      return jsonError("Add at least one product image before publishing.", 400);
    }
    if (parsed.data.variants) {
      if (parsed.data.variants.length !== current.variants.length) {
        return jsonError("Inventory size options cannot be removed here; set their stock to zero instead.", 400);
      }
      for (const variant of parsed.data.variants) {
        const existing = current.variants.find((item) => item.id === variant.id);
        if (!existing) return jsonError("Inventory item does not belong to this product.", 400);
        if (variant.stock < existing.reserved) {
          return jsonError("Stock cannot be lower than units already reserved in carts or orders.", 400);
        }
      }

    }

    const { images, variants, ...data } = parsed.data;
    const product = await prisma.$transaction(async (transaction) => {
      await transaction.product.update({ where: { id }, data });
      if (variants) {
        for (const variant of variants) {
          await transaction.productVariant.update({
            where: { id: variant.id },
            data: { stock: variant.stock }
          });
        }
      }
      if (images) {
        const imagesByUrl = new Map(current.images.map((image) => [image.url, image]));
        const retainedIds = new Set<string>();
        for (const [position, image] of images.entries()) {
          const existing = imagesByUrl.get(image.url);
          if (existing) {
            retainedIds.add(existing.id);
            await transaction.productImage.update({
              where: { id: existing.id },
              data: { alt: image.alt, position }
            });
          } else {
            const created = await transaction.productImage.create({
              data: { ...image, position, productId: id }
            });
            retainedIds.add(created.id);
          }
        }
        const removedIds = current.images.filter((image) => !retainedIds.has(image.id)).map((image) => image.id);
        if (removedIds.length) {
          await transaction.productImage.deleteMany({ where: { id: { in: removedIds } } });
        }
      }
      return transaction.product.findUniqueOrThrow({
        where: { id },
        include: { images: { orderBy: { position: "asc" } }, variants: true }
      });
    });
    return NextResponse.json({ product }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await adminOrResponse();
    if (admin instanceof NextResponse) return admin;
    if (!assertSameOrigin(request)) return jsonError("Invalid request origin.", 403);
    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id },
      select: { id: true, name: true, orderItems: { select: { id: true }, take: 1 } }
    });
    if (!product) return jsonError("Product not found.", 404);
    if (product.orderItems.length) return jsonError("Products with existing orders can be unpublished but cannot be deleted.", 409);
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError(error);
  }
}
