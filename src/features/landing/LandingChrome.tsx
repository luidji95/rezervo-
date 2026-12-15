"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

// Header and footer shared by the landing page and its public subpages.
// On the landing page the section links stay plain hashes so LandingStory can move
// to the matching slide; a subpage (home = "/") links back to the landing page.
export const ROADMAP_PATH = "/razvoj-proizvoda";

const NAV_SECTIONS = [
  { hash: "#features", label: "Funkcionalnosti" },
  { hash: "#product", label: "Kako izgleda" },
  { hash: "#pricing", label: "Paketi" },
  { hash: "#faq", label: "Česta pitanja" },
];

export function Brand() {
  return <span className="landing-brand"><span>R</span>Rezervo</span>;
}

export function LandingNav({ home = "" }: { home?: "" | "/" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);
  return <nav className="landing-nav"><div className="landing-shell landing-nav__inner">
    <a href={home ? "/" : "#top"} aria-label="Rezervo početna"><Brand /></a>
    <button className="landing-nav__toggle" type="button" onClick={() => setMenuOpen((value) => !value)} aria-label="Otvori navigaciju" aria-expanded={menuOpen}>{menuOpen ? <X /> : <Menu />}</button>
    <div className={`landing-nav__links ${menuOpen ? "is-open" : ""}`}>
      {NAV_SECTIONS.map((item) => <a key={item.hash} href={`${home}${item.hash}`} onClick={close}>{item.label}</a>)}
      <Link href="/auth/login">Prijavi se</Link>
      <Link className="landing-button landing-button--small" href="/auth/register?next=%2Fonboarding">Započni besplatno</Link>
    </div>
  </div></nav>;
}

export function LandingFooter({ home = "" }: { home?: "" | "/" }) {
  return <footer className="landing-footer"><div className="landing-shell"><div><Brand /><p>Moderna platforma za upravljanje salonima.</p></div><div><Link href="/auth/login">Login</Link><Link href="/auth/register">Registracija</Link><a href={`${home}#features`}>Funkcionalnosti</a><Link href={ROADMAP_PATH}>Razvoj proizvoda</Link><a href={`${home}#faq`}>Česta pitanja</a></div></div><div className="landing-shell landing-footer__bottom">© {new Date().getFullYear()} Rezervo. Sva prava zadržana.</div></footer>;
}
