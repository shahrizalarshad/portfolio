import Link from "next/link";
import { contactHref, headline, intro, projects } from "@/lib/content";
import Hero3D from "./hero3d/Hero3D";
import HeroFeed from "./HeroFeed";

// Angka bukti dari case study GeekFix ERP.
const PROOF = [
  { v: "26", k: "branches on one ERP" },
  { v: "~110", k: "staff paid through it" },
  { v: "0", k: "double data entry" },
  { v: "MyInvois", k: "e-invoice ready" },
];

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

export default function Hero() {
  const featured = projects.find((p) => p.slug);

  return (
    <>
      <Hero3D
        intro={
          <>
            <p className="hero-eyebrow">For businesses that outgrew spreadsheets</p>
            <h1 className="hero-title" id="hero-heading">
              {headline.map((line, i) => (
                <span className="line" key={line}>
                  <span className="line-inner" style={{ animationDelay: `${0.06 + i * 0.08}s` }}>
                    {line}
                  </span>
                </span>
              ))}
            </h1>
            <div className="hero-aside">
              <p>{intro}</p>
              <div className="hero-actions">
                <a className="button button-light" href={contactHref}>
                  Start a project
                </a>
                {featured?.slug && (
                  <Link className="hero-link hero-link-light" href={`/work/${featured.slug}`}>
                    <span>See {featured.title}</span>
                    <span className="arrow" aria-hidden="true">
                      ↗
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </>
        }
        feed={<HeroFeed />}
        proof={
          <dl className="hero-proof">
            {PROOF.map((p) => (
              <div key={p.k}>
                <dt>{p.k}</dt>
                <dd>{p.v}</dd>
              </div>
            ))}
            <span className="hero-proof-src">In production at GeekFix</span>
          </dl>
        }
      />

      <section className="hero-after wrap" aria-labelledby="hero-after-heading">
        <h2 className="hero-after-title" id="hero-after-heading">
          From four places to check, to one.
        </h2>
        <div className="ba-compare">
          <div className="ba-col ba-before">
            <span className="ba-label">Today</span>
            {BEFORE.map((b) => (
              <article key={b.src} className="ba-slip">
                <span className="ba-src">{b.src}</span>
                <p>{b.body}</p>
              </article>
            ))}
          </div>
          <div className="ba-arrow" aria-hidden="true">
            →
          </div>
          <div className="ba-col ba-after">
            <span className="ba-label">With one system</span>
            <ul>
              {AFTER.map((a) => (
                <li key={a.k}>
                  <span>{a.k}</span>
                  <strong>{a.v}</strong>
                </li>
              ))}
            </ul>
            <span className="ba-after-foot">Built for GeekFix · 26 branches</span>
          </div>
        </div>
      </section>
    </>
  );
}
