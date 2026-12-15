import { Bot, CalendarCheck, CalendarDays, CalendarX2, Contact, Link2, MessageSquareText, UsersRound } from "lucide-react";

// Removed from the landing page on purpose and kept here for a later slide.
// They are not rendered anywhere; their styles stay in landing.css
// (.landing-why-grid, .landing-flow, .landing-mock, #setup scene motion).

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

export function WhySection() {
  return <section className="landing-section" id="why" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Zašto Rezervo</span><h2>Alati koje salon koristi svakog dana.</h2><p>Od prve rezervacije do dolaska klijenta, sve je povezano u jednoj aplikaciji.</p></div><div className="landing-why-grid">{whyCards.map(({ icon: Icon, title, text, note, soon }) => <article key={title} className={soon ? "is-soon" : ""} data-reveal><div className="landing-why-grid__icon"><Icon /></div><h3>{title}{soon && <span className="landing-badge-soon">Uskoro</span>}</h3><p>{text}</p>{note && <small className="landing-why-grid__note">{note}</small>}</article>)}</div></div></section>;
}

export function SetupSection() {
  return <section className="landing-section landing-section--dark" id="setup" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading" data-reveal><span>Počnite jednostavno</span><h2>Od naloga do prve rezervacije.</h2><p>Četiri koraka, od podešavanja salona do termina u kalendaru.</p></div><ol className="landing-flow">{flowSteps.map((step, index) => <li key={step.title} data-reveal><div className="landing-flow__head"><b>{index + 1}</b><div><h3>{step.title}</h3><p>{step.text}</p></div></div><FlowMock index={index} /></li>)}</ol></div></section>;
}
