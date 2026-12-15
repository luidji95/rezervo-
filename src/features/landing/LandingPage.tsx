"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  CalendarCheck,
  CalendarDays,
  CalendarX2,
  Check,
  ChevronDown,
  Contact,
  Lightbulb,
  Link2,
  Mail,
  Menu,
  MessageSquareText,
  Play,
  Sparkles,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useAuthorization } from "@/context/AuthorizationContext";
import { PricingCards } from "@/features/pricing/components/PricingCards";
import type { PublicPlan } from "@/features/pricing/types";
import { SUPPORT_MAILTO } from "@/features/billing/services/supportContact";
import { FAQ_ITEMS } from "./faqItems";
import { LandingStory } from "./LandingStory";

type FeatureId = "appointments" | "clients" | "team" | "statistics";

const features: Array<{
  id: FeatureId;
  icon: typeof CalendarDays;
  title: string;
  description: string;
  showcaseDescription: string;
  bullets: [string, string, string];
  mediaSrc: string;
  posterSrc: string;
}> = [
  {
    id: "appointments",
    icon: CalendarDays,
    title: "Upravljanje terminima",
    description: "Kalendar, rezervacije i raspored zaposlenih na jednom mestu.",
    showcaseDescription: "Od dnevnog pregleda do promene termina — ceo raspored salona ostaje jasan i ažuran.",
    bullets: ["Pregled termina po danu i zaposlenom", "Promena statusa bez napuštanja kalendara", "Otkazivanje i pomeranje termina"],
    mediaSrc: "/landing/videos/calendar-showcase.mp4",
    posterSrc: "/landing/calendar.webp",
  },
  {
    id: "clients",
    icon: UserRound,
    title: "CRM klijenata",
    description: "Istorija dolazaka, omiljene usluge i odnos sa svakim klijentom.",
    showcaseDescription: "Sve što tim treba da zna o klijentu nalazi se u jednom preglednom profilu.",
    bullets: ["Kompletna istorija dolazaka", "Omiljene i najčešće usluge", "Jasan pregled odnosa sa klijentom"],
    mediaSrc: "/landing/videos/clients-showcase.mp4",
    posterSrc: "/landing/clients.webp",
  },
  {
    id: "team",
    icon: UsersRound,
    title: "Upravljanje timom",
    description: "Posebni nalozi, jasne dozvole i pregled celog tima.",
    showcaseDescription: "Organizujte zaposlene i pristup aplikaciji bez deljenja naloga ili komplikovanih podešavanja.",
    bullets: ["Profili zaposlenih i njihove usluge", "Owner i Employee nalozi i dozvole", "Pregled tima i dostupnosti"],
    mediaSrc: "/landing/videos/team-showcase.mp4",
    posterSrc: "/landing/team.webp",
  },
  {
    id: "statistics",
    icon: BarChart3,
    title: "Statistika",
    description: "Pregled poslovanja kroz jasne grafikone i KPI pokazatelje.",
    showcaseDescription: "Pratite najvažnije rezultate salona bez tabela i ručnog računanja.",
    bullets: ["Najvažniji KPI pokazatelji", "Grafikoni trendova i izvora rezervacija", "Pregled učinka usluga i tima"],
    mediaSrc: "/landing/videos/statistics-showcase.mp4",
    posterSrc: "/landing/statistics.webp",
  },
];

// Kartice "Zašto Rezervo" opisuju samo ono što proizvod danas radi; AI recepcionista je jasno označen kao buduća funkcija.
const whyCards: Array<{ icon: typeof CalendarDays; title: string; text: string; note?: string; soon?: true }> = [
  { icon: CalendarCheck, title: "Online zakazivanje", text: "Klijent preko vašeg linka bira uslugu, zaposlenog i slobodan termin." },
  { icon: CalendarDays, title: "Pregledan kalendar", text: "Raspored celog tima, detalji termina i pomeranje rezervacija na jednom mestu." },
  { icon: Contact, title: "Kartoni klijenata", text: "Kontakt, istorija poseta i napomene uz termine, pregledno za ceo tim." },
  { icon: MessageSquareText, title: "SMS obaveštenja", text: "Klijent dobija SMS potvrdu odmah nakon rezervacije i podsetnik pre dolaska na termin." },
  { icon: CalendarX2, title: "Jednostavno otkazivanje", text: "Posle rezervacije klijent dobija privatni link i može sam da otkaže termin najkasnije dva sata pre početka." },
  { icon: Bot, title: "AI recepcionista", text: "Radimo na pomoćniku koji će odgovarati na česta pitanja klijenata i pomagati pri zakazivanju.", soon: true },
];

