import { intro } from "@/lib/content";
import { HeroActions, HeroTitle } from "./shared";

// Variasi 1: Tipografi penuh. Tajuk merentang seluruh lebar, angka bukti dalam satu jalur di bawah.
const STATS = [
  { v: "26", k: "branches on one ERP" },
  { v: "~110", k: "staff paid through it monthly" },
  { v: "3", k: "systems built for clients" },
];

export default function HeroStatement() {
  return (
    <section className="hv1 wrap" aria-labelledby="hero-heading">
      <p className="hv-eyebrow hv-fade">Systems · Websites · Landing pages — Petaling Jaya</p>
      <HeroTitle className="hv1-title" lines={["I build the software", "your business runs on."]} />
      <div className="hv1-foot hv-fade">
        <div className="hv1-copy">
          <p>{intro}</p>
          <HeroActions />
        </div>
        <dl className="hv1-stats">
          {STATS.map((s) => (
            <div key={s.k}>
              <dt>{s.k}</dt>
              <dd>{s.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
