"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bell, Calendar, CalendarClock, ChartNoAxesCombined, LayoutDashboard, Scissors, Settings, UserSquare2, Users } from "lucide-react";
import { addDaysToDateKey, formatDateLong, formatPrice } from "@/features/public-booking/publicBookingFormat";
import {
  getConfirmationTemplates,
  renderConfirmationTemplate,
  SMS_CONFIRMATION_STYLE_LABELS,
  SMS_CONFIRMATION_STYLES,
  type SmsConfirmationStyle,
} from "@/features/public-booking/sms/bookingConfirmationSmsStyles";
import { toSmsAscii } from "@/features/public-booking/sms/bookingConfirmationSmsTemplate";
import { buildAppointmentReminderSms } from "@/features/reminders/services/appointmentReminderTemplate";
import { buildManageLink } from "@/lib/publicBookingManage/manageToken";
import { getTodayDateKey, zonedDateTimeToUtc } from "@/lib/salonDateTime";
import { SITE_URL } from "@/lib/siteUrl";

// "Šta vidite vi": the salon side of the same booking as the client demo (Studio Lila, Šišanje kod Marka, sutra u 11:30),
// drawn after the real screens (calendar by employee, notification bell, SMS settings, client details). Loaded on demand,
// only when the visitor opens this view. Everything is invented demo data; nothing is read or sent.

const TIME_ZONE = "Europe/Belgrade";
const SALON = "Studio Lila";
const CLIENT = "Milica Jovanović";
const STEP_MS = 5600;
const PAUSE_MS = 9000;
const DAY_START = 9 * 60;
const DAY_HOURS = 6;
const SMS_STYLE_MS = 1500;

const STEPS = [
  { label: "Nova rezervacija", title: "Nova rezervacija i kalendar uživo", text: "Čim klijent zakaže, stiže obaveštenje, a termin se pojavi u kalendaru kod izabranog zaposlenog." },
  { label: "Raspored", title: "Raspored po zaposlenima", text: "Ceo dan po zaposlenima, sa statusom svakog termina. Online se nude samo slobodni termini, pa se termini istog zaposlenog ne preklapaju." },
  { label: "SMS podsetnik", title: "SMS podsetnik", text: "Birate koliko sati pre termina ide podsetnik i ton SMS potvrde, uz pregled poruke.", plan: "Pro" },
  { label: "Karton klijenta", title: "Karton klijenta", text: "Kontakt, omiljene usluge, istorija poseta i potrošnja, uz napomenu klijenta iz rezervacije." },
] as const;

type Status = "confirmed" | "pending" | "completed";
// Labels as in the calendar (calendar/page.tsx statusLabels).
const STATUS_LABELS: Record<Status, string> = { confirmed: "Potvrđeno", pending: "Na čekanju", completed: "Završeno" };
type Block = { start: string; end: string; service: string; client: string; status: Status; isNew?: boolean };
const EMPLOYEES: Array<{ name: string; position: string; blocks: Block[] }> = [
  { name: "Ana", position: "Frizerka", blocks: [
    { start: "09:00", end: "09:45", service: "Feniranje", client: "Jovana S.", status: "completed" },
    { start: "10:30", end: "11:00", service: "Šišanje", client: "Petar M.", status: "confirmed" },
    { start: "12:30", end: "14:30", service: "Farbanje", client: "Ivana R.", status: "confirmed" },
  ] },
  { name: "Marko", position: "Frizer", blocks: [
    { start: "09:00", end: "09:30", service: "Šišanje", client: "Nikola T.", status: "completed" },
    { start: "10:00", end: "10:45", service: "Feniranje", client: "Sara D.", status: "confirmed" },
    { start: "11:30", end: "12:00", service: "Šišanje", client: "Milica J.", status: "confirmed", isNew: true },
    { start: "13:00", end: "15:00", service: "Farbanje", client: "Tamara V.", status: "pending" },
  ] },
  { name: "Jelena", position: "Koloristkinja", blocks: [
    { start: "09:00", end: "11:30", service: "Pramenovi", client: "Ana K.", status: "confirmed" },
    { start: "12:00", end: "14:00", service: "Farbanje", client: "Maja L.", status: "pending" },
  ] },
];

