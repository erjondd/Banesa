import { ArrowUpRight } from "lucide-react";
import { property } from "@/data/property";

export function Footer() {
  return (
    <footer className="site-footer">
      <a className="brand brand--footer" href="#overview">
        <span className="brand-mark" aria-hidden="true">g.</span>
        <span className="brand-name">GJAKOVA <span>RESIDENCE</span></span>
      </a>
      <p>A considered home in {property.location}</p>
      <a href="#overview" className="back-to-top">Back to top <ArrowUpRight size={14} /></a>
      <span className="footer-note">Property information subject to confirmation.</span>
    </footer>
  );
}
