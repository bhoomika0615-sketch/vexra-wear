"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminImageUploader, type AdminImage } from "@/components/admin-image-uploader";

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  pricePaise: number;
  compareAtPaise: number | null;
  published: boolean;
  featured: boolean;
  images: AdminImage[];
  variants: { id: string; size: string; stock: number; reserved: number }[];
};

function messageFrom(value: unknown) {
  if (typeof value === "object" && value !== null && "error" in value && typeof value.error === "string") {
    return value.error;
  }
  return "Unable to update the product. Please try again.";
}

function AdminProductRow({ product }: { product: ProductRow }) {
  const router = useRouter();
  const [price, setPrice] = useState((product.pricePaise / 100).toFixed(2));
  const [compareAt, setCompareAt] = useState(product.compareAtPaise === null ? "" : (product.compareAtPaise / 100).toFixed(2));
  const [published, setPublished] = useState(product.published);
  const [featured, setFeatured] = useState(product.featured);
  const [images, setImages] = useState(product.images);
  const [variants, setVariants] = useState(product.variants);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback("");
    const priceValue = Number(price);
    const compareValue = compareAt.trim() ? Number(compareAt) : null;
    const pricePaise = Math.round(priceValue * 100);
    const compareAtPaise = compareValue === null ? null : Math.round(compareValue * 100);
    if (!Number.isFinite(priceValue) || !Number.isInteger(pricePaise) || pricePaise < 100) {
      setFeedback("Enter a valid product price.");
      setBusy(false);
      return;
    }
    if (compareAtPaise !== null && (!Number.isFinite(compareValue) || !Number.isInteger(compareAtPaise) || compareAtPaise <= pricePaise)) {
      setFeedback("Original price must be greater than the sale price.");
      setBusy(false);
      return;
    }
    try {
      const response = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pricePaise,
          compareAtPaise,
          published,
          featured,
          images,
          variants: variants.map(({ id, stock }) => ({ id, stock }))
        })
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(data));
      setFeedback("Product updated.");
      window.localStorage.setItem("vexra-catalog-version", String(Date.now()));
      router.refresh();
    } catch (error) {
      console.error("[admin-product-list] Update failed.", error);
      setFeedback(error instanceof Error ? error.message : "Unable to update the product.");
    } finally {
      setBusy(false);
    }
  }

  const available = product.variants.reduce((total, variant) => total + Math.max(variant.stock - variant.reserved, 0), 0);

  async function removeProduct() {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    setDeleting(true);
    setFeedback("");
    try {
      const response = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(data));
      setFeedback("Product deleted.");
      window.localStorage.setItem("vexra-catalog-version", String(Date.now()));
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Unable to delete the product.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <article className="admin-product-row">
      <div className="admin-product-row-heading">
        <div>
          <h3>{product.name}</h3>
          <span className="admin-field-hint">{product.slug} · {available} available</span>
        </div>
        {product.published && <Link className="text-link" href={`/product/${encodeURIComponent(product.slug)}`}>View listing ↗</Link>}
      </div>
      <form className="admin-product-row-form" onSubmit={submit} aria-busy={busy}>
        <label className="form-label">Price (INR)
          <input className="field" type="number" min="1" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required />
        </label>
        <label className="form-label">Original price (INR)
          <input className="field" type="number" min="1" step="0.01" value={compareAt} onChange={(event) => setCompareAt(event.target.value)} />
        </label>
        <div className="admin-product-options">
          <label><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> Published</label>
          <label><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} /> Featured</label>
        </div>
        <details className="admin-product-wide admin-product-details">
          <summary>Manage gallery ({images.length}/8)</summary>
          <AdminImageUploader
            images={images}
            onChange={setImages}
            label="Product gallery"
            persistedUrls={product.images.map((image) => image.url)}
          />
        </details>
        <details className="admin-product-wide admin-product-details">
          <summary>Manage size stock</summary>
          <div className="admin-stock-list">
            {variants.map((variant) => (
              <label className="form-label" key={variant.id}>
                {variant.size} · {variant.reserved} reserved
                <input
                  className="field"
                  type="number"
                  min={variant.reserved}
                  max="100000"
                  step="1"
                  value={variant.stock}
                  onChange={(event) => {
                    const stock = Number(event.target.value);
                    setVariants((current) => current.map((item) => item.id === variant.id ? { ...item, stock } : item));
                  }}
                  required
                />
              </label>
            ))}
          </div>
          <p className="admin-field-hint">Stock cannot be reduced below units already reserved. Set a size to zero to stop selling it.</p>
        </details>
        <div className="admin-product-options">
          <button className="button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
          <button className="text-link" type="button" disabled={deleting} onClick={() => void removeProduct()}>{deleting ? "Deleting…" : "Delete product"}</button>
        </div>
      </form>
      {feedback && <p className="admin-product-feedback" role="status">{feedback}</p>}
    </article>
  );
}

export function AdminProductList({ products }: { products: ProductRow[] }) {
  return (
    <section className="admin-product-manager" aria-labelledby="admin-inventory-title">
      <div className="eyebrow">Catalogue / current listings</div>
      <h2 id="admin-inventory-title">Products &amp; sale pricing</h2>
      {products.length ? (
        <div className="admin-product-list">{products.map((product) => <AdminProductRow key={product.id} product={product} />)}</div>
      ) : <p className="admin-note">No products yet. Add your first product above.</p>}
    </section>
  );
}
