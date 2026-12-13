import type { Metadata } from "next";
import { RunwayLookbook } from "@/components/runway-lookbook";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Lookbook",
  description: "Open the latest VEXRA runway lookbook.",
  alternates: { canonical: "/lookbook" }
};

export default function LookbookPage() {
  return (
    <main className="container section lookbook-page">
      <div className="lookbook-heading">
        <div className="eyebrow">VEXRA / Editorial archive</div>
        <h1 className="section-title">The lookbook<span className="title-period">.</span></h1>
      </div>
      <RunwayLookbook />
    </main>
  );
}
