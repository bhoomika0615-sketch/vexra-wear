"use client";

import { useEffect, useState } from "react";
import {
  FrostedFolderLookbook,
  type FolderSheet
} from "@/components/ui/frosted-folder-lookbook";

type LookbookSheet = {
  id: string;
  title: string;
  detail: string;
  code: string;
  image: string;
  alt: string;
  position: number;
  products: Array<{ name: string; slug: string }>;
};

type LookbookData = {
  lookbook: {
    title: string;
    subtitle: string;
    line: string;
    footer: string;
    wordmark: string;
    tint: string;
    paper: string;
    background: string;
  } | null;
  sheets: LookbookSheet[];
};

export function RunwayLookbook() {
  const [data, setData] = useState<LookbookData | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      fetch(`/api/lookbooks?ts=${Date.now()}`, { cache: "no-store" })
        .then(async (response) => {
          const payload = await response.json().catch(() => null);
          if (!response.ok) throw new Error(payload?.error || "Unable to load the lookbook.");
          if (active) setData(payload as LookbookData);
        })
        .catch((error) => {
          console.error("[lookbook]", error);
          if (active) setData({ lookbook: null, sheets: [] });
        });
    };
    load();
    const interval = window.setInterval(load, 10_000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("storage", handleVisibility);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("storage", handleVisibility);
    };
  }, []);

  const lookbook = data?.lookbook;
  const sheets: FolderSheet[] = (data?.sheets ?? [])
    .filter((sheet) => sheet.image)
    .slice(0, 4)
    .map((sheet, index) => ({
      image: sheet.image,
      alt: sheet.alt || sheet.title,
      code: sheet.code || `Look ${String(index + 1).padStart(2, "0")}`,
      title: sheet.title,
      detail: sheet.detail || (sheet.products.map((product) => product.name).join(" · ") || "VEXRA look")
    }));

  if (data === null) {
    return (
      <div className="runway-lookbook-loading" role="status" aria-live="polite">
        Loading the current lookbook…
      </div>
    );
  }

  if (!lookbook || sheets.length === 0) return null;

  return (
    <FrostedFolderLookbook
      title={lookbook.title}
      subtitle={lookbook.subtitle || "Capsule wardrobe lookbook"}
      line={lookbook.line || "VEXRA · Lookbook"}
      footer={lookbook.footer || "VEXRA archive"}
      wordmark={lookbook.wordmark || "VEXRA"}
      sheets={sheets}
      openLabel="Open lookbook"
      closeLabel="Close lookbook"
      tint={lookbook.tint}
      paper={lookbook.paper}
      background={lookbook.background}
      height="720px"
      className="vexra-runway-lookbook"
    />
  );
}
