import type { Metadata } from "next";
import { RailRackSection } from "@/components/rail-rack-section";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Rail rack",
  description: "Browse the live VEXRA rail rack.",
  alternates: { canonical: "/rail-rack" }
};

export default function RailRackPage() {
  return (
    <main className="container section rail-rack-page">
      <RailRackSection />
    </main>
  );
}
