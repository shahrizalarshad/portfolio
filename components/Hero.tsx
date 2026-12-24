import Link from "next/link";
import { contactHref, headline, intro, projects } from "@/lib/content";
import Hero3D from "./hero3d/Hero3D";
import HeroFeed from "./HeroFeed";
import { PlayIcon } from "./StoryPlayer";

// Angka bukti dari case study GeekFix ERP.
const PROOF = [
  { v: "26", k: "branches on one ERP" },
  { v: "~110", k: "staff paid through it" },
  { v: "0", k: "double data entry" },
  { v: "MyInvois", k: "e-invoice ready" },
];

const AFTER = [
  { k: "Stock", v: "Live across 26 branches" },
  { k: "Payroll", v: "Every payslip in one run" },
  { k: "Invoices", v: "Sent to MyInvois automatically" },
];

export default function Hero() {
  const featured = projects.find((p) => p.slug);

  return (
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
              <button type="button" className="story-start" data-story-play>
                <PlayIcon />
                Play the story
              </button>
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
      tiles={{
        title: <h2 className="hero3d-tiles-title">From four places to check, to one.</h2>,
        facts: (
          <dl className="hero3d-facts">
            {AFTER.map((a) => (
              <div key={a.k}>
                <dt>{a.k}</dt>
                <dd>{a.v}</dd>
              </div>
            ))}
          </dl>
        ),
      }}
    />
  );
}
