"use client";

import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from "react";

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
    let lastWheel = -Infinity;
    let slideStarted = -Infinity;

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

    function advanceScene(event: WheelEvent) {
      if (!media.matches || event.ctrlKey || event.defaultPrevented || event.deltaY === 0) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target?.closest(".landing-page") || target.closest(".landing-modal, .landing-faq__list")) return;

      const distance = scrollDistance();
      if (distance <= 0) return;
      event.preventDefault();

      const now = performance.now();
      const previousWheel = lastWheel;
      lastWheel = now;
      // Cancel the remaining momentum from the same trackpad gesture.
      if (now - previousWheel < 110 || now - slideStarted < 440) return;

      const offset = -container!.getBoundingClientRect().top;
      const step = distance / (sections.length - 1);
      const currentIndex = Math.round(offset / step);
      const nextIndex = Math.max(0, Math.min(sections.length - 1, currentIndex + Math.sign(event.deltaY)));
      if (nextIndex === currentIndex) return;
      slideStarted = now;
      navigate(sections[nextIndex].id, "smooth");
    }

    const followHash = () => navigate(window.location.hash.slice(1), "instant");
    const page = container.closest(".landing-page");
    page?.addEventListener("click", followAnchor as EventListener);
    panels.addEventListener("focusin", followFocus);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("wheel", advanceScene, { passive: false });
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
      window.removeEventListener("wheel", advanceScene);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", followHash);
      media.removeEventListener("change", schedule);
    };
  }, []);

  return <div className="landing-story" ref={story} style={{ "--story-panels": Children.count(children) } as CSSProperties}>
    <div className="landing-story__viewport" ref={rail}>
      <div className="landing-story__track" ref={track}>{children}</div>
    </div>
  </div>;
}
