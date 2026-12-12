"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type PromotionRow = { id: string; title: string; published: boolean; href: string };

export function AdminPromotionList({ promotions }: { promotions: PromotionRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function toggle(promotion: PromotionRow) {
    setBusyId(promotion.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/promotions/${encodeURIComponent(promotion.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !promotion.published })
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string"
          ? data.error
          : "Unable to update this campaign.";
        throw new Error(message);
      }
      router.refresh();
    } catch (requestError) {
      console.error("[admin-promotion-list] Update failed.", requestError);
      setError(requestError instanceof Error ? requestError.message : "Unable to update this campaign.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="admin-product-manager" aria-labelledby="admin-campaigns-title">
      <div className="eyebrow">Campaigns / status</div>
      <h2 id="admin-campaigns-title">Published campaigns</h2>
      {promotions.length ? (
        <ul className="admin-campaign-list">
          {promotions.map((promotion) => (
            <li key={promotion.id}>
              <span><strong>{promotion.title}</strong><small>{promotion.published ? "Published" : "Draft"} · {promotion.href}</small></span>
              <button className="button button-secondary" type="button" disabled={busyId === promotion.id} onClick={() => void toggle(promotion)}>
                {busyId === promotion.id ? "Saving…" : promotion.published ? "Unpublish" : "Publish"}
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="admin-note">No campaigns created yet.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
  );
}
