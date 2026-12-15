"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarCheck, CalendarDays, Check, Link2 } from "lucide-react";

const HORIZONTAL = "(min-width: 1000px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)";

export function LandingStory({ children }: { children: ReactNode }) {
  const story = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = story.current;
    const viewport = rail.current;
    const panels = track.current;
    if (!container || !viewport || !panels) return;

    const media = window.matchMedia(HORIZONTAL);
    const sections = Array.from(panels.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement,
    );
    let frame = 0;

    const scrollDistance = () => container.offsetHeight - viewport.offsetHeight;
    const update = () => {
      frame = 0;
      const distance = scrollDistance();
      const fraction = media.matches && distance > 0
        ? Math.min(1, Math.max(0, -container.getBoundingClientRect().top / distance))
        : 0;
      panels.style.setProperty("--story-offset", `${-fraction * (sections.length - 1) * 100}%`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    function navigate(id: string, behavior: ScrollBehavior) {
      if (!media.matches) return false;
      const index = sections.findIndex((section) => section.id === id);
      if (index < 0) return false;
      const top = window.scrollY + container!.getBoundingClientRect().top;
      window.scrollTo({ top: top + scrollDistance() * index / (sections.length - 1), behavior });
      return true;
    }

    function followAnchor(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (!anchor || !navigate(anchor.hash.slice(1), "smooth")) return;
      event.preventDefault();
      window.history.pushState(null, "", anchor.hash);
      document.getElementById(anchor.hash.slice(1))?.focus({ preventScroll: true });
    }

    function followFocus(event: FocusEvent) {
      if (!(event.target instanceof HTMLElement) || sections.includes(event.target)) return;
      const section = sections.find((item) => item.contains(event.target as Node));
      if (!section) return;
      const bounds = section.getBoundingClientRect();
      if (Math.abs(bounds.left) > viewport!.clientWidth / 2) navigate(section.id, "instant");
    }

    const followHash = () => navigate(window.location.hash.slice(1), "instant");
    const page = container.closest(".landing-page");
    page?.addEventListener("click", followAnchor as EventListener);
    panels.addEventListener("focusin", followFocus);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", followHash);
    media.addEventListener("change", schedule);
    followHash();
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      page?.removeEventListener("click", followAnchor as EventListener);
      panels.removeEventListener("focusin", followFocus);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", followHash);
      media.removeEventListener("change", schedule);
    };
  }, []);

  return <div className="landing-story" ref={story}>
    <div className="landing-story__viewport" ref={rail}>
      <div className="landing-story__track" ref={track}>{children}</div>
    </div>
  </div>;
}

const TIMES = ["16:00", "17:30", "18:00"] as const;
type Time = (typeof TIMES)[number];

export function BookingDemo() {
  const [selectedTime, setSelectedTime] = useState<Time>("17:30");
  const [bookedTime, setBookedTime] = useState<Time | null>(null);

  return <section className="landing-section landing-booking-demo" id="booking-demo" tabIndex={-1}>
    <div className="landing-shell">
      <div className="landing-section__heading">
        <span>Interaktivni demo</span>
        <h2>Od telefona do kalendara.</h2>
        <p>Isprobajte kako klijent zakaže termin preko linka salona. Demo koristi izmišljene podatke.</p>
      </div>
      <div className="landing-booking-demo__grid">
        <article>
          <h3><Link2 aria-hidden="true" /> Klijent bira termin</h3>
          <p>Šišanje · Sutra · 30 min</p>
          <div className="landing-booking-demo__times" role="group" aria-label="Slobodni termini">
            {TIMES.map((time) => <button key={time} type="button" aria-pressed={selectedTime === time} onClick={() => setSelectedTime(time)}>{time}</button>)}
          </div>
          <button type="button" className="landing-button" onClick={() => setBookedTime(selectedTime)}>Potvrdi probni termin</button>
        </article>
        <article>
          <h3><CalendarDays aria-hidden="true" /> Kalendar salona</h3>
          <p>Sutra</p>
          <div role="status" className="landing-booking-demo__result">
            {bookedTime
              ? <div key={bookedTime}><CalendarCheck aria-hidden="true" /><strong>{bookedTime} · Šišanje</strong><span><Check aria-hidden="true" /> Probni termin potvrđen</span></div>
              : <p>Ovde će se pojaviti potvrđeni probni termin.</p>}
          </div>
        </article>
      </div>
    </div>
  </section>;
}