const flowSteps = [
  { title: "Napravite nalog", text: "Unesite naziv salona, kontakt i adresu." },
  { title: "Podesite ponudu", text: "Dodajte usluge sa cenom i trajanjem, zaposlene i radno vreme." },
  { title: "Podelite link", text: "Link za zakazivanje stavite na Instagram, sajt ili pošaljite u poruci." },
  { title: "Primite rezervaciju", text: "Klijent bira slobodan termin, a rezervacija se odmah pojavljuje u kalendaru." },
];

const productScreens = [
  { id: "dashboard", title: "Dashboard", subtitle: "Dnevni pregled salona", src: "/landing/dashboard.webp", videoSrc: "/landing/videos/dashboard-showcase.mp4" },
  { id: "calendar", title: "Kalendar", subtitle: "Raspored termina i tima", src: "/landing/calendar.webp", videoSrc: "/landing/videos/calendar-showcase.mp4" },
  { id: "clients", title: "Klijenti", subtitle: "CRM i istorija dolazaka", src: "/landing/clients.webp", videoSrc: "/landing/videos/clients-showcase.mp4" },
  { id: "team", title: "Tim", subtitle: "Zaposleni, nalozi i dozvole", src: "/landing/team.webp", videoSrc: "/landing/videos/team-showcase.mp4" },
  { id: "statistics", title: "Statistika", subtitle: "Trendovi i poslovni pokazatelji", src: "/landing/statistics.webp", videoSrc: "/landing/videos/statistics-showcase.mp4" },
];

const availableToday = [
  { title: "Kalendar i tim", text: "Termini, zaposleni, radno vreme i dozvole." },
  { title: "Usluge i klijenti", text: "Ponuda salona i kartoni klijenata." },
  { title: "Javno zakazivanje i otkazivanje", text: "Link za klijente i otkazivanje preko privatnog linka." },
];

const SUGGESTION_MAILTO = `${SUPPORT_MAILTO}?subject=${encodeURIComponent("Predlog za Rezervo")}`;

// Mali ilustrativni prikazi koraka; sadrže samo primer podataka, bez rezultata ili statistike.
function FlowMock({ index }: { index: number }) {
  if (index === 0) return <div className="landing-mock" aria-hidden="true">
    <div className="landing-mock__field"><small>Naziv salona</small><span>Vaš salon</span></div>
    <div className="landing-mock__field"><small>Telefon</small><span className="landing-mock__line" /></div>
    <div className="landing-mock__field"><small>Adresa</small><span className="landing-mock__line landing-mock__line--short" /></div>
  </div>;
  if (index === 1) return <div className="landing-mock" aria-hidden="true">
    <div className="landing-mock__row"><strong>Šišanje</strong><small>30 min</small></div>
    <div className="landing-mock__row"><strong>Feniranje</strong><small>45 min</small></div>
    <div className="landing-mock__chips"><span><UsersRound /> Zaposleni</span><span><CalendarDays /> Pon–Sub</span></div>
  </div>;
  if (index === 2) return <div className="landing-mock" aria-hidden="true">
    <div className="landing-mock__link"><Link2 /><span>/book/vas-salon</span></div>
    <div className="landing-mock__chips"><span>Instagram</span><span>Sajt</span><span>Poruka</span></div>
  </div>;
  return <div className="landing-mock" aria-hidden="true">
    <div className="landing-mock__steps"><span className="is-done">Usluga</span><span className="is-done">Termin</span><span className="is-done">Podaci</span><span>Potvrda</span></div>
    <div className="landing-mock__event"><small>10:30</small><strong>Nova rezervacija</strong><span>Šišanje</span></div>
  </div>;
}

// Najvise jedno otvoreno pitanje; odgovor je odmah ispod svog pitanja.
function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(null);
  return <section className="landing-section landing-section--tinted" id="faq" tabIndex={-1}><div className="landing-shell landing-faq"><div className="landing-section__heading" data-reveal><span>Česta pitanja</span><h2>Odgovori na najčešća pitanja.</h2></div><div className="landing-faq__list" data-reveal>{FAQ_ITEMS.map((item) => { const open = item.id === openId; return <div key={item.id} className={`landing-faq__item ${open ? "is-open" : ""}`}><h3><button type="button" id={`faq-question-${item.id}`} aria-expanded={open} aria-controls={`faq-answer-${item.id}`} onClick={() => setOpenId(open ? null : item.id)}><span>{item.question}</span><ChevronDown size={18} aria-hidden="true" /></button></h3><div id={`faq-answer-${item.id}`} role="region" aria-labelledby={`faq-question-${item.id}`} className="landing-faq__answer" hidden={!open}><p>{item.answer}</p>{item.link && <p className="landing-faq__link"><Link href={item.link.href}>{item.link.label} <ArrowRight size={15} aria-hidden="true" /></Link><small>{item.link.note}</small></p>}</div></div>; })}</div></div></section>;
}

