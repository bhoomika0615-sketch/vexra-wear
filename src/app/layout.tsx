import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ScrollProgress } from "@/components/scroll-progress";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: {
    default: "ATELIER NOIR — Modern Menswear",
    template: "%s — ATELIER NOIR"
  },
  description: "Discover considered modern menswear, architectural silhouettes, new arrivals, and sale pieces from Atelier Noir.",
  applicationName: "Atelier Noir",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Atelier Noir",
    title: "ATELIER NOIR — Modern Menswear",
    description: "A study in contemporary form, texture and individuality.",
    images: [{ url: "/atelier-noir-campaign.webp", width: 1200, height: 630, alt: "Atelier Noir modern menswear campaign" }]
  },
  twitter: {
    card: "summary_large_image",
    title: "ATELIER NOIR — Modern Menswear",
    description: "Considered materials, deliberate proportions, and pieces designed to earn their place.",
    images: ["/atelier-noir-campaign.webp"]
  },
  robots: { index: true, follow: true }
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ScrollProgress />
        <a href="#main-content" className="skip-link">Skip to content</a>
        <div className="site-shell">
          <SiteHeader />
          <div id="main-content" tabIndex={-1}>{children}</div>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}