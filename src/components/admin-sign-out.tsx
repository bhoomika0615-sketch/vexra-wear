"use client";

import { useState } from "react";

export function AdminSignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to sign out. Please try again.");
      window.location.assign("/admin/login");
    } catch (requestError) {
      console.error("[admin-sign-out] Sign out failed.", requestError);
      setError(requestError instanceof Error ? requestError.message : "Unable to sign out.");
      setBusy(false);
    }
  }

  return (
    <div className="admin-sign-out">
      <button className="button button-secondary" type="button" onClick={() => void signOut()} disabled={busy}>
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
