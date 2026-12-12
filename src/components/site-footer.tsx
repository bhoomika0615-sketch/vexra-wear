import Link from "next/link";
import Image from "next/image";
export function SiteFooter() {
  return <footer className="footer"><div className="container">
    <div className="footer-top">
      <div className="footer-brand">
        <Link href="/" className="footer-logo-link" aria-label="VEXRA Streetwear home">
          <Image className="brand-logo" src="/vexra-logo.jpeg" alt="VEXRA Streetwear Clothing" width={965} height={370} />
        </Link>
        <p>VEXRA streetwear and clothing in Lonavala.</p>
        <div className="footer-contact">
          <a href="tel:+918669123797">+91 86691 23797</a>
          <a href="https://www.google.com/maps/dir/?api=1&amp;destination=VEXRA+Streetwear+Clothing%2C+Bakar+Ali+%26+Sons+Lane%2C+Lonavala%2C+Maharashtra+410401" target="_blank" rel="noopener noreferrer">Get directions</a>
        </div>
      </div>
      <nav className="footer-links" aria-label="Footer navigation"><Link href="/shop">Shop</Link><Link href="/journal">Journal</Link><Link href="/account">Account</Link><Link href="/admin/login">Admin</Link></nav>
    </div>
    <div className="footer-legal">© 2026 VEXRA STREETWEAR. ALL RIGHTS RESERVED.</div>
  </div></footer>;
}