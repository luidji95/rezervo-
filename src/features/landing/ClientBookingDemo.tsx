"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { getTodayDateKey, zonedDateTimeToUtc } from "@/lib/salonDateTime";
import { PublicBookingBar, PublicBookingFooter, PublicBookingProgress } from "@/features/public-booking/components/PublicBookingChrome";
import { PublicBookingSuccess } from "@/features/public-booking/components/PublicBookingSuccess";
import { PublicServiceStep } from "@/features/public-booking/components/PublicServiceStep";
import { PublicTimeStep } from "@/features/public-booking/components/PublicTimeStep";
import { addDaysToDateKey, formatDateLong, formatTimeRange } from "@/features/public-booking/publicBookingFormat";
import { buildBookingConfirmationSms } from "@/features/public-booking/sms/bookingConfirmationSmsTemplate";
import type { PublicAvailabilitySlot, PublicEmployee, PublicSalon, PublicService } from "@/features/public-booking/types";
import { buildAppointmentReminderSms } from "@/features/reminders/services/appointmentReminderTemplate";
import { buildManageLink } from "@/lib/publicBookingManage/manageToken";
import { SITE_URL } from "@/lib/siteUrl";

// "Šta vidi vaš klijent": the real public booking components (/book/[slug]) with demo data,
// rendered at the booking page's mobile width inside a phone frame and played as a loop.
// The phone is decorative (aria-hidden + inert); the step pills are the only controls.

const TIME_ZONE = "Europe/Belgrade";
const STEP_LABELS = ["Usluga", "Zaposleni", "Termin", "Potvrda", "SMS"] as const;
const SMS_STEP = 4;
const STEP_MS = 2500;
const SMS_STEP_MS = 5200;
const TAP_MS = 1050;
const PICK_MS = 1450;
const LEAVE_MS = 300;
const PAUSE_MS = 6000;

const salon: PublicSalon = {
  id: "demo", name: "Studio Lila", slug: "studio-lila", logoUrl: null, coverImageUrl: null, description: null, shortDescription: null,
  addressLine: "Primer adrese 12", city: "Beograd", phone: null, email: null, websiteUrl: null, instagramUrl: null, timezone: TIME_ZONE,
};
const service = (id: string, name: string, durationMinutes: number, price: number, categoryId: string, categoryName: string): PublicService =>
  ({ id, name, description: null, durationMinutes, price, currency: "RSD", categoryId, categoryName });
const services = [
  service("sisanje", "Šišanje", 30, 1500, "kosa", "Kosa"),
  service("feniranje", "Feniranje", 45, 1800, "kosa", "Kosa"),
  service("farbanje", "Farbanje", 120, 5500, "boja", "Boja"),
  service("pramenovi", "Pramenovi", 150, 7900, "boja", "Boja"),
];
const employees: PublicEmployee[] = ["Ana", "Marko", "Jelena"].map((name) => ({ id: name.toLowerCase(), name, position: null, avatarUrl: null, bio: null }));
const SERVICE = services[0];
const EMPLOYEE = employees[1];
const SLOT_TIMES = ["09:00", "10:00", "11:30", "13:00", "14:30", "16:00"];
const PICKED_TIME = "11:30";
// SMS step: the salon's default reminder time (salon_reminder_settings.hours_before = 24), an invented private link of
// the real length, and the booking made earlier on the day the reminder arrives.
const REMINDER_HOURS = 24;
const DEMO_MANAGE_TOKEN = "q7Lk2xWm9RtP4vNc8HsJ3bYf6GdA1eZu5KoQ0iTnVwX";
const BOOKED_AT = "09:41";
function tapTarget(screen: HTMLElement, step: number) {
  if (step === 0) return screen.querySelector<HTMLElement>(".pb-service");
  if (step === 1) return screen.querySelectorAll<HTMLElement>(".pb-chip-employee")[1] ?? null;
  if (step === 2) return Array.from(screen.querySelectorAll<HTMLElement>(".pb-slot")).find((slot) => slot.textContent?.trim() === PICKED_TIME) ?? null;
  return null;
}

const NOTES = [
  { title: "Radi 24/7", text: "Klijenti zakazuju i kad je salon zatvoren." },
  { title: "Bez instalacije", text: "Samo link: Instagram, sajt ili poruka." },
  { title: "Vi ste odmah u toku", text: "Novi termin se odmah pojavi u vašem kalendaru, uz obaveštenje." },
  { title: "SMS podsetnici", text: "Potvrda odmah po online zakazivanju i podsetnik pre termina. Vi birate koliko sati ranije.", plan: "Pro" },
] as const;

const noop = () => {};
const subscribeNever = () => noop;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function SmsBubbleIcon() {
  return <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.4 1.3 4.6 3.5 6.1L5 21l4.1-2.3c.9.2 1.9.3 2.9.3 5.5 0 10-3.6 10-8s-4.5-8-10-8z" /></svg>;
}

