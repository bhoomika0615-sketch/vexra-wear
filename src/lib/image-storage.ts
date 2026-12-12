import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import type { ImageType } from "@/lib/image-validation";
import { identifyImage } from "@/lib/image-validation";

const BUCKET_DEFAULT = "product-images";

function supabaseStorageConfig() {
  const rawUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawUrl && !serviceKey) return null;
  if (!rawUrl || !serviceKey) throw new Error("Both Supabase Storage settings must be configured together.");

  const url = new URL(rawUrl);
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    throw new Error("Supabase Storage must use HTTPS.");
  }
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || BUCKET_DEFAULT;
  if (!/^[a-z0-9][a-z0-9_-]{1,62}$/.test(bucket)) {
    throw new Error("Supabase Storage bucket name is invalid.");
  }
  return { baseUrl: url.origin, serviceKey, bucket };
}

function storageObjectUrl(baseUrl: string, bucket: string, objectPath: string) {
  const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
  return `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath}`;
}

export async function storeProductImage(bytes: Uint8Array, type: ImageType) {
  const config = supabaseStorageConfig();
  const fileName = `${randomUUID()}.${type.extension}`;

  if (!config) {
    if (process.env.NODE_ENV !== "development") {
      throw new Error("Supabase image storage is not configured.");
    }
    const directory = path.join(process.cwd(), "public", "uploads");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, fileName), bytes, { flag: "wx" });
    return `/uploads/${fileName}`;
  }

  const objectPath = `products/${fileName}`;
  const response = await fetch(storageObjectUrl(config.baseUrl, config.bucket, objectPath), {
    method: "POST",
    headers: {
      apikey: config.serviceKey,
      authorization: `Bearer ${config.serviceKey}`,
      "cache-control": "public, max-age=31536000, immutable",
      "content-type": type.contentType,
      "x-upsert": "false"
    },
    body: Buffer.from(bytes),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Supabase Storage upload failed (${response.status}).`);

  return `${config.baseUrl}/storage/v1/object/public/${encodeURIComponent(config.bucket)}/${objectPath}`;
}

export async function deleteProductImage(imageUrl: string) {
  const localMatch = /^\/uploads\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/.exec(imageUrl);
  if (localMatch) {
    if (process.env.NODE_ENV !== "development") throw new Error("Local image deletion is only available in development.");
    await unlink(path.join(process.cwd(), "public", "uploads", localMatch[1]));
    return;
  }

  const config = supabaseStorageConfig();
  if (!config) throw new Error("Supabase image storage is not configured.");
  const parsed = new URL(imageUrl);
  const prefix = `/storage/v1/object/public/${config.bucket}/`;
  if (parsed.origin !== config.baseUrl || !parsed.pathname.startsWith(prefix)) {
    throw new Error("The image is outside the configured product bucket.");
  }
  const objectPath = parsed.pathname.slice(prefix.length).split("/").map(decodeURIComponent).join("/");
  if (!/^products\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/.test(objectPath)) {
    throw new Error("The image path is invalid.");
  }

  const response = await fetch(`${config.baseUrl}/storage/v1/object/${encodeURIComponent(config.bucket)}`, {
    method: "DELETE",
    headers: {
      apikey: config.serviceKey,
      authorization: `Bearer ${config.serviceKey}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({ prefixes: [objectPath] }),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Supabase Storage deletion failed (${response.status}).`);
}

export async function removeUnreferencedProductImage(imageUrl: string) {
  const [productImage, promotion] = await Promise.all([
    prisma.productImage.count({ where: { url: imageUrl } }),
    prisma.promotion.count({ where: { imageUrl } })
  ]);
  if (productImage || promotion) return false;
  await deleteProductImage(imageUrl);
  return true;
}
