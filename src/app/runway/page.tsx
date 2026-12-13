import type { Metadata } from "next";
import { RunwayBrowser } from "@/components/runway-browser";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Runway",
  description: "Explore the latest VEXRA runway collection.",
  alternates: { canonical: "/runway" }
};

export default function RunwayPage() {
  return (
    <main className="container section runway-page">
      <RunwayBrowser />
    </main>
  );
}
