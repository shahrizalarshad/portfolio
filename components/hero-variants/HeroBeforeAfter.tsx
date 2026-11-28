import { HeroActions, HeroTitle } from "./shared";

// Variasi 4: Masalah → penyelesaian. Sebelum dan selepas ditunjuk serentak, bukan melalui toggle.
const BEFORE = [
  { src: "WhatsApp · Branch Group", body: "“Boss, PJ habis stok screen. Subang ada extra ke?”" },
  { src: "Stock_FINAL_v4_new.xlsx", body: "Row 214 shows #REF! after two people edited it." },
  { src: "Payroll_May_manual.xlsx", body: "Recalculate OT and EPF one by one before payday." },
];

const AFTER = [
  { k: "Stock", v: "Live across 26 branches" },
  { k: "Payroll", v: "Every payslip in one run" },
  { k: "Invoices", v: "Sent to MyInvois automatically" },
];

// Blok perbandingan, dikongsi dengan variasi gabungan.
export function BeforeAfterCompare() {
  return (
    <div className="hv4-compare hv-fade">
      <div className="hv4-col hv4-before">
        <span className="hv4-label">Today</span>
        {BEFORE.map((b) => (
          <article key={b.src} className="hv4-slip">
            <span className="hv4-src">{b.src}</span>
            <p>{b.body}</p>
          </article>
        ))}
      </div>
      <div className="hv4-arrow" aria-hidden="true">
        →
      </div>
      <div className="hv4-col hv4-after">
        <span className="hv4-label">With one system</span>
        <ul>
          {AFTER.map((a) => (
            <li key={a.k}>
              <span>{a.k}</span>
              <strong>{a.v}</strong>
            </li>
          ))}
        </ul>
        <span className="hv4-after-foot">Built for GeekFix · 26 branches</span>
      </div>
    </div>
  );
}

export default function HeroBeforeAfter() {
  return (
    <section className="hv4 wrap" aria-labelledby="hero-heading">
      <div className="hv4-top">
        <HeroTitle className="hv4-title" lines={["Outgrown spreadsheets", "and WhatsApp groups?"]} />
        <div className="hv4-aside hv-fade">
          <p>
            I build the one system your business runs on: ERP, websites and landing pages for small
            businesses in Malaysia.
          </p>
          <HeroActions />
        </div>
      </div>

      <BeforeAfterCompare />
    </section>
  );
}