// As in the reminder settings (ReminderSettingsPanel HOUR_OPTIONS / formatHours).
const HOUR_OPTIONS = [1, 2, 3, 6, 12, 24, 48, 72] as const;
function formatHours(value: number) {
  if (value === 1) return "1 sat pre termina";
  if (value === 2 || value === 3) return `${value} sata pre termina`;
  return `${value} sati pre termina`;
}
const STYLE_DESCRIPTIONS: Record<SmsConfirmationStyle, string> = {
  business: "Kratko i zvanično.",
  casual: "Toplo i prijateljski.",
  playful: "Uz malo humora, prema kategoriji usluge.",
};
const MONTHS = ["januara", "februara", "marta", "aprila", "maja", "juna", "jula", "avgusta", "septembra", "oktobra", "novembra", "decembra"];
const PREVIEW_TOKEN = "q7Lk2xWm9RtP4vNc8HsJ3bYf6GdA1eZu5KoQ0iTnVwX";

// Navigation of the app (components/layout/AppShell.tsx).
const NAV = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Kalendar", icon: Calendar },
  { label: "Termini", icon: CalendarClock },
  { label: "Klijenti", icon: Users },
  { label: "Statistika", icon: ChartNoAxesCombined },
  { label: "Usluge", icon: Scissors },
  { label: "Zaposleni", icon: UserSquare2 },
  { label: "Podešavanja", icon: Settings },
] as const;
const STEP_PAGE = ["Kalendar", "Kalendar", "Podešavanja", "Klijenti"] as const;

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useDemoDates() {
  const [today] = useState(() => getTodayDateKey(TIME_ZONE));
  const date = addDaysToDateKey(today, 1);
  const start = zonedDateTimeToUtc(date, "11:30", TIME_ZONE);
  return { today, date, start };
}

