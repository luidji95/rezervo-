"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ArrowRight, Check } from "lucide-react";

// Final slide: the sign-up call to action, a decorative orbit ellipse and the three setup steps.
// Trial wording repeats only what the Paketi section states (TRIAL_OFFER_NOTICE): 3 months of Pro, no card.

const STEPS = [
  { title: "Napravite nalog", text: "Unesite naziv salona i kontakt." },
  { title: "Dodajte usluge i tim", text: "Cene, trajanje, zaposleni i radno vreme." },
  { title: "Podelite link", text: "Na Instagramu, sajtu ili u poruci." },
];

// The ellipse as a path, so the glowing dots can travel along it.
const ELLIPSE = { cx: 500, cy: 190, rx: 488, ry: 176 };
const ELLIPSE_PATH = `M ${ELLIPSE.cx - ELLIPSE.rx} ${ELLIPSE.cy} a ${ELLIPSE.rx} ${ELLIPSE.ry} 0 1 0 ${ELLIPSE.rx * 2} 0 a ${ELLIPSE.rx} ${ELLIPSE.ry} 0 1 0 ${-ELLIPSE.rx * 2} 0`;
const ORBIT_SECONDS = 14;
const DOTS = [0, 1, 2];

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function FinalCta() {
  const section = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const reduced = useSyncExternalStore(subscribeToReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => true);

  // The step line is drawn again every time the slide comes into view.
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.5 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <section className={`landing-final${visible ? " is-visible" : ""}`} id="contact" tabIndex={-1} ref={section}><div className="landing-shell">
    <div className="landing-final__hero">
      <svg className="landing-final__ellipse" viewBox="0 0 1000 380" preserveAspectRatio="none" aria-hidden="true">
        <ellipse {...ELLIPSE} vectorEffect="non-scaling-stroke" />
        {DOTS.map((index) => reduced
          ? <circle key={index} r="4" cx={Math.round(ELLIPSE.cx + ELLIPSE.rx * Math.cos(index * 2.1 + .4))} cy={Math.round(ELLIPSE.cy + ELLIPSE.ry * Math.sin(index * 2.1 + .4))} />
          : <circle key={index} r="4"><animateMotion path={ELLIPSE_PATH} dur={`${ORBIT_SECONDS}s`} begin={`${-index * ORBIT_SECONDS / DOTS.length}s`} repeatCount="indefinite" /></circle>)}
      </svg>
      <div className="landing-final__copy">
        <span className="landing-final__eyebrow">Spremni ste?</span>
        <h2><span>Neka vaš salon radi lakše</span> <em>od sutra.</em></h2>
        <p>Podešavanje traje nekoliko minuta. Mi smo tu ako zapne.</p>
        <div className="landing-final__actions">
          <Link className="landing-button landing-final__primary" href="/auth/register?next=%2Fonboarding">Započni besplatno <ArrowRight size={18} aria-hidden="true" /></Link>
          <Link className="landing-button landing-button--secondary" href="/auth/login">Prijavi se</Link>
        </div>
        <ul className="landing-final__trust">
          {["Bez instalacije", "Radi na svim uređajima", "Bez kartice", "Pro 3 meseca besplatno"].map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}
        </ul>
      </div>
    </div>
    <div className="landing-final__steps">
      <svg className="landing-final__line landing-final__line--row" viewBox="0 0 600 2" preserveAspectRatio="none" aria-hidden="true"><line x1="100" y1="1" x2="500" y2="1" pathLength={1} /></svg>
      <svg className="landing-final__line landing-final__line--column" viewBox="0 0 2 300" preserveAspectRatio="none" aria-hidden="true"><line x1="1" y1="0" x2="1" y2="300" pathLength={1} /></svg>
      <ol>{STEPS.map((step, index) => <li key={step.title} style={{ "--step-delay": `${index * .5}s` } as CSSProperties}>
        <b aria-hidden="true">{index + 1}</b>
        <div><strong>{step.title}</strong><span>{step.text}</span></div>
      </li>)}</ol>
    </div>
  </div></section>;
}
