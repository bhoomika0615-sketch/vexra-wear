"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminImageUploader, type AdminImage } from "@/components/admin-image-uploader";

function messageFrom(value: unknown) {
  if (typeof value === "object" && value !== null && "error" in value && typeof value.error === "string") {
    return value.error;
  }
  return "Unable to save this campaign. Please try again.";
}

export function AdminPromotionForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [href, setHref] = useState("/shop?collection=sale");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [images, setImages] = useState<AdminImage[]>([]);
  const [published, setPublished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setFeedback("");
    if (images.length !== 1) {
      setError("Upload one campaign image before saving.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/admin/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          href,
          startsAt: startsAt ? new Date(startsAt).toISOString() : null,
          endsAt: endsAt ? new Date(endsAt).toISOString() : null,
          imageUrl: images[0].url,
          imageAlt: images[0].alt || title,
          published
        })
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(data));
      setTitle("");
      setDescription("");
      setHref("/shop?collection=sale");
      setStartsAt("");
      setEndsAt("");
      setImages([]);
      setPublished(false);
      setFeedback(published ? "Campaign published." : "Campaign draft saved.");
      router.refresh();
    } catch (requestError) {
      console.error("[admin-promotion-form] Save failed.", requestError);
      setError(requestError instanceof Error ? requestError.message : "Unable to save this campaign.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-product-manager" aria-labelledby="admin-campaign-title">
      <div className="eyebrow">Marketing / storefront campaigns</div>
      <h2 id="admin-campaign-title">Create a campaign</h2>
      <form className="admin-product-form" onSubmit={submit} aria-busy={busy}>
        <label className="form-label">Campaign title
          <input className="field" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={2} maxLength={120} />
        </label>
        <label className="form-label">Destination (site path)
          <input className="field" value={href} onChange={(event) => setHref(event.target.value)} required maxLength={500} placeholder="/shop?collection=sale" />
        </label>
        <label className="form-label admin-product-wide">Campaign message
          <textarea className="field" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={280} rows={2} />
        </label>
        <label className="form-label">Starts at (optional)
          <input className="field" type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
        </label>
        <label className="form-label">Ends at (optional)
          <input className="field" type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} />
        </label>
        <div className="admin-product-wide">
          <AdminImageUploader images={images} onChange={setImages} label="Campaign image" maxImages={1} />
        </div>
        <div className="admin-product-options admin-product-wide">
          <label><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> Publish campaign</label>
        </div>
        {error && <p className="form-error admin-product-wide" role="alert">{error}</p>}
        {feedback && <p className="admin-product-feedback admin-product-wide" role="status">{feedback}</p>}
        <button className="button admin-product-submit admin-product-wide" type="submit" disabled={busy}>
          {busy ? "Saving campaign…" : published ? "Publish campaign" : "Save campaign draft"}
        </button>
      </form>
    </section>
  );
}
