import { z } from "zod";

export const emailSchema = z.string().trim().email().max(254).transform(v => v.toLowerCase());
export const passwordSchema = z.string().min(12).max(128);
const imageUrlSchema = z.string().trim().max(2000).refine((value) => {
  if (/^\/uploads\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/i.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Use a secure HTTPS image URL or a server-uploaded image.");
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80).regex(/^[\p{L}\p{M} .'-]+$/u),
  email: emailSchema,
  password: passwordSchema
}).strict();
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128)
}).strict();
export const cartSchema = z.object({
  variantId: z.string().cuid(),
  quantity: z.number().int().min(1).max(5)
}).strict();
export const cartItemIdSchema = z.object({
  variantId: z.string().cuid()
}).strict();
export const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(10).max(5000),
  category: z.string().trim().min(2).max(60),
  pricePaise: z.number().int().min(100).max(50000000),
  compareAtPaise: z.number().int().min(100).max(50000000).nullable().default(null),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  images: z.array(z.object({ url: imageUrlSchema, alt: z.string().trim().max(160) }).strict()).max(8),
  variants: z.array(z.object({
    size: z.string().trim().min(1).max(32).regex(/^[A-Za-z0-9][A-Za-z0-9 ._/-]{0,30}$/),
    color: z.string().trim().min(1).max(60).default("Black"),
    stock: z.number().int().min(0).max(100000)
  }).strict()).max(30).default([])
}).strict().superRefine((product, context) => {
  const sizes = new Set<string>();
  product.variants.forEach((variant, index) => {
    const normalizedSize = variant.size.toLowerCase();
    if (sizes.has(normalizedSize)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Product sizes must be unique.",
        path: ["variants", index, "size"]
      });
    }
    sizes.add(normalizedSize);
  });
  if (product.published && product.variants.length === 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Published products require at least one size variant.",
      path: ["variants"]
    });
  }
  if (product.published && product.images.length === 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Published products require at least one product image.",
      path: ["images"]
    });
  }
  const imageUrls = new Set<string>();
  product.images.forEach((image, index) => {
    if (imageUrls.has(image.url)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Product images must be unique.", path: ["images", index, "url"] });
    }
    imageUrls.add(image.url);
  });
  if (product.compareAtPaise !== null && product.compareAtPaise <= product.pricePaise) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "The original price must be greater than the sale price.",
      path: ["compareAtPaise"]
    });
  }
});

export const productUpdateSchema = z.object({
  pricePaise: z.number().int().min(100).max(50000000).optional(),
  compareAtPaise: z.number().int().min(100).max(50000000).nullable().optional(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  images: z.array(z.object({ url: imageUrlSchema, alt: z.string().trim().max(160) }).strict()).max(8).optional(),
  variants: z.array(z.object({
    id: z.string().cuid(),
    stock: z.number().int().min(0).max(100000)
  }).strict()).max(30).optional()
}).strict().refine((value) => Object.keys(value).length > 0).superRefine((value, context) => {
  const imageUrls = new Set<string>();
  value.images?.forEach((image, index) => {
    if (imageUrls.has(image.url)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Product images must be unique.", path: ["images", index, "url"] });
    }
    imageUrls.add(image.url);
  });
  const variantIds = new Set<string>();
  value.variants?.forEach((variant, index) => {
    if (variantIds.has(variant.id)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Inventory entries must be unique.", path: ["variants", index, "id"] });
    }
    variantIds.add(variant.id);
  });
});

export const promotionSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(280).default(""),
  imageUrl: imageUrlSchema,
  imageAlt: z.string().trim().min(2).max(160),
  href: z.string().trim().min(1).max(500).refine(
    (value) => value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") && !/[\u0000-\u001f]/.test(value),
    "Campaign links must stay on this website."
  ),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  published: z.boolean().default(false)
}).strict().superRefine((promotion, context) => {
  if (promotion.startsAt && promotion.endsAt && promotion.endsAt <= promotion.startsAt) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "The campaign end must be after its start.",
      path: ["endsAt"]
    });
  }
});

export const runwaySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(3000).default(""),
  season: z.string().trim().max(80).default(""),
  designer: z.string().trim().max(120).default(""),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  looks: z.array(z.object({
    id: z.string().cuid().optional(),
    title: z.string().trim().min(2).max(120),
    description: z.string().trim().max(2000).default(""),
    mediaUrl: imageUrlSchema,
    mediaType: z.enum(["IMAGE", "VIDEO"]),
    mediaAlt: z.string().trim().max(160).default(""),
    position: z.number().int().min(0).max(1000).optional(),
    productIds: z.array(z.string().cuid()).max(20).default([])
  }).strict()).max(100).default([])
}).strict().superRefine((collection, context) => {
  if (collection.startsAt && collection.endsAt && collection.endsAt <= collection.startsAt) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "The runway end must be after it starts.", path: ["endsAt"] });
  }
});

export const lookbookSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  subtitle: z.string().trim().max(280).default(""),
  line: z.string().trim().max(280).default(""),
  footer: z.string().trim().max(160).default(""),
  wordmark: z.string().trim().max(40).default("VEXRA"),
  tint: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default("#9a805b"),
  paper: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default("#f3f7f9"),
  background: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default("#171716"),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  sheets: z.array(z.object({
    title: z.string().trim().min(2).max(120),
    detail: z.string().trim().max(280).default(""),
    code: z.string().trim().max(40).default(""),
    imageUrl: imageUrlSchema,
    imageAlt: z.string().trim().max(160).default(""),
    position: z.number().int().min(0).max(1000).optional(),
    productIds: z.array(z.string().cuid()).max(20).default([])
  }).strict()).max(4).default([])
}).strict().superRefine((lookbook, context) => {
  if (lookbook.startsAt && lookbook.endsAt && lookbook.endsAt <= lookbook.startsAt) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "The lookbook end must be after it starts.", path: ["endsAt"] });
  }
  if (lookbook.published && lookbook.sheets.length === 0) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Add at least one lookbook sheet before publishing.", path: ["sheets"] });
  }
});

export const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  line1: z.string().trim().min(3).max(180),
  line2: z.string().trim().max(180).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(4).max(12).regex(/^[A-Za-z0-9 -]+$/),
  country: z.string().trim().min(2).max(56).default("India"),
  phone: z.string().trim().regex(/^[+0-9 ()-]{8,20}$/)
}).strict();
