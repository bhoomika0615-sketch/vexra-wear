"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminImageUploader, type AdminImage } from "@/components/admin-image-uploader";

type ProductOption = { id: string; name: string; slug: string; published: boolean };
type Sheet = {
  id?: string;
  title: string;
  detail: string;
  code: string;
  imageUrl: string;
  imageAlt: string;
  position: number;
  productIds: string[];
};
type Lookbook = {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  line: string;
  footer: string;
  wordmark: string;
  tint: string;
  paper: string;
  background: string;
  published: boolean;
  featured: boolean;
  startsAt: string | null;
  endsAt: string | null;
  sheets: Array<{
    id: string;
    title: string;
    detail: string;
    code: string;
    imageUrl: string;
    imageAlt: string;
    position: number;
    products: Array<{ productId: string }>;
  }>;
};

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function messageFrom(value: unknown) {
  if (typeof value === "object" && value !== null && "error" in value && typeof value.error === "string") return value.error;
  return "Unable to save the lookbook.";
}

export function AdminLookbookManager({ lookbooks, products }: { lookbooks: Lookbook[]; products: ProductOption[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [line, setLine] = useState("");
  const [footer, setFooter] = useState("");
  const [wordmark, setWordmark] = useState("VEXRA");
  const [published, setPublished] = useState(false);
  const [featured, setFeatured] = useState(false);
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  function reset() {
    setEditingId("");
    setTitle("");
    setSlug("");
    setSubtitle("");
    setLine("");
    setFooter("");
    setWordmark("VEXRA");
    setPublished(false);
    setFeatured(false);
    setSheets([]);
  }

  function editLookbook(lookbook: Lookbook) {
    setEditingId(lookbook.id);
    setTitle(lookbook.title);
    setSlug(lookbook.slug);
    setSubtitle(lookbook.subtitle);
    setLine(lookbook.line);
    setFooter(lookbook.footer);
    setWordmark(lookbook.wordmark);
    setPublished(lookbook.published);
    setFeatured(lookbook.featured);
    setSheets(lookbook.sheets.map((sheet) => ({
      id: sheet.id,
      title: sheet.title,
      detail: sheet.detail,
      code: sheet.code,
      imageUrl: sheet.imageUrl,
      imageAlt: sheet.imageAlt,
      position: sheet.position,
      productIds: sheet.products.map((link) => link.productId)
    })));
  }

  function addSheet() {
    setSheets((current) => {
      if (current.length >= 4) return current;
      return [...current, {
      title: `Look ${Math.min(current.length + 1, 4)}`,
      detail: "",
      code: `Look ${String(Math.min(current.length + 1, 4)).padStart(2, "0")}`,
      imageUrl: "",
      imageAlt: "",
      position: current.length,
      productIds: []
      }];
    });
  }

  function updateSheet(index: number, patch: Partial<Sheet>) {
    setSheets((current) => current.map((sheet, sheetIndex) => sheetIndex === index ? { ...sheet, ...patch } : sheet));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (published && sheets.length === 0) {
      setFeedback("Add at least one lookbook sheet before publishing.");
      return;
    }
    setBusy(true);
    setFeedback("");
    try {
      const payload = {
        title,
        slug,
        subtitle,
        line,
        footer,
        wordmark,
        tint: "#9a805b",
        paper: "#f3f7f9",
        background: "#171716",
        published,
        featured,
        startsAt: null,
        endsAt: null,
        sheets
      };
      const response = await fetch(editingId ? `/api/admin/lookbooks/${encodeURIComponent(editingId)}` : "/api/admin/lookbooks", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(data));
      window.localStorage.setItem("vexra-lookbook-version", String(Date.now()));
      setFeedback(editingId ? "Lookbook updated." : "Lookbook created.");
      reset();
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Unable to save the lookbook.");
    } finally {
      setBusy(false);
    }
  }

  async function removeLookbook(lookbook: Lookbook) {
    if (!window.confirm(`Delete the "${lookbook.title}" lookbook?`)) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/lookbooks/${encodeURIComponent(lookbook.id)}`, { method: "DELETE" });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(data));
      window.localStorage.setItem("vexra-lookbook-version", String(Date.now()));
      if (editingId === lookbook.id) reset();
      setFeedback("Lookbook deleted.");
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Unable to delete the lookbook.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-product-manager" aria-labelledby="admin-lookbook-title">
      <div className="eyebrow">Lookbook / editorial sheets</div>
      <h2 id="admin-lookbook-title">Lookbook management</h2>
      <form className="admin-product-form" onSubmit={submit} aria-busy={busy}>
        <label className="form-label">Lookbook title
          <input className="field" value={title} onChange={(event) => { setTitle(event.target.value); if (!editingId) setSlug(slugify(event.target.value)); }} required minLength={2} maxLength={120} />
        </label>
        <label className="form-label">Lookbook slug
          <input className="field" value={slug} onChange={(event) => setSlug(slugify(event.target.value))} required maxLength={140} />
        </label>
        <label className="form-label admin-product-wide">Subtitle
          <input className="field" value={subtitle} onChange={(event) => setSubtitle(event.target.value)} maxLength={280} />
        </label>
        <label className="form-label admin-product-wide">Cover line
          <input className="field" value={line} onChange={(event) => setLine(event.target.value)} maxLength={280} placeholder="Season · Designer" />
        </label>
        <label className="form-label">Footer
          <input className="field" value={footer} onChange={(event) => setFooter(event.target.value)} maxLength={160} />
        </label>
        <label className="form-label">Wordmark
          <input className="field" value={wordmark} onChange={(event) => setWordmark(event.target.value)} maxLength={40} />
        </label>
        <div className="admin-product-options admin-product-wide">
          <label><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> Published</label>
          <label><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} /> Featured</label>
        </div>
        <div className="admin-product-wide">
          <div className="admin-runway-look-heading">
            <h3>Sheets (maximum 4)</h3>
            <button className="text-link" type="button" disabled={sheets.length >= 4} onClick={addSheet}>Add sheet ↗</button>
          </div>
          {sheets.map((sheet, index) => (
            <article className="admin-runway-look" key={`${sheet.id ?? "new"}-${index}`}>
              <div className="admin-runway-look-grid">
                <label className="form-label">Sheet title
                  <input className="field" value={sheet.title} onChange={(event) => updateSheet(index, { title: event.target.value })} required maxLength={120} />
                </label>
                <label className="form-label">Sheet code
                  <input className="field" value={sheet.code} onChange={(event) => updateSheet(index, { code: event.target.value })} maxLength={40} />
                </label>
                <label className="form-label admin-product-wide">Sheet detail
                  <input className="field" value={sheet.detail} onChange={(event) => updateSheet(index, { detail: event.target.value })} maxLength={280} />
                </label>
                <label className="form-label admin-product-wide">Image URL
                  <input className="field" value={sheet.imageUrl} onChange={(event) => updateSheet(index, { imageUrl: event.target.value })} required maxLength={2000} placeholder="/uploads/look.jpg or HTTPS URL" />
                </label>
                <label className="form-label admin-product-wide">Image description
                  <input className="field" value={sheet.imageAlt} onChange={(event) => updateSheet(index, { imageAlt: event.target.value })} maxLength={160} />
                </label>
                <div className="admin-product-wide">
                  <AdminImageUploader
                    images={sheet.imageUrl ? [{ url: sheet.imageUrl, alt: sheet.imageAlt }] : []}
                    onChange={(images: AdminImage[]) => {
                      const image = images[0];
                      updateSheet(index, { imageUrl: image?.url ?? "", imageAlt: image?.alt ?? "" });
                    }}
                    label="Upload lookbook sheet"
                    maxImages={1}
                  />
                </div>
                <fieldset className="admin-product-wide admin-runway-products">
                  <legend>Shop / linked products</legend>
                  {products.filter((product) => product.published).map((product) => (
                    <label key={product.id}>
                      <input
                        type="checkbox"
                        checked={sheet.productIds.includes(product.id)}
                        onChange={(event) => updateSheet(index, {
                          productIds: event.target.checked
                            ? [...sheet.productIds, product.id]
                            : sheet.productIds.filter((productId) => productId !== product.id)
                        })}
                      />
                      {product.name}
                    </label>
                  ))}
                </fieldset>
              </div>
              <button className="text-link" type="button" onClick={() => setSheets((current) => current.filter((_, sheetIndex) => sheetIndex !== index))}>Remove sheet</button>
            </article>
          ))}
        </div>
        {feedback && <p className="admin-product-feedback admin-product-wide" role="status">{feedback}</p>}
        <div className="admin-product-options admin-product-wide">
          <button className="button" type="submit" disabled={busy}>{busy ? "Saving…" : editingId ? "Update lookbook" : "Create lookbook"} <span aria-hidden="true">↗</span></button>
          {editingId && <button className="text-link" type="button" onClick={reset}>Cancel editing</button>}
        </div>
      </form>
      {lookbooks.length > 0 && (
        <div className="admin-runway-list">
          {lookbooks.map((lookbook) => (
            <article className="admin-runway-row" key={lookbook.id}>
              <div>
                <h3>{lookbook.title}</h3>
                <p className="admin-field-hint">{lookbook.slug} · {lookbook.sheets.length} sheet{lookbook.sheets.length === 1 ? "" : "s"} · {lookbook.published ? "Published" : "Draft"}</p>
              </div>
              <div className="admin-product-options">
                <button className="text-link" type="button" onClick={() => editLookbook(lookbook)}>Edit</button>
                <button className="text-link" type="button" disabled={busy} onClick={() => void removeLookbook(lookbook)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
