"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import {
  ArrowRight,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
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
import { FAQ_ITEMS } from "./faqItems";
import { ClientBookingDemo } from "./ClientBookingDemo";
import { LandingFooter, LandingNav } from "./LandingChrome";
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

const productScreens = [
  { id: "dashboard", title: "Dashboard", subtitle: "Dnevni pregled salona", src: "/landing/dashboard.webp", videoSrc: "/landing/videos/dashboard-showcase.mp4" },
  { id: "calendar", title: "Kalendar", subtitle: "Raspored termina i tima", src: "/landing/calendar.webp", videoSrc: "/landing/videos/calendar-showcase.mp4" },
  { id: "clients", title: "Klijenti", subtitle: "CRM i istorija dolazaka", src: "/landing/clients.webp", videoSrc: "/landing/videos/clients-showcase.mp4" },
  { id: "team", title: "Tim", subtitle: "Zaposleni, nalozi i dozvole", src: "/landing/team.webp", videoSrc: "/landing/videos/team-showcase.mp4" },
  { id: "statistics", title: "Statistika", subtitle: "Trendovi i KPI", src: "/landing/statistics.webp", videoSrc: "/landing/videos/statistics-showcase.mp4" },
];

const FAQ_POSITIONS = [
  [15, 15, -3, -1, 0], [49, 12, 2, 0, -1], [84, 17, 3, 1, 0],
  [16, 50, 2, -1, 0], [83, 52, -3, 1, 0],
  [15, 85, -2, 0, 1], [50, 83, 3, 0, 1], [85, 86, -2, 0, 1],
  [50, 49, -1, 0, -1],
] as const;

function FaqAnswer({ item }: { item: (typeof FAQ_ITEMS)[number] }) {
  return <><p>{item.answer}</p>{item.link && <p className="landing-faq__link">
    <Link href={item.link.href}>{item.link.label} <ArrowRight size={15} aria-hidden="true" /></Link>
    <small>{item.link.note}</small>
  </p>}</>;
}

