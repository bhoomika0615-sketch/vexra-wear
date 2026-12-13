"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminImageUploader, type AdminImage } from "@/components/admin-image-uploader";

type ProductOption = { id: string; name: string; slug: string; published: boolean };
type Look = {
  id?: string;
  title: string;
  description: string;
  mediaUrl: string;
  mediaType: string;
  mediaAlt: string;
  position: number;
  productIds: string[];
};
type Collection = {
  id: string;
  name: string;
  slug: string;
  description: string;
  season: string;
  designer: string;
  startsAt: string | null;
  endsAt: string | null;
  published: boolean;
  featured: boolean;
  looks: Array<{
    id: string;
    title: string;
    description: string;
    mediaUrl: string;
    mediaType: string;
    mediaAlt: string;
    position: number;
    products: Array<{ productId: string }>;
  }>;
};

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function messageFrom(value: unknown) {
  if (typeof value === "object" && value !== null && "error" in value && typeof value.error === "string") return value.error;
  return "Unable to save the runway collection.";
}

export function AdminRunwayManager({ collections, products }: { collections: Collection[]; products: ProductOption[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [season, setSeason] = useState("");
  const [designer, setDesigner] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [published, setPublished] = useState(false);
  const [featured, setFeatured] = useState(false);
  const [looks, setLooks] = useState<Look[]>([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  function reset() {
    setEditingId("");
    setName("");
    setSlug("");
    setDescription("");
    setSeason("");
    setDesigner("");
    setStartsAt("");
    setEndsAt("");
    setPublished(false);
    setFeatured(false);
    setLooks([]);
  }

  function editCollection(collection: Collection) {
    setEditingId(collection.id);
    setName(collection.name);
    setSlug(collection.slug);
    setDescription(collection.description);
    setSeason(collection.season);
    setDesigner(collection.designer);
    setStartsAt(collection.startsAt ? collection.startsAt.slice(0, 16) : "");
    setEndsAt(collection.endsAt ? collection.endsAt.slice(0, 16) : "");
    setPublished(collection.published);
    setFeatured(collection.featured);
    setLooks(collection.looks.map((look) => ({
      id: look.id,
      title: look.title,
      description: look.description,
      mediaUrl: look.mediaUrl,
      mediaType: look.mediaType === "VIDEO" ? "VIDEO" : "IMAGE",
      mediaAlt: look.mediaAlt,
      position: look.position,
      productIds: look.products.map((link) => link.productId)
    })));
  }

  function addLook() {
    setLooks((current) => [...current, {
      title: `Look ${current.length + 1}`,
      description: "",
      mediaUrl: "",
      mediaType: "IMAGE",
      mediaAlt: "",
      position: current.length,
      productIds: []
    }]);
  }

  function updateLook(index: number, patch: Partial<Look>) {
    setLooks((current) => current.map((look, lookIndex) => lookIndex === index ? { ...look, ...patch } : look));
  }

  async function submit(event: FormEvent) {
      event.preventDefault();
      if (busy) return;
      if (published && looks.length === 0) {
        setFeedback("Add at least one runway look before publishing.");
        return;
      }
      setBusy(true);
      setFeedback("");
      try {
        const payload = {
          name,
          slug,
          description,
          season,
          designer,
          startsAt: startsAt ? new Date(startsAt).toISOString() : null,
          endsAt: endsAt ? new Date(endsAt).toISOString() : null,
          published,
          featured,
          looks
        };
        const response = await fetch(editingId ? `/api/admin/runway/${encodeURIComponent(editingId)}` : "/api/admin/runway", {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(messageFrom(data));
        setFeedback(editingId ? "Runway collection updated." : "Runway collection created.");
        window.localStorage.setItem("vexra-runway-version", String(Date.now()));
        reset();
        router.refresh();
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : "Unable to save the runway collection.");
      } finally {
        setBusy(false);
      }
    }

    async function removeCollection(collection: Collection) {
      if (!window.confirm(`Delete the "${collection.name}" runway collection?`)) return;
      setBusy(true);
      setFeedback("");
      try {
        const response = await fetch(`/api/admin/runway/${encodeURIComponent(collection.id)}`, { method: "DELETE" });
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(messageFrom(data));
        if (editingId === collection.id) reset();
        setFeedback("Runway collection deleted.");
        router.refresh();
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : "Unable to delete the runway collection.");
      } finally {
        setBusy(false);
      }
    }

    return (
      <section className="admin-product-manager" aria-labelledby="admin-runway-title">
        <div className="eyebrow">Runway / collections and looks</div>
        <h2 id="admin-runway-title">Runway management</h2>
        <form className="admin-product-form" onSubmit={submit} aria-busy={busy}>
          <label className="form-label">
            Collection name
            <input className="field" value={name} onChange={(event) => { setName(event.target.value); if (!editingId) setSlug(slugify(event.target.value)); }} required minLength={2} maxLength={120} />
          </label>
          <label className="form-label">
            Collection slug
            <input className="field" value={slug} onChange={(event) => setSlug(slugify(event.target.value))} required maxLength={140} />
          </label>
          <label className="form-label">
            Season
            <input className="field" value={season} onChange={(event) => setSeason(event.target.value)} maxLength={80} placeholder="Autumn / Winter 2026" />
          </label>
          <label className="form-label">
            Designer
            <input className="field" value={designer} onChange={(event) => setDesigner(event.target.value)} maxLength={120} />
          </label>
          <label className="form-label admin-product-wide">
            Description
            <textarea className="field" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={3000} rows={3} />
          </label>
          <label className="form-label">
            Starts at
            <input className="field" type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
          </label>
          <label className="form-label">
            Ends at
            <input className="field" type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} />
          </label>
          <div className="admin-product-options admin-product-wide">
            <label><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> Published</label>
            <label><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} /> Featured</label>
          </div>

          <div className="admin-product-wide">
            <div className="admin-runway-look-heading">
              <h3>Looks</h3>
              <button className="text-link" type="button" onClick={addLook}>Add look ↗</button>
            </div>
            {looks.map((look, index) => (
              <article className="admin-runway-look" key={`${look.id ?? "new"}-${index}`}>
                <div className="admin-runway-look-grid">
                  <label className="form-label">
                    Look title
                    <input className="field" value={look.title} onChange={(event) => updateLook(index, { title: event.target.value })} required maxLength={120} />
                  </label>
                  <label className="form-label">
                    Display order
                    <input className="field" type="number" min="0" max="1000" value={look.position} onChange={(event) => updateLook(index, { position: Number(event.target.value) })} />
                  </label>
                  <label className="form-label admin-product-wide">
                    Look description
                    <textarea className="field" value={look.description} onChange={(event) => updateLook(index, { description: event.target.value })} maxLength={2000} rows={2} />
                  </label>
                  <label className="form-label">
                    Media type
                    <select className="field" value={look.mediaType} onChange={(event) => updateLook(index, { mediaType: event.target.value === "VIDEO" ? "VIDEO" : "IMAGE" })}>
                      <option value="IMAGE">Image</option>
                      <option value="VIDEO">Video</option>
                    </select>
                  </label>
                  <label className="form-label">
                    Media URL
                    <input className="field" value={look.mediaUrl} onChange={(event) => updateLook(index, { mediaUrl: event.target.value })} placeholder="/uploads/look.jpg or HTTPS URL" required maxLength={2000} />
                  </label>
                  <label className="form-label admin-product-wide">
                    Media description
                    <input className="field" value={look.mediaAlt} onChange={(event) => updateLook(index, { mediaAlt: event.target.value })} maxLength={160} />
                  </label>
                  <div className="admin-product-wide">
                    <AdminImageUploader
                      images={look.mediaUrl ? [{ url: look.mediaUrl, alt: look.mediaAlt }] : []}
                      onChange={(images: AdminImage[]) => {
                        const image = images[0];
                        updateLook(index, { mediaUrl: image?.url ?? "", mediaType: "IMAGE", mediaAlt: image?.alt ?? "" });
                      }}
                      label="Upload runway media"
                      maxImages={1}
                    />
                  </div>
                  <fieldset className="admin-product-wide admin-runway-products">
                    <legend>Shop this look</legend>
                    {products.filter((product) => product.published).map((product) => (
                      <label key={product.id}>
                        <input
                          type="checkbox"
                          checked={look.productIds.includes(product.id)}
                          onChange={(event) => updateLook(index, {
                            productIds: event.target.checked
                              ? [...look.productIds, product.id]
                              : look.productIds.filter((productId) => productId !== product.id)
                          })}
                        />
                        {product.name}
                      </label>
                    ))}
                  </fieldset>
                </div>
                <button className="text-link" type="button" onClick={() => setLooks((current) => current.filter((_, lookIndex) => lookIndex !== index))}>Remove look</button>
              </article>
            ))}
          </div>
          {feedback && <p className="admin-product-feedback admin-product-wide" role="status">{feedback}</p>}
          <div className="admin-product-options admin-product-wide">
            <button className="button" type="submit" disabled={busy}>{busy ? "Saving…" : editingId ? "Update runway" : "Create runway"} <span aria-hidden="true">↗</span></button>
            {editingId && <button className="text-link" type="button" onClick={reset}>Cancel editing</button>}
          </div>
        </form>

        {collections.length > 0 && (
          <div className="admin-runway-list">
            {collections.map((collection) => (
              <article className="admin-runway-row" key={collection.id}>
                <div>
                  <h3>{collection.name}</h3>
                  <p className="admin-field-hint">{collection.slug} · {collection.looks.length} look{collection.looks.length === 1 ? "" : "s"} · {collection.published ? "Published" : "Draft"}</p>
                </div>
                <div className="admin-product-options">
                  <button className="text-link" type="button" onClick={() => editCollection(collection)}>Edit</button>
                  <button className="text-link" type="button" disabled={busy} onClick={() => void removeCollection(collection)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    );
  }