function Brand() {
  return <span className="landing-brand"><span>R</span>Rezervo</span>;
}

function ProductShot({ src, alt, priority = false }: { src: string; alt: string; priority?: boolean }) {
  return <div className="landing-product-shot">
    <Image src={src} alt={alt} fill priority={priority} sizes="(max-width: 720px) 100vw, (max-width: 1100px) 90vw, 1100px" />
  </div>;
}

// Kratak nemi snimak ekrana aplikacije. Automatski se pusti u krug, osim kada korisnik
// u sistemu trazi manje animacija; tada ostaje poster, a kontrole su dostupne.
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function ProductVideo({ src, poster, label, controls = false }: { src: string; poster: string; label: string; controls?: boolean }) {
  // Na serveru se ne zna sistemsko podesavanje, pa se tamo video ne pusti sam.
  const autoPlay = useSyncExternalStore(
    subscribeToReducedMotion,
    () => !window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
  return <div className="landing-product-shot landing-product-video">
    <video key={`${src}-${autoPlay}`} src={src} poster={poster} aria-label={label} autoPlay={autoPlay} muted loop playsInline preload="metadata" controls={controls || !autoPlay} />
  </div>;
}

// Na sirini gde su kartice u jednoj koloni (isti breakpoint kao u landing.css), detalji se otvaraju odmah ispod
// izabrane kartice. Detalji se uvek renderuju samo na jednom mestu: bez duplih ID-jeva i bez dva ista videa.
const SINGLE_COLUMN_QUERY = "(max-width: 720px)";
function subscribeToSingleColumn(onChange: () => void) {
  const query = window.matchMedia(SINGLE_COLUMN_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function FeatureShowcase({ feature }: { feature: (typeof features)[number] }) {
  return <div className="landing-showcase" id={`feature-${feature.id}`} role="region" aria-label={`${feature.title} detalji`}>
    <div className="landing-showcase__media">
      <ProductVideo src={feature.mediaSrc} poster={feature.posterSrc} label={`${feature.title} u Rezervo aplikaciji, video prikaz`} />
    </div>
    <div className="landing-showcase__copy">
      <span className="landing-eyebrow">Detaljnije</span>
      <h3>{feature.title}</h3>
      <p>{feature.showcaseDescription}</p>
      <ul>{feature.bullets.map((bullet) => <li key={bullet}><Check />{bullet}</li>)}</ul>
      <Link className="landing-button" href="/auth/register">Započni besplatno <ArrowRight size={17} /></Link>
    </div>
  </div>;
}

export function LandingPage({ plans }: { plans: PublicPlan[] | null }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { resolution } = useAuthorization();
  const landingRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState<FeatureId | null>(null);
  const [preview, setPreview] = useState<(typeof productScreens)[number] | null>(null);
  // Na serveru se sirina ne zna, pa se prvo renderuje desktop raspored.
  const singleColumn = useSyncExternalStore(subscribeToSingleColumn, () => window.matchMedia(SINGLE_COLUMN_QUERY).matches, () => false);

  useEffect(() => {
    if (!loading && user && resolution !== "loading") {
      router.replace(resolution === "loaded_without_salon" || resolution === "loaded_with_incomplete_onboarding" ? "/onboarding" : "/dashboard");
    }
  }, [loading, resolution, router, user]);

  useEffect(() => {
    const root = landingRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;
    const elements = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    elements.forEach((element) => observer.observe(element));
    const sceneObserver = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-arrived");
      sceneObserver.unobserve(entry.target);
    }), { threshold: 0.3 });
    const animatedScenes = root.querySelectorAll("#features, #product, #setup");
    animatedScenes.forEach((section) => {
      section.classList.add("has-scene-motion");
      sceneObserver.observe(section);
    });
    return () => {
      observer.disconnect();
      sceneObserver.disconnect();
      animatedScenes.forEach((section) => section.classList.remove("has-scene-motion"));
    };
  }, []);

  useEffect(() => {
    if (!preview) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setPreview(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [preview]);

  if (user) return <main className="landing-auth-loading" aria-label="Preusmeravanje na kontrolnu tablu"><span /></main>;

  const selectedFeature = features.find((feature) => feature.id === activeFeature) ?? null;

  return <main className="landing-page" ref={landingRef}>
    <nav className="landing-nav"><div className="landing-shell landing-nav__inner"><a href="#top" aria-label="Rezervo početna"><Brand /></a><button className="landing-nav__toggle" type="button" onClick={() => setMenuOpen((value) => !value)} aria-label="Otvori navigaciju">{menuOpen ? <X /> : <Menu />}</button><div className={`landing-nav__links ${menuOpen ? "is-open" : ""}`}><a href="#features" onClick={() => setMenuOpen(false)}>Funkcionalnosti</a><a href="#pricing" onClick={() => setMenuOpen(false)}>Paketi</a><a href="#roadmap" onClick={() => setMenuOpen(false)}>Šta pripremamo</a><a href="#faq" onClick={() => setMenuOpen(false)}>Česta pitanja</a><Link href="/auth/login">Prijavi se</Link><Link className="landing-button landing-button--small" href="/auth/register?next=%2Fonboarding">Započni besplatno</Link></div></div></nav>

    <LandingStory>
    <section className="landing-hero" id="top" tabIndex={-1}><div className="landing-shell landing-hero__grid"><div className="landing-hero__copy"><span className="landing-eyebrow"><Sparkles size={15} /> Napravljeno za moderan salon</span><h1><span>Upravljajte</span> <span>svojim salonom</span> <em>iz jednog mesta.</em></h1><p>Rezervo pomaže frizerskim, barber i beauty salonima da upravljaju terminima, zaposlenima, klijentima i svakodnevnim poslovanjem.</p><div className="landing-hero__actions"><Link className="landing-button" href="/auth/register">Započni besplatno <ArrowRight size={18} /></Link><Link className="landing-button landing-button--secondary" href="/auth/login">Prijavi se</Link></div><div className="landing-hero__trust"><span><Check /> Bez instalacije</span><span><Check /> Radi na svim uređajima</span></div></div><div className="landing-hero__visual"><div className="landing-orbit landing-orbit--one" /><div className="landing-orbit landing-orbit--two" /><ProductShot src="/landing/dashboard.webp" alt="Rezervo dashboard sa dnevnim pregledom salona" priority /><span className="landing-float landing-float--one"><CalendarDays /> 8 termina danas</span><span className="landing-float landing-float--two"><Bell /> Nova rezervacija</span></div></div></section>

    <section className="landing-section" id="features" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Jednostavnije poslovanje</span><h2>Sve što vam je potrebno za organizovan salon.</h2><p>Manje administracije, bolji pregled i više vremena za klijente.</p></div><div className="landing-feature-grid">{features.map(({ id, icon: Icon, title, description }) => { const open = id === activeFeature; return <Fragment key={id}><article className={open ? "is-active" : ""} data-reveal><div><Icon /></div><h3>{title}</h3><p>{description}</p><button type="button" aria-expanded={open} aria-controls={open ? `feature-${id}` : undefined} onClick={() => setActiveFeature(open && singleColumn ? null : id)}>{open && singleColumn ? "Prikaži manje" : "Saznajte više"} <ChevronDown size={15} /></button></article>{singleColumn && open && selectedFeature && <div className="landing-showcase-wrap landing-showcase-wrap--inline is-open"><FeatureShowcase feature={selectedFeature} /></div>}</Fragment>; })}</div>{!singleColumn && <div className={`landing-showcase-wrap ${selectedFeature ? "is-open" : ""}`}>{selectedFeature && <FeatureShowcase feature={selectedFeature} />}</div>}</div></section>

    <section className="landing-section landing-section--tinted" id="product" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Jedan sistem, ceo salon</span><h2>Kako izgleda Rezervo.</h2><p>Čist interfejs koji je dovoljno jednostavan za svakodnevni rad.</p></div><div className="landing-preview-grid">{productScreens.map((item, index) => <button key={item.id} type="button" className={index === 0 ? "is-featured" : ""} onClick={() => setPreview(item)} aria-label={`Pusti video: ${item.title}`} data-reveal><ProductShot src={item.src} alt={`${item.title} ekran Rezervo aplikacije`} /><span className="landing-play" aria-hidden="true"><Play /></span><span><strong>{item.title}</strong><small>{item.subtitle}</small></span></button>)}</div></div></section>

    <section className="landing-section" id="why" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Zašto Rezervo</span><h2>Alati koje salon koristi svakog dana.</h2><p>Od prve rezervacije do dolaska klijenta, sve je povezano u jednoj aplikaciji.</p></div><div className="landing-why-grid">{whyCards.map(({ icon: Icon, title, text, note, soon }) => <article key={title} className={soon ? "is-soon" : ""} data-reveal><div className="landing-why-grid__icon"><Icon /></div><h3>{title}{soon && <span className="landing-badge-soon">Uskoro</span>}</h3><p>{text}</p>{note && <small className="landing-why-grid__note">{note}</small>}</article>)}</div></div></section>

    <section className="landing-section landing-section--dark" id="setup" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Počnite jednostavno</span><h2>Od naloga do prve rezervacije.</h2><p>Četiri koraka, od podešavanja salona do termina u kalendaru.</p></div><ol className="landing-flow">{flowSteps.map((step, index) => <li key={step.title} data-reveal><div className="landing-flow__head"><b>{index + 1}</b><div><h3>{step.title}</h3><p>{step.text}</p></div></div><FlowMock index={index} /></li>)}</ol></div></section>

    <section className="landing-section" id="pricing" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Paketi</span><h2>Pro funkcije 3 meseca besplatno.</h2></div>{plans ? <PricingCards plans={plans} compact /> : <div className="landing-pricing-unavailable" role="status"><h3>Paketi trenutno nisu dostupni</h3><p>Informacije o paketima trenutno nisu dostupne. Pokušajte ponovo uskoro.</p></div>}<div className="landing-pricing-link"><Link href="/pricing">Pogledajte kompletno poređenje paketa <ArrowRight size={17} /></Link></div></div></section>

    <section className="landing-section" id="roadmap" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Razvoj proizvoda</span><h2>Rezervo raste zajedno sa vašim salonom.</h2><p>Razvijamo Rezervo prema potrebama salona, da svakodnevni posao bude jednostavniji.</p></div><div className="landing-growth">
      <div className="landing-growth__card landing-growth__card--today" data-reveal><header><Check /><span>Dostupno danas</span></header><ul>{availableToday.map((item) => <li key={item.title}><strong>{item.title}</strong><small>{item.text}</small></li>)}</ul></div>
      <div className="landing-growth__card landing-growth__card--next" data-reveal><header><Sparkles /><span>U pripremi</span></header><div className="landing-growth__next"><Bot /><div><strong>AI recepcionista</strong><p>AI recepcionista je u pripremi. Detalje ćemo objaviti kada bude spreman.</p></div></div><Link className="landing-button landing-button--secondary landing-growth__demo" href="/demo/ai-recepcioner">Isprobajte demo <ArrowRight size={17} /></Link></div>
      <div className="landing-growth__card landing-growth__card--voice" data-reveal><header><Lightbulb /><span>Vaše iskustvo usmerava razvoj</span></header><p>Šta bi vašem salonu najviše olakšalo posao? Pošaljite nam predlog, a mi ga razmatramo pri planiranju narednih funkcija.</p><a className="landing-button landing-button--secondary" href={SUGGESTION_MAILTO}><Mail size={17} /> Pošaljite predlog</a></div>
    </div></div></section>

    <FaqSection />

    <section className="landing-cta" id="contact" tabIndex={-1}><div className="landing-shell" data-reveal><div><span>Spremni za bolju organizaciju?</span><h2>Pokrenite svoj salon uz Rezervo.</h2></div><Link className="landing-button landing-button--light" href="/auth/register">Započni besplatno <ArrowRight /></Link></div>

    </section>
    </LandingStory>

    <footer className="landing-footer"><div className="landing-shell"><div><Brand /><p>Moderna platforma za upravljanje salonima.</p></div><div><Link href="/auth/login">Login</Link><Link href="/auth/register">Registracija</Link><a href="#features">Funkcionalnosti</a><a href="#roadmap">Razvoj proizvoda</a><a href="#faq">Česta pitanja</a></div></div><div className="landing-shell landing-footer__bottom">© {new Date().getFullYear()} Rezervo. Sva prava zadržana.</div></footer>

    {preview && <div className="landing-modal" role="dialog" aria-modal="true" aria-label={`${preview.title} prikaz`} onMouseDown={(event) => { if (event.currentTarget === event.target) setPreview(null); }}><div><button type="button" onClick={() => setPreview(null)} aria-label="Zatvori prikaz"><X /></button><ProductVideo src={preview.videoSrc} poster={preview.src} label={`${preview.title}, video prikaz Rezervo aplikacije`} controls /><h3>{preview.title}</h3><p>{preview.subtitle}</p></div></div>}
  </main>;
}
