"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import dynamic from "next/dynamic";
import { ClientBookingDemo } from "./ClientBookingDemo";

// Two views of the same booking: the client's phone (default) and the salon's screen. Only the active view is mounted,
// so only one demo runs its timers and animations. The salon view is a separate chunk, loaded when the visitor opens it
// (or starts to: hover and focus on its tab warm the chunk up); it is never part of the initial page load.
const loadSalonDemo = () => import("./SalonBookingDemo");
const SalonBookingDemo = dynamic(loadSalonDemo, {
  ssr: false,
  loading: () => <div className="landing-salon landing-salon--loading" role="status" aria-label="Učitavanje prikaza za salon" />,
});

const VIEWS = [
  { id: "client", label: "Šta vidi klijent" },
  { id: "salon", label: "Šta vidite vi" },
] as const;
type View = (typeof VIEWS)[number]["id"];

export function BookingShowcase() {
  const [view, setView] = useState<View>("client");
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? VIEWS.length - 1 : (index + (event.key === "ArrowRight" ? 1 : VIEWS.length - 1)) % VIEWS.length;
    setView(VIEWS[next].id);
    tabs.current[next]?.focus();
  }

  return <div className="landing-showcase-views">
    <div className="landing-view-tabs" role="tablist" aria-label="Prikaz zakazivanja">
      {VIEWS.map((item, index) => <button
        key={item.id}
        ref={(element) => { tabs.current[index] = element; }}
        type="button"
        role="tab"
        id={`booking-view-tab-${item.id}`}
        aria-selected={view === item.id}
        aria-controls={`booking-view-${item.id}`}
        tabIndex={view === item.id ? 0 : -1}
        onClick={() => setView(item.id)}
        onKeyDown={(event) => onKeyDown(event, index)}
        onPointerEnter={item.id === "salon" ? () => void loadSalonDemo() : undefined}
        onFocus={item.id === "salon" ? () => void loadSalonDemo() : undefined}
      >{item.label}</button>)}
    </div>
    <div role="tabpanel" id={`booking-view-${view}`} aria-labelledby={`booking-view-tab-${view}`}>
      {view === "client" ? <ClientBookingDemo /> : <SalonBookingDemo />}
    </div>
  </div>;
}
