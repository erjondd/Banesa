"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { property } from "@/data/property";

const links = [
  { label: "The residence", href: "#overview" },
  { label: "The apartment", href: "#apartment" },
  { label: "The location", href: "#location" },
  { label: "Contact", href: "#contact" },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <nav className="nav-shell" aria-label="Main navigation">
        <a
          className="brand"
          href="#overview"
          aria-label={`${property.name} home`}
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-mark" aria-hidden="true">g.</span>
          <span className="brand-name">GJAKOVA <span>RESIDENCE</span></span>
        </a>
        <div className={`nav-links${menuOpen ? " nav-links--open" : ""}`}>
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
              {link.label}
            </a>
          ))}
          <a className="nav-contact-mobile" href="#contact" onClick={() => setMenuOpen(false)}>
            Enquire <span aria-hidden="true">↗</span>
          </a>
        </div>
        <a className="nav-cta" href="#contact">Enquire <span aria-hidden="true">↗</span></a>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </nav>
    </header>
  );
}