function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [modalItem, setModalItem] = useState<(typeof FAQ_ITEMS)[number] | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);

  function panelFrames(panel: HTMLDialogElement) {
    const origin = trigger.current?.getBoundingClientRect();
    const destination = panel.getBoundingClientRect();
    if (!origin || !destination.width || !destination.height) return null;
    const dx = origin.x + origin.width / 2 - destination.x - destination.width / 2;
    const dy = origin.y + origin.height / 2 - destination.y - destination.height / 2;
    return [
      { transform: `translate(${dx}px,${dy}px) scale(${origin.width / destination.width},${origin.height / destination.height})`, opacity: .45 },
      { transform: "none", opacity: 1 },
    ];
  }

  function closeAnswer() {
    const panel = dialog.current;
    if (!panel?.open || closing.current) return;
    closing.current = true;
    const frames = panelFrames(panel);
    if (frames && !window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      panel.getAnimations().forEach((animation) => animation.cancel());
      const animation = panel.animate([...frames].reverse(), { duration: 260, easing: "ease-in-out", fill: "forwards" });
      void animation.finished.then(() => { panel.close(); animation.cancel(); }, () => panel.close());
    } else panel.close();
  }

  useEffect(() => {
    const panel = dialog.current;
    if (!modalItem || !panel || panel.open) return;
    panel.showModal();
    const origin = trigger.current?.getBoundingClientRect();
    const destination = panel.getBoundingClientRect();
    if (!origin || !destination.width || !destination.height || window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
    const dx = origin.x + origin.width / 2 - destination.x - destination.width / 2;
    const dy = origin.y + origin.height / 2 - destination.y - destination.height / 2;
    panel.animate([
      { transform: `translate(${dx}px,${dy}px) scale(${origin.width / destination.width},${origin.height / destination.height})`, opacity: .45 },
      { transform: "none", opacity: 1 },
    ], { duration: 320, easing: "cubic-bezier(.2,.75,.25,1)" });
  }, [modalItem]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onResize = () => { if (!desktop.matches) dialog.current?.close(); };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  return <section className="landing-section landing-section--tinted" id="faq" tabIndex={-1}>
    <div className="landing-shell landing-faq landing-faq--scattered">
      <div className="landing-section__heading"><span>Česta pitanja</span><h2>Odgovori na najčešća pitanja.</h2></div>
      <div className={`landing-faq__list${modalItem ? " has-open-dialog" : ""}`}>
        {FAQ_ITEMS.map((item, index) => {
          const [x, y, angle, dx, dy] = FAQ_POSITIONS[index];
          const open = item.id === openId;
          const modalOpen = modalItem?.id === item.id;
          return <div key={item.id} className="landing-faq__item" style={{ "--x": `${x}%`, "--y": `${y}%`, "--angle": `${angle}deg`, "--dx": `${dx * 120}px`, "--dy": `${dy * 120}px`, "--index": index } as CSSProperties}>
            <h3><button type="button" id={`faq-question-${item.id}`} aria-expanded={open || modalOpen} aria-controls={modalOpen ? "landing-faq-dialog" : `faq-answer-${item.id}`} onClick={(event) => {
              if (window.matchMedia("(min-width: 1024px)").matches) {
                trigger.current = event.currentTarget;
                setOpenId(null);
                setModalItem(item);
              } else setOpenId(open ? null : item.id);
            }}><span className="landing-faq__mark" aria-hidden="true">?</span><span>{item.question}</span></button></h3>
            <div id={`faq-answer-${item.id}`} className="landing-faq__answer" hidden={!open}><FaqAnswer item={item} /></div>
          </div>;
        })}
      </div>
      <dialog id="landing-faq-dialog" className="landing-faq__dialog" ref={dialog} aria-labelledby="landing-faq-dialog-title" onCancel={(event) => { event.preventDefault(); closeAnswer(); }} onClick={(event) => { if (event.target === event.currentTarget) closeAnswer(); }} onClose={() => {
        closing.current = false;
        setModalItem(null);
        trigger.current?.focus({ preventScroll: true });
      }}>
        {modalItem && <div>
          <button type="button" autoFocus aria-label="Zatvori odgovor" onClick={closeAnswer}><X aria-hidden="true" /></button>
          <h3 id="landing-faq-dialog-title">{modalItem.question}</h3>
          <FaqAnswer item={modalItem} />
        </div>}
      </dialog>
    </div>
  </section>;
}

type Point = { x: number; y: number };
function previewCurve(centers: Point[]): string {
  const first = centers[0];
  const last = centers[centers.length - 1];
  const points = [{ x: first.x - 150, y: first.y + 28 }, ...centers, { x: last.x + 150, y: last.y + 28 }];
  return points.slice(1).reduce((path, end, i) => {
    const start = points[i];
    const previous = points[i - 1] ?? start;
    const next = points[i + 2] ?? end;
    return `${path} C ${start.x + (end.x - previous.x) / 6} ${start.y + (end.y - previous.y) / 6}, ${end.x - (next.x - start.x) / 6} ${end.y - (next.y - start.y) / 6}, ${end.x} ${end.y}`;
  }, `M ${points[0].x} ${points[0].y}`);
}

function ProductGallery({ onPreview }: { onPreview: (item: (typeof productScreens)[number]) => void }) {
  const grid = useRef<HTMLDivElement>(null);
  const curve = useRef<SVGPathElement>(null);
  const [geometry, setGeometry] = useState({ width: 1, height: 1, points: [] as Point[] });
  const reduced = useSyncExternalStore(subscribeToReducedMotion, () => window.matchMedia(REDUCED_MOTION_QUERY).matches, () => true);
  useEffect(() => {
    const surface = grid.current;
    if (!surface) return;
    const slots = Array.from(surface.querySelectorAll<HTMLElement>(".landing-preview-slot"));
    function measure() {
      const bounds = surface!.getBoundingClientRect();
      const points = slots.map((slot) => {
        const card = slot.getBoundingClientRect();
        return { x: card.left + card.width / 2 - bounds.left, y: card.top + card.height / 2 - bounds.top };
      });
      setGeometry({ width: bounds.width, height: bounds.height, points });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    slots.forEach((slot) => observer.observe(slot));
    return () => observer.disconnect();
  }, []);
  const path = geometry.points.length ? previewCurve(geometry.points) : "";

  useEffect(() => {
    const track = curve.current;
    const surface = grid.current;
    if (!path || !track || !surface || !window.matchMedia("(min-width: 1024px)").matches) return;
    const bounds = surface.getBoundingClientRect();
    const length = track.getTotalLength();
    surface.querySelectorAll<HTMLElement>(".landing-preview-slot").forEach((slot) => {
      const card = slot.getBoundingClientRect();
      const edge = card.left - bounds.left;
      let start = 0;
      let end = length;
      // X increases along the curve, so the crossing can be found without sampling every pixel.
      for (let i = 0; i < 16; i++) {
        const middle = (start + end) / 2;
        if (track.getPointAtLength(middle).x < edge) start = middle;
        else end = middle;
      }
      const y = track.getPointAtLength((start + end) / 2).y;
      slot.style.setProperty("--preview-dot-y", `${y - card.top + bounds.top - 4}px`);
    });
  }, [path]);

  return <div className="landing-preview-grid landing-preview-grid--curve" ref={grid}>
    {path && <svg className="landing-preview-curve" viewBox={`0 0 ${geometry.width} ${geometry.height}`} aria-hidden="true">
      <defs><linearGradient id="landing-preview-fade"><stop stopColor="white" stopOpacity="0" /><stop offset=".12" stopColor="white" /><stop offset=".88" stopColor="white" /><stop offset="1" stopColor="white" stopOpacity="0" /></linearGradient><mask id="landing-preview-mask"><rect width="100%" height="100%" fill="url(#landing-preview-fade)" /></mask></defs>
      <g mask="url(#landing-preview-mask)">
        <path ref={curve} d={path} stroke="rgba(255,255,255,.25)" strokeWidth="1.5" fill="none" />
        {!reduced && <circle r="4" fill="#eccfff"><animateMotion path={path} dur="6s" repeatCount="indefinite" /></circle>}
      </g>
    </svg>}
    {productScreens.map((item) => <div key={item.id} className="landing-preview-slot">
      <button type="button" onClick={() => onPreview(item)} aria-label={`Pusti video: ${item.title}`}>
        <ProductShot src={item.src} alt={`${item.title} ekran Rezervo aplikacije`} />
        <span className="landing-play" aria-hidden="true"><Play /></span>
        <span className="landing-preview-caption"><strong>{item.title}</strong><small>{item.subtitle}</small></span>
        <span className="landing-preview-dot" aria-hidden="true" />
      </button>
    </div>)}
  </div>;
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

const ORBIT = { cx: 580, cy: 205, rx: 549, ry: 196 };
const FEATURE_ANGLES = [225, 315, 45, 135];
function orbitPoint(degrees: number) {
  const radians = degrees * Math.PI / 180;
  return { x: ORBIT.cx + ORBIT.rx * Math.cos(radians), y: ORBIT.cy + ORBIT.ry * Math.sin(radians) };
}

function FeatureOrbit() {
  const [activeFeature, setActiveFeature] = useState<FeatureId>("appointments");
  const lightbox = useRef<HTMLDialogElement>(null);
  const activeIndex = features.findIndex((feature) => feature.id === activeFeature);
  const feature = features[activeIndex];
  const selectedAngle = FEATURE_ANGLES[activeIndex];
  const point = orbitPoint(selectedAngle);
  const arcStart = orbitPoint(selectedAngle - 28);
  const arcEnd = orbitPoint(selectedAngle + 28);

  return <div className="landing-feature-orbit">
    <svg className="landing-feature-orbit__diagram" viewBox="0 0 1160 410" preserveAspectRatio="none" aria-hidden="true">
      <ellipse {...ORBIT} fill="none" stroke="rgba(255,255,255,0.25)" vectorEffect="non-scaling-stroke" />
      <path d={`M ${arcStart.x} ${arcStart.y} A ${ORBIT.rx} ${ORBIT.ry} 0 0 1 ${arcEnd.x} ${arcEnd.y}`} className="landing-feature-orbit__arc" vectorEffect="non-scaling-stroke" />
      <path key={feature.id} d={`M ${point.x} ${point.y} L ${ORBIT.cx} ${ORBIT.cy}`} pathLength={1} className="landing-feature-orbit__beam" vectorEffect="non-scaling-stroke" />
    </svg>
    <div className="landing-feature-orbit__options" role="group" aria-label="Funkcionalnosti Rezerva">
      {features.map(({ id, icon: Icon, title, description }, index) => {
        const { x, y } = orbitPoint(FEATURE_ANGLES[index]);
        return <button key={id} type="button" aria-pressed={id === activeFeature} aria-controls="landing-feature-detail" onClick={() => setActiveFeature(id)} style={{ left: `${x / 1160 * 100}%`, top: `${y / 410 * 100}%` }}>
          <strong><Icon size={19} aria-hidden="true" />{title}</strong>
          <span>{description}</span>
        </button>;
      })}
    </div>
    <div className="landing-feature-orbit__center" id="landing-feature-detail" aria-live="polite">
      <div key={feature.id} className="landing-feature-orbit__detail">
        <div>
          <span className="landing-eyebrow">Detaljnije</span>
          <h3>{feature.title}</h3>
          <ul>{feature.bullets.map((bullet) => <li key={bullet}><Check size={15} aria-hidden="true" />{bullet}</li>)}</ul>
          <Link className="landing-button" href="/auth/register">Započni besplatno</Link>
        </div>
        <button className="landing-feature-orbit__shot" type="button" aria-label={`Uvećaj sliku: ${feature.title}`} onClick={() => lightbox.current?.showModal()}>
          <ProductShot src={feature.posterSrc} alt={`${feature.title} u Rezervo aplikaciji`} />
        </button>
      </div>
    </div>
    <dialog className="landing-feature-orbit__lightbox" ref={lightbox} aria-label={`${feature.title} — prikaz aplikacije`} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div>
        <button type="button" aria-label="Zatvori sliku" onClick={() => lightbox.current?.close()}><X aria-hidden="true" /></button>
        <ProductShot src={feature.posterSrc} alt={`${feature.title} u Rezervo aplikaciji`} />
      </div>
    </dialog>
  </div>;
}

export function LandingPage({ plans }: { plans: PublicPlan[] | null }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { resolution } = useAuthorization();
  const landingRef = useRef<HTMLElement>(null);
  const [preview, setPreview] = useState<(typeof productScreens)[number] | null>(null);

  useEffect(() => {
    if (!loading && user && resolution !== "loading") {
      router.replace(resolution === "loaded_without_salon" || resolution === "loaded_with_incomplete_onboarding" ? "/onboarding" : "/dashboard");
    }
  }, [loading, resolution, router, user]);

  useEffect(() => {
    const root = landingRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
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
    const animatedScenes = root.querySelectorAll("#features, #product, #setup, #faq");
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

  return <main className="landing-page" ref={landingRef}>
    <LandingNav />

    <LandingStory>
    <section className="landing-hero" id="top" tabIndex={-1}><div className="landing-shell landing-hero__grid"><div className="landing-hero__copy"><span className="landing-eyebrow"><Sparkles size={15} /> Napravljeno za moderan salon</span><h1><span>Klijenti zakazuju sami.</span> <em>Vi radite ono<br />što volite.</em></h1><p>Online zakazivanje, kalendar zaposlenih i baza klijenata za frizerske, barber i beauty salone — bez poziva i poruka u 11 uveče.</p><div className="landing-hero__actions"><Link className="landing-button" href="/auth/register">Započni besplatno <ArrowRight size={18} /></Link><Link className="landing-button landing-button--secondary" href="/auth/login">Prijavi se</Link></div><div className="landing-hero__trust"><span><Check /> Bez instalacije</span><span><Check /> Radi na svim uređajima</span></div></div><div className="landing-hero__visual"><div className="landing-orbit landing-orbit--one" /><div className="landing-orbit landing-orbit--two" /><ProductShot src="/landing/dashboard.webp" alt="Rezervo dashboard sa dnevnim pregledom salona" priority /><span className="landing-float landing-float--one"><CalendarDays /> 8 termina danas</span><span className="landing-float landing-float--two"><Bell /> Nova rezervacija</span></div></div></section>

    <section className="landing-section" id="features" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Jednostavnije poslovanje</span><h2>Sve što vam je potrebno za organizovan salon.</h2><p>Manje administracije, bolji pregled i više vremena za klijente.</p></div><FeatureOrbit /></div></section>

    <section className="landing-section landing-section--tinted" id="product" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Jedan sistem, ceo salon</span><h2>Kako izgleda Rezervo.</h2><p>Čist interfejs koji je dovoljno jednostavan za svakodnevni rad.</p></div><ProductGallery onPreview={setPreview} /></div></section>

    {/* Slide order = child order of <LandingStory>. */}
    <section className="landing-section" id="client" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Za vaše klijente</span><h2>Zakazivanje za 30 sekundi. Bez poziva.</h2><p>Klijent otvori vaš link, izabere uslugu i termin, i gotovo. Vi dobijete obaveštenje, on dobije potvrdu.</p></div><ClientBookingDemo /></div></section>

    <section className="landing-section" id="pricing" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Paketi</span><h2>Pro funkcije 3 meseca besplatno.</h2></div>{plans ? <PricingCards plans={plans} compact /> : <div className="landing-pricing-unavailable" role="status"><h3>Paketi trenutno nisu dostupni</h3><p>Informacije o paketima trenutno nisu dostupne. Pokušajte ponovo uskoro.</p></div>}<div className="landing-pricing-link"><Link href="/pricing">Pogledajte kompletno poređenje paketa <ArrowRight size={17} /></Link></div></div></section>

    <FaqSection />

    <section className="landing-cta" id="contact" tabIndex={-1}><div className="landing-shell" data-reveal><div><span>Spremni za bolju organizaciju?</span><h2>Pokrenite svoj salon uz Rezervo.</h2></div><Link className="landing-button landing-button--light" href="/auth/register">Započni besplatno <ArrowRight /></Link></div>

    </section>
    </LandingStory>

    <LandingFooter />

    {preview && <div className="landing-modal" role="dialog" aria-modal="true" aria-label={`${preview.title} prikaz`} onMouseDown={(event) => { if (event.currentTarget === event.target) setPreview(null); }}><div><button type="button" onClick={() => setPreview(null)} aria-label="Zatvori prikaz"><X /></button><ProductVideo src={preview.videoSrc} poster={preview.src} label={`${preview.title}, video prikaz Rezervo aplikacije`} controls /><h3>{preview.title}</h3><p>{preview.subtitle}</p></div></div>}
  </main>;
}
