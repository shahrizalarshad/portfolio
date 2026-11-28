import { headline, intro } from "@/lib/content";
import { HeroActions, HeroTitle } from "./shared";

// Variasi 2: Bukti dalam angka. Panel demo diganti dengan grid nombor besar dari projek sebenar.
const PROOF = [
  { v: "26", k: "Branches", note: "Stock, repairs and sales in one place" },
  { v: "~110", k: "Staff", note: "Payroll with EPF, SOCSO and EIS" },
  { v: "0", k: "Double entry", note: "Entries posted every 10 minutes" },
  { v: "MyInvois", k: "Compliance", note: "E-invoices issued from the system" },
];

export default function HeroProof() {
  return (
    <section className="hero wrap" aria-labelledby="hero-heading">
      <div className="hero-grid">
        <div className="hero-left">
          <HeroTitle lines={headline} />
          <div className="hero-aside">
            <p>{intro}</p>
            <HeroActions />
          </div>
        </div>
        <div className="hero-right">
          <div className="hv2">
            <div className="hv2-head">
              <span className="sys-mark" aria-hidden="true" />
              <span>GeekFix ERP, in numbers</span>
            </div>
            <dl className="hv2-grid">
              {PROOF.map((p) => (
                <div key={p.k}>
                  <dt>{p.k}</dt>
                  <dd className={p.v.length > 5 ? "is-word" : undefined}>{p.v}</dd>
                  <span className="hv2-note">{p.note}</span>
                </div>
              ))}
            </dl>
            <div className="hv2-foot">Phone repair chain · 26 branches across Malaysia</div>
          </div>
        </div>
      </div>
    </section>
  );
}