// Lock screen at the moment the reminder arrives. Both texts come from the real SMS templates: the standard
// confirmation (sent until the salon picks a style) and the reminder.
function SmsScreen({ slot }: { slot: PublicAvailabilitySlot }) {
  const reminderAt = new Date(new Date(slot.startTime).getTime() - REMINDER_HOURS * 3_600_000);
  const confirmation = buildBookingConfirmationSms({
    salonName: salon.name, appointmentStart: slot.startTime, salonTimezone: TIME_ZONE, manageLink: buildManageLink(SITE_URL, DEMO_MANAGE_TOKEN),
  });
  const reminder = buildAppointmentReminderSms({ salonName: salon.name, appointmentStart: slot.startTime, salonTimezone: TIME_ZONE, now: reminderAt });
  const clock = new Intl.DateTimeFormat("sr-Latn-RS", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(reminderAt);
  const day = new Intl.DateTimeFormat("sr-Latn-RS", { timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long" }).format(reminderAt);
  const head = (time: string) => <div className="landing-sms__head"><span className="landing-sms__icon"><SmsBubbleIcon /></span><b>Poruke</b><time>{time}</time></div>;
  return <div className="landing-sms">
    <div className="landing-sms__top"><span>{day}</span><strong>{clock}</strong></div>
    <ol className="landing-sms__list">
      <li className="landing-sms__item"><div className="landing-sms__card">{head(BOOKED_AT)}<p>{confirmation}</p></div></li>
      <li className="landing-sms__item"><small className="landing-sms__tag">{REMINDER_HOURS}h pre termina</small><div className="landing-sms__card">{head("sada")}<p>{reminder}</p></div></li>
    </ol>
  </div>;
}

function DemoScreen({ step, picked, date, slots }: { step: number; picked: boolean; date: string; slots: PublicAvailabilitySlot[] }) {
  const slot = step === 2 && picked ? slots.find((item) => item.startTime === zonedDateTimeToUtc(date, PICKED_TIME, TIME_ZONE).toISOString()) ?? null : null;
  if (step === 0) return <div className="pb-shell">
    <PublicBookingProgress step={1} />
    <PublicServiceStep salon={salon} services={services} selectedServiceId={picked ? SERVICE.id : null} onSelectService={noop} />
    <PublicBookingBar summary={picked && <><span>Izabrano: {SERVICE.name}</span><strong>{SERVICE.durationMinutes} min</strong></>}>
      <button type="button" className="pb-button" disabled={!picked}>Dalje</button>
    </PublicBookingBar>
  </div>;
  if (step === SMS_STEP) return <SmsScreen slot={slots[2]} />;
  if (step === 3) return <div className="pb-shell">
    <PublicBookingProgress step={4} />
    <PublicBookingSuccess date={date} employee={EMPLOYEE} manageToken={null} salonName={salon.name} service={SERVICE} slot={slots[2]} timeZone={TIME_ZONE} onBookAnother={noop} />
    <PublicBookingFooter />
  </div>;
  const employeeChosen = step === 2 || picked;
  return <div className="pb-shell">
    <PublicBookingProgress step={2} onBack={noop} backLabel="Nazad na izbor usluge" />
    <PublicTimeStep
      service={SERVICE} today={addDaysToDateKey(date, -1)} timeZone={TIME_ZONE}
      employees={employees} employeesLoading={false} employeesError={false}
      selectedEmployeeId={employeeChosen ? EMPLOYEE.id : null} selectedDate={date}
      slots={employeeChosen ? slots : []} slotsLoading={false} slotsError={false} selectedSlot={slot}
      bookingError={null} onChangeService={noop} onSelectEmployee={noop} onSelectDate={noop} onSelectSlot={noop}
      onRetryEmployees={noop} onRetrySlots={noop}
    />
    <PublicBookingBar summary={slot ? <><span>{formatDateLong(date)}</span><strong>{formatTimeRange(slot, TIME_ZONE)}</strong></> : <span>Izaberite vreme</span>}>
      <button type="button" className="pb-button" disabled={!slot}>Dalje</button>
    </PublicBookingBar>
  </div>;
}

type Tap = { x: number; y: number; key: number };

export function ClientBookingDemo() {
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);
  const reduced = useSyncExternalStore(subscribeToReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => true);
  const [date] = useState(() => addDaysToDateKey(getTodayDateKey(TIME_ZONE), 1));
  const [slots] = useState(() => SLOT_TIMES.map((time) => {
    const start = zonedDateTimeToUtc(date, time, TIME_ZONE);
    return { startTime: start.toISOString(), endTime: new Date(start.getTime() + SERVICE.durationMinutes * 60_000).toISOString(), employeeId: EMPLOYEE.id };
  }));

  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(false);
  const [leaving, setLeaving] = useState<{ step: number; picked: boolean } | null>(null);
  const [tap, setTap] = useState<Tap | null>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const app = useRef<HTMLDivElement>(null);
  const pauseTimer = useRef(0);
  const running = mounted && visible && !reduced && !paused;

  const current = useRef({ step, picked });
  useEffect(() => { current.current = { step, picked }; }, [step, picked]);
  const goTo = useCallback((next: number, nextPicked: boolean) => {
    setLeaving({ ...current.current });
    setStep(next);
    setPicked(nextPicked);
    setTap(null);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(null), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // Plays only while the slide is on screen.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.45 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(pauseTimer.current), []);

  useEffect(() => {
    if (!running) return;
    const timers: number[] = [];
    const target = () => (app.current ? tapTarget(app.current, step) : null);
    if (!current.current.picked && step < 3) {
      timers.push(window.setTimeout(() => {
        const screen = app.current;
        const element = target();
        if (!screen || !element) return;
        // Scroll the target into the visible part of the phone first, as a client would.
        const bottom = element.offsetTop + element.offsetHeight;
        const limit = screen.scrollTop + screen.clientHeight - 150;
        if (bottom > limit) screen.scrollTo({ top: bottom - screen.clientHeight + 170, behavior: "smooth" });
      }, TAP_MS - 450));
      timers.push(window.setTimeout(() => {
        const screen = app.current;
        const element = target();
        if (!screen || !element) return;
        const box = element.getBoundingClientRect();
        const frame = screen.getBoundingClientRect();
        const scale = frame.width / screen.offsetWidth || 1;
        setTap({ x: (box.left + box.width / 2 - frame.left) / scale, y: (box.top + box.height / 2 - frame.top) / scale + screen.scrollTop, key: Date.now() });
      }, TAP_MS));
      timers.push(window.setTimeout(() => setPicked(true), PICK_MS));
    }
    timers.push(window.setTimeout(() => goTo((step + 1) % STEP_LABELS.length, false), step === SMS_STEP ? SMS_STEP_MS : STEP_MS));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [running, step, goTo]);

  function jump(index: number) {
    if (index !== step) goTo(index, index < 3);
    else setPicked(index < 3);
    if (reduced) return;
    setPaused(true);
    window.clearTimeout(pauseTimer.current);
    pauseTimer.current = window.setTimeout(() => setPaused(false), PAUSE_MS);
  }

  // Thin curves from each message card to the phone; desktop layout only (hidden by CSS below 1024px).
  const [links, setLinks] = useState<{ size: [number, number]; paths: Array<{ d: string; end: [number, number] }> }>({ size: [1, 1], paths: [] });
  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    function measure() {
      const root = element!.getBoundingClientRect();
      const phone = element!.querySelector(".landing-client__phone")?.getBoundingClientRect();
      if (!phone) return;
      const paths = Array.from(element!.querySelectorAll<HTMLElement>(".landing-client__note")).map((note) => {
        const box = note.getBoundingClientRect();
        const left = box.right < phone.left;
        const x1 = (left ? box.right : box.left) - root.left;
        const y1 = box.top + box.height / 2 - root.top;
        const x2 = (left ? phone.left - 6 : phone.right + 6) - root.left;
        const y2 = Math.min(Math.max(y1 + (y1 < phone.top + phone.height / 2 - root.top ? 46 : -46), phone.top - root.top + 60), phone.bottom - root.top - 60);
        const bend = (x2 - x1) * 0.55;
        return { d: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`, end: [x2, y2] as [number, number] };
      });
      setLinks({ size: [root.width, root.height], paths });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.querySelectorAll(".landing-client__note, .landing-client__phone").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return <div className="landing-client" ref={stage}>
    <svg className="landing-client__links" viewBox={`0 0 ${links.size[0]} ${links.size[1]}`} aria-hidden="true">
      {links.paths.map((path) => <g key={path.d}>
        <path d={path.d} />
        <circle cx={path.end[0]} cy={path.end[1]} r="4" />
      </g>)}
    </svg>
    <ul className="landing-client__notes">
      {NOTES.map((note, index) => <li key={note.title} className={`landing-client__note landing-client__note--${index + 1}`}><strong>{note.title}{"plan" in note && <> <small className="landing-client__plan">{note.plan}</small></>}</strong><span>{note.text}</span></li>)}
    </ul>
    <div className="landing-client__device">
      <div className="landing-client__phone" aria-hidden="true" inert>
        <div className="landing-client__screen">
          {mounted && leaving && <div className={`landing-client__view ${step === SMS_STEP ? "is-held" : "is-leaving"}`}><div className="landing-client__app public-booking-page"><DemoScreen step={leaving.step} picked={leaving.picked} date={date} slots={slots} /></div></div>}
          {mounted && <div key={step} className={`landing-client__view${leaving ? (step === SMS_STEP ? " is-dimming" : " is-entering") : ""}`}>
            <div className="landing-client__app public-booking-page" ref={app}>
              <DemoScreen step={step} picked={picked} date={date} slots={slots} />
              {tap && <span key={tap.key} className="landing-client__tap" style={{ left: tap.x, top: tap.y }} />}
            </div>
          </div>}
        </div>
      </div>
      <p className="landing-client__sr">Primer zakazivanja na telefonu klijenta: izbor usluge, zaposlenog i termina, potvrda da je termin zakazan, pa SMS potvrda i SMS podsetnik 24 sata pre termina.</p>
      <div className="landing-client__steps" role="group" aria-label="Koraci zakazivanja">
        {STEP_LABELS.map((label, index) => <button key={label} type="button" aria-pressed={index === step} onClick={() => jump(index)}><span aria-hidden="true" />{label}</button>)}
      </div>
    </div>
  </div>;
}