// Same format as the bell (notificationService.formatNotificationAppointmentTime).
function notificationTime(value: Date) {
  return new Intl.DateTimeFormat("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE }).format(value);
}
function shortDate(dateKey: string) {
  const [year, month, day] = dateKey.split("-");
  return `${day}.${month}.${year}.`;
}

function CalendarView({ step, date, start }: { step: number; date: string; start: Date }) {
  const hours = Array.from({ length: DAY_HOURS + 1 }, (_, index) => `${String(9 + index).padStart(2, "0")}:00`);
  return <div className={`salon-demo__calendar${step === 0 ? " is-live" : ""}`}>
    <div className="salon-demo__toolbar">
      <strong>{formatDateLong(date)}</strong>
      {step === 1 && <ul className="salon-demo__legend">{(Object.keys(STATUS_LABELS) as Status[]).map((status) => <li key={status} data-status={status}>{STATUS_LABELS[status]}</li>)}</ul>}
    </div>
    <div className="salon-demo__grid">
      <div className="salon-demo__head"><span />{EMPLOYEES.map((employee) => <span key={employee.name}><b>{employee.name[0]}</b><span><strong>{employee.name}</strong><small>{employee.position}</small></span></span>)}</div>
      <div className="salon-demo__body">
        <div className="salon-demo__times">{hours.slice(0, -1).map((hour) => <span key={hour}>{hour}</span>)}</div>
        {EMPLOYEES.map((employee) => <div key={employee.name} className="salon-demo__column">
          {employee.blocks.map((block) => <div
            key={block.start}
            className={`salon-demo__block${block.isNew && step === 0 ? " is-new" : ""}`}
            data-status={block.status}
            style={{ top: `calc(var(--hour) * ${(minutes(block.start) - DAY_START) / 60})`, height: `calc(var(--hour) * ${(minutes(block.end) - minutes(block.start)) / 60} - 3px)` }}
          ><strong>{block.service}</strong><span>{block.start} · {block.client}</span></div>)}
        </div>)}
      </div>
    </div>
    {step === 0 && <div className="salon-demo__dropdown" role="presentation">
      <header>Obaveštenja</header>
      <div><strong>Novi termin</strong><p>{CLIENT} je rezervisao/la Šišanje za {notificationTime(start)}</p><small>upravo sada</small></div>
    </div>}
  </div>;
}

function SmsSettingsView({ start, running, onInteract }: { start: Date; running: boolean; onInteract: () => void }) {
  const [style, setStyle] = useState<SmsConfirmationStyle>("business");
  const [hours, setHours] = useState(24);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!running || touched) return;
    const timer = window.setInterval(() => setStyle((current) => SMS_CONFIRMATION_STYLES[(SMS_CONFIRMATION_STYLES.indexOf(current) + 1) % SMS_CONFIRMATION_STYLES.length]), SMS_STYLE_MS);
    return () => window.clearInterval(timer);
  }, [running, touched]);

  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(start);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  // Playful lines follow the service category; Šišanje is a haircut.
  const confirmation = renderConfirmationTemplate(getConfirmationTemplates(style, "haircut")[0], {
    salon: toSmsAscii(SALON), datum: `${Number(read("day"))}. ${MONTHS[Number(read("month")) - 1]}`, vreme: `${read("hour")}:${read("minute")}`, link: buildManageLink(SITE_URL, PREVIEW_TOKEN),
  });
  const reminder = buildAppointmentReminderSms({ salonName: SALON, appointmentStart: start.toISOString(), salonTimezone: TIME_ZONE, now: new Date(start.getTime() - hours * 3_600_000) });
  const interact = () => { setTouched(true); onInteract(); };

  return <div className="salon-demo__sms">
    <div className="salon-demo__sms-head"><strong>SMS obaveštenja</strong><span className="salon-demo__on">Uključeno</span><span className="salon-demo__pro">Pro</span></div>
    <div className="salon-demo__sms-grid">
      <div className="salon-demo__panel">
        <div className="salon-demo__toggle"><span>SMS potvrda posle online rezervacije</span><i aria-hidden="true" /></div>
        <div className="salon-demo__toggle"><span>Podsetnik pre termina</span><i aria-hidden="true" /></div>
        <label className="salon-demo__field">Pošalji podsetnik
          <select value={hours} onChange={(event) => { setHours(Number(event.target.value)); interact(); }}>
            {HOUR_OPTIONS.map((value) => <option key={value} value={value}>{formatHours(value)}</option>)}
          </select>
        </label>
        <div className="salon-demo__styles" role="group" aria-label="Stil SMS potvrde">
          {SMS_CONFIRMATION_STYLES.map((value) => <button key={value} type="button" aria-pressed={style === value} onClick={() => { setStyle(value); interact(); }}>
            <strong>{SMS_CONFIRMATION_STYLE_LABELS[value]}</strong><small>{STYLE_DESCRIPTIONS[value]}</small>
          </button>)}
        </div>
      </div>
      <div className="salon-demo__panel salon-demo__preview" aria-live="polite">
        <small>Potvrda rezervacije</small>
        <blockquote key={style}>{confirmation}</blockquote>
        <small>Podsetnik · {formatHours(hours)}</small>
        <blockquote key={hours}>{reminder}</blockquote>
      </div>
    </div>
  </div>;
}

