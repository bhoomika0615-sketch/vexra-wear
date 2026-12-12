"use client";

import { useState, type ChangeEvent } from "react";

export type AdminImage = { url: string; alt: string };

function isAdminImage(value: unknown): value is AdminImage {
  return typeof value === "object" && value !== null &&
    "url" in value && typeof value.url === "string" &&
    "alt" in value && typeof value.alt === "string";
}

function messageFrom(value: unknown) {
  if (typeof value === "object" && value !== null && "error" in value && typeof value.error === "string") {
    return value.error;
  }
  return "The image request failed. Please try again.";
}

export function AdminImageUploader({
  images,
  onChange,
  label = "Images",
  maxImages = 8,
  persistedUrls = []
}: {
  images: AdminImage[];
  onChange: (images: AdminImage[]) => void;
  label?: string;
  maxImages?: number;
  persistedUrls?: string[];
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    setError("");

    if (files.length + images.length > maxImages) {
      setError(`A listing can have up to ${maxImages} image${maxImages === 1 ? "" : "s"}.`);
      return;
    }

    setBusy(true);
    try {
      let nextImages = [...images];
      for (const [index, file] of files.entries()) {
        const body = new FormData();
        body.set("file", file);
        const response = await fetch("/api/admin/uploads", { method: "POST", body });
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(messageFrom(data));
        if (typeof data !== "object" || data === null || !("image" in data) || !isAdminImage(data.image)) {
          throw new Error("The server returned an invalid image response.");
        }
        nextImages = [...nextImages, data.image];
        onChange(nextImages);
        if (index + 1 < files.length) setError(`Uploaded ${index + 1} of ${files.length} images…`);
      }
      setError("");
    } catch (uploadError) {
      console.error("[admin-image-uploader] Upload failed.", uploadError);
      setError(uploadError instanceof Error ? uploadError.message : "The image upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(image: AdminImage) {
    setError("");
    if (persistedUrls.includes(image.url)) {
      onChange(images.filter((item) => item.url !== image.url));
      return;
    }
    try {
      const response = await fetch("/api/admin/uploads", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: image.url })
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(data));
      onChange(images.filter((item) => item.url !== image.url));
    } catch (removeError) {
      console.error("[admin-image-uploader] Remove failed.", removeError);
      setError(removeError instanceof Error ? removeError.message : "The image could not be removed.");
    }
  }

  function setAlt(image: AdminImage, alt: string) {
    onChange(images.map((item) => item.url === image.url ? { ...item, alt } : item));
  }

  return (
    <div className="admin-image-uploader">
      <label className="form-label">
        {label} (JPEG, PNG, WebP; up to 5 MB each)
        <input
          className="field"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={busy || images.length >= maxImages}
          onChange={upload}
        />
      </label>
      <span className="admin-field-hint">Choose files from your device. Images are uploaded securely and never require a URL.</span>
      {busy && <p className="admin-product-feedback" role="status">Uploading images…</p>}
      {images.length > 0 && (
        <div className="admin-image-grid">
          {images.map((image) => (
            <article className="admin-image-item" key={image.url}>
              {/* Uploaded images are validated as raster formats by the server. */}
              <img src={image.url} alt="" />
              <label className="form-label">
                Image description
                <input className="field" value={image.alt} maxLength={160} onChange={(event) => setAlt(image, event.target.value)} />
              </label>
              <button className="text-link admin-image-remove" type="button" disabled={busy} onClick={() => void remove(image)}>
                Remove image
              </button>
            </article>
          ))}
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
