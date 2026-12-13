"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminImageUploader, type AdminImage } from "@/components/admin-image-uploader";

type Variant = { size: string; stock: number };

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseVariants(value: string): Variant[] {
  const entries = value.split(/[,\n]+/).map((entry) => entry.trim()).filter(Boolean);
  const seen = new Set<string>();
  return entries.map((entry) => {
    const match = /^([^:]+):\s*(\d+)$/.exec(entry);
    if (!match) throw new Error("Enter sizes and stock as SIZE:QUANTITY, for example M:8.");
    const size = match[1].trim();
    const stock = Number(match[2]);
    if (!size || stock > 100000) throw new Error("Check each size and stock quantity.");
    const normalizedSize = size.toLowerCase();
    if (seen.has(normalizedSize)) throw new Error("Each size can only be listed once.");
    seen.add(normalizedSize);
    return { size, stock };
  });
}

function responseMessage(value: unknown) {
  if (typeof value === "object" && value !== null && "error" in value && typeof value.error === "string") {
    return value.error;
  }
  return "Unable to save this product. Please try again.";
}

export function AdminProductForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [priceRupees, setPriceRupees] = useState("");
  const [compareAtRupees, setCompareAtRupees] = useState("");
  const [variantInput, setVariantInput] = useState("S:10, M:10, L:10");
  const [images, setImages] = useState<AdminImage[]>([]);
  const [published, setPublished] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    setError("");

    let variants: Variant[];
    try {
      variants = parseVariants(variantInput);
      if (published && variants.length === 0) {
        throw new Error("Add at least one size variant before publishing.");
      }
    } catch (validationError) {
      setError(validationError instanceof Error ? validationError.message : "Check the product variants.");
      return;
    }

    const priceValue = Number(priceRupees);
    const pricePaise = Math.round(priceValue * 100);
    if (!Number.isFinite(priceValue) || !Number.isInteger(pricePaise) || pricePaise < 100) {
      setError("Enter a valid price of at least ₹1.00.");
      return;
    }
    const compareAtValue = compareAtRupees.trim() ? Number(compareAtRupees) : null;
    const compareAtPaise = compareAtValue === null ? null : Math.round(compareAtValue * 100);
    if (compareAtPaise !== null && (!Number.isFinite(compareAtValue) || !Number.isInteger(compareAtPaise) || compareAtPaise <= pricePaise)) {
      setError("The original price must be greater than the sale price.");
      return;
    }
    if (published && images.length === 0) {
      setError("Upload at least one image before publishing this product.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          description,
          category,
          pricePaise,
          compareAtPaise,
          published,
          featured,
          images,
          variants
        })
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(responseMessage(data));

      setMessage(published ? "Product published with its size variants." : "Draft product saved.");
      window.localStorage.setItem("vexra-catalog-version", String(Date.now()));
      setName("");
      setSlug("");
      setDescription("");
      setCategory("");
      setPriceRupees("");
      setCompareAtRupees("");
      setVariantInput("S:10, M:10, L:10");
      setImages([]);
      setPublished(true);
      setFeatured(false);
      router.refresh();
    } catch (requestError) {
      console.error("[admin-product-form] Unable to save product.", requestError);
      setError(requestError instanceof Error ? requestError.message : "Unable to save this product. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-product-manager" aria-labelledby="admin-product-title">
      <div className="eyebrow">Catalogue management</div>
      <h2 id="admin-product-title">Add a product</h2>
      <form className="admin-product-form" onSubmit={submit} aria-busy={busy}>
        <label className="form-label">
          Product name
          <input className="field" value={name} onChange={(event) => {
            setName(event.target.value);
            setSlug(slugify(event.target.value));
          }} required minLength={2} maxLength={120} />
        </label>
        <label className="form-label">
          Product slug
          <input className="field" value={slug} onChange={(event) => setSlug(slugify(event.target.value))} required maxLength={140} />
        </label>
        <label className="form-label">
          Category
          <input className="field" value={category} onChange={(event) => setCategory(event.target.value)} required minLength={2} maxLength={60} placeholder="Essentials" />
        </label>
        <label className="form-label">
          Price (INR)
          <input className="field" type="number" inputMode="decimal" min="1" step="0.01" value={priceRupees} onChange={(event) => setPriceRupees(event.target.value)} required />
        </label>
        <label className="form-label">
          Original price (INR, optional sale price)
          <input className="field" type="number" inputMode="decimal" min="1" step="0.01" value={compareAtRupees} onChange={(event) => setCompareAtRupees(event.target.value)} />
        </label>
        <label className="form-label admin-product-wide">
          Description
          <textarea className="field" value={description} onChange={(event) => setDescription(event.target.value)} required minLength={10} maxLength={5000} rows={4} />
        </label>
        <label className="form-label admin-product-wide">
          Sizes and stock
          <textarea className="field" value={variantInput} onChange={(event) => setVariantInput(event.target.value)} placeholder="S:10, M:8, L:4" rows={2} />
          <span className="admin-field-hint">Separate entries with commas or new lines. Use SIZE:QUANTITY.</span>
        </label>
        <div className="admin-product-wide">
          <AdminImageUploader images={images} onChange={setImages} label="Product images" />
        </div>
        <div className="admin-product-options">
          <label><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> Publish immediately</label>
          <label><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} /> Feature on the storefront</label>
        </div>
        {error && <p className="form-error admin-product-wide" role="alert">{error}</p>}
        {message && <p className="admin-product-feedback admin-product-wide" role="status" aria-live="polite">{message}</p>}
        <button className="button admin-product-submit admin-product-wide" type="submit" disabled={busy}>
          {busy ? "Saving product…" : published ? "Publish product" : "Save draft"} <span aria-hidden="true">↗</span>
        </button>
      </form>
    </section>
  );
}
