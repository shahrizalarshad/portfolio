import Link from "next/link";
import { contactHref, projects } from "@/lib/content";

// Butang CTA yang sama untuk semua variasi hero.
export function HeroActions({ dark = false }: { dark?: boolean }) {
  const featured = projects.find((p) => p.slug);
  return (
    <div className="hero-actions">
      <a className={`button${dark ? " hv-button-light" : ""}`} href={contactHref}>
        Start a project
      </a>
      {featured?.slug && (
        <Link className={`hero-link${dark ? " hv-link-light" : ""}`} href={`/work/${featured.slug}`}>
          <span>See {featured.title}</span>
          <span className="arrow" aria-hidden="true">
            ↗
          </span>
        </Link>
      )}
    </div>
  );
}

// Tajuk besar dengan animasi naik baris demi baris, sama macam hero asal.
export function HeroTitle({ lines, className = "" }: { lines: string[]; className?: string }) {
  return (
    <h1 className={`hero-title ${className}`} id="hero-heading">
      {lines.map((line, i) => (
        <span className="line" key={line}>
          <span className="line-inner" style={{ animationDelay: `${0.06 + i * 0.08}s` }}>
            {line}
          </span>
        </span>
      ))}
    </h1>
  );
}