function ClientCardView({ today, date }: { today: string; date: string }) {
  const visits = [
    { date: addDaysToDateKey(today, -34), service: "Šišanje", price: 1500 },
    { date: addDaysToDateKey(today, -71), service: "Feniranje", price: 1800 },
    { date: addDaysToDateKey(today, -109), service: "Šišanje", price: 1500 },
  ];
  const total = visits.reduce((sum, visit) => sum + visit.price, 0);
  const rsd = (value: number) => formatPrice(value, "RSD");
  return <div className="salon-demo__client">
    <section className="salon-demo__panel">
      <div className="salon-demo__person"><b>MJ</b><div><strong>{CLIENT}</strong><span className="salon-demo__source">Izvor: Web</span></div></div>
      <dl className="salon-demo__info">
        <div><dt>Telefon</dt><dd>060 000 0000</dd></div>
        <div><dt>Email</dt><dd>Nije unet</dd></div>
        <div><dt>Prvi dolazak</dt><dd>{shortDate(addDaysToDateKey(today, -109))}</dd></div>
      </dl>
      <h4>Omiljene usluge</h4>
      <p className="salon-demo__chip">Šišanje (2)</p>
      <div className="salon-demo__stats">
        <div><span>Ukupno poseta</span><strong>{visits.length}</strong></div>
        <div><span>Ukupno potrošeno</span><strong>{rsd(total)}</strong></div>
        <div><span>Prosečno</span><strong>{rsd(total / visits.length)}</strong></div>
      </div>
    </section>
    <section className="salon-demo__panel">
      <h4>Sledeći termin</h4>
      <div className="salon-demo__appointment"><strong>Šišanje · Marko</strong><span>{shortDate(date)} 11:30–12:00</span><em data-status="confirmed">Potvrđeno</em></div>
      <h4>Napomena klijenta</h4>
      <p className="salon-demo__note">„Samo skratiti krajeve, hvala.“</p>
      <h4>Istorija poseta</h4>
      <ul className="salon-demo__history">{visits.map((visit) => <li key={visit.date}><span>{shortDate(visit.date)}</span><strong>{visit.service}</strong><em>{rsd(visit.price)}</em></li>)}</ul>
    </section>
  </div>;
}

export default function SalonBookingDemo() {
  const reduced = useSyncExternalStore(subscribeToReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => true);
  const { today, date, start } = useDemoDates();
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const pauseTimer = useRef(0);
  const running = visible && !reduced && !paused;

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => window.clearTimeout(pauseTimer.current), []);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setStep((current) => (current + 1) % STEPS.length), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [running, step]);

  function pause() {
    setPaused(true);
    window.clearTimeout(pauseTimer.current);
    pauseTimer.current = window.setTimeout(() => setPaused(false), PAUSE_MS);
  }
  function jump(index: number) {
    setStep(index);
    if (!reduced) pause();
  }

  const page = STEP_PAGE[step];
  return <div className="landing-salon" ref={stage}>
    <ol className="landing-salon__steps" aria-label="Koraci prikaza za salon">
      {STEPS.map((item, index) => <li key={item.label}>
        <button type="button" aria-pressed={index === step} onClick={() => jump(index)}>
          <b aria-hidden="true">{index + 1}</b>
          <span><strong>{item.title}{"plan" in item && <> <small className="landing-client__plan">{item.plan}</small></>}</strong><span>{item.text}</span></span>
        </button>
      </li>)}
    </ol>
    <div className="landing-salon__device">
      <div className="landing-salon__screen">
        <div className="salon-demo" data-step={step}>
          <aside className="salon-demo__nav" aria-hidden="true">
            <span className="salon-demo__brand"><b>R</b>Rezervo</span>
            {NAV.map(({ label, icon: Icon }) => <span key={label} className={label === page ? "is-active" : undefined}><Icon size={14} />{label}</span>)}
          </aside>
          <div className="salon-demo__main">
            <header className="salon-demo__top">
              <strong>{page}</strong>
              <span className="salon-demo__salon">{SALON}</span>
              <span className={`salon-demo__bell${step === 0 ? " has-new" : ""}`} aria-hidden="true"><Bell size={15} />{step === 0 && <b>1</b>}</span>
            </header>
            <div key={step} className="salon-demo__content">
              {step <= 1 && <CalendarView step={step} date={date} start={start} />}
              {step === 2 && <SmsSettingsView start={start} running={running} onInteract={pause} />}
              {step === 3 && <ClientCardView today={today} date={date} />}
            </div>
          </div>
        </div>
      </div>
      <span className="landing-salon__base" aria-hidden="true" />
    </div>
  </div>;
}
