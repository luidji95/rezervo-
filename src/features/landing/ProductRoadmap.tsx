import { ArrowRight, Bot, Check, Lightbulb, Mail, Sparkles } from "lucide-react";
import { SUPPORT_MAILTO } from "@/features/billing/services/supportContact";

// "Šta pripremamo": moved from the landing page to /razvoj-proizvoda unchanged.
const availableToday = [
  { title: "Kalendar i tim", text: "Termini, zaposleni, radno vreme i dozvole." },
  { title: "Usluge i klijenti", text: "Ponuda salona i kartoni klijenata." },
  { title: "Javno zakazivanje i otkazivanje", text: "Link za klijente i otkazivanje preko privatnog linka." },
];

const SUGGESTION_MAILTO = `${SUPPORT_MAILTO}?subject=${encodeURIComponent("Predlog za Rezervo")}`;

export function ProductRoadmap() {
  return <section className="landing-section" id="roadmap" tabIndex={-1}><div className="landing-shell"><div className="landing-section__heading"><span>Razvoj proizvoda</span><h1>Rezervo raste zajedno sa vašim salonom.</h1><p>Razvijamo Rezervo prema potrebama salona, da svakodnevni posao bude jednostavniji.</p></div><div className="landing-growth">
    <div className="landing-growth__card landing-growth__card--today"><header><Check /><span>Dostupno danas</span></header><ul>{availableToday.map((item) => <li key={item.title}><strong>{item.title}</strong><small>{item.text}</small></li>)}</ul></div>
    <div className="landing-growth__card landing-growth__card--next"><header><Sparkles /><span>U pripremi</span></header><div className="landing-growth__next"><Bot /><div><strong>AI recepcionista</strong><p>AI recepcionista je u pripremi. Detalje ćemo objaviti kada bude spreman.</p></div></div><a className="landing-button landing-button--secondary landing-growth__demo" href="/demo/ai-recepcioner">Isprobajte demo <ArrowRight size={17} /></a></div>
    <div className="landing-growth__card landing-growth__card--voice"><header><Lightbulb /><span>Vaše iskustvo usmerava razvoj</span></header><p>Šta bi vašem salonu najviše olakšalo posao? Pošaljite nam predlog, a mi ga razmatramo pri planiranju narednih funkcija.</p><a className="landing-button landing-button--secondary" href={SUGGESTION_MAILTO}><Mail size={17} /> Pošaljite predlog</a></div>
  </div></div></section>;
}
