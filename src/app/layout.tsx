import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ScrollProgress } from "@/components/scroll-progress";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: {
    default: "VEXRA Streetwear — Lonavala",
    template: "%s — VEXRA Streetwear"
  },
  description: "Discover VEXRA streetwear in Lonavala. Shop new arrivals, explore the collection, and find store directions.",
  applicationName: "VEXRA Streetwear",
  openGraph: {
    type: "website",
    siteName: "VEXRA Streetwear",
    title: "VEXRA Streetwear — Lonavala",
    description: "Discover VEXRA streetwear in Lonavala. Shop new arrivals and explore the collection.",
    images: [{ url: "/vexra-logo.jpeg", width: 965, height: 370, alt: "VEXRA Streetwear Clothing" }]
  },
  twitter: {
    card: "summary",
    title: "VEXRA Streetwear — Lonavala",
    description: "Discover VEXRA streetwear in Lonavala.",
    images: ["/vexra-logo.jpeg"]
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