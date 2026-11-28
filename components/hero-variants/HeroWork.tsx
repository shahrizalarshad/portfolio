import Image from "next/image";
import Link from "next/link";
import { intro, projects } from "@/lib/content";
import { HeroActions, HeroTitle } from "./shared";

// Variasi 5: Kerja dulu. Tajuk lebih padat, tiga projek sebenar terus kelihatan dalam hero.
export default function HeroWork() {
  const shown = projects.filter((p) => p.slug && p.image).slice(0, 3);

  return (
    <section className="hv5 wrap" aria-labelledby="hero-heading">
      <div className="hv5-top">
        <HeroTitle className="hv5-title" lines={["I build the software", "your business runs on."]} />
        <div className="hv5-aside hv-fade">
          <p>{intro}</p>
          <HeroActions />
        </div>
      </div>
      <ul className="hv5-cards hv-fade">
        {shown.map((p, i) => (
          <li key={p.slug}>
            <Link href={`/work/${p.slug}`} className="hv5-card">
              <div className="hv5-media">
                <Image
                  src={p.image!}
                  alt={p.imageAlt ?? p.title}
                  width={1200}
                  height={896}
                  priority={i === 0}
                  sizes="(max-width: 760px) 100vw, 33vw"
                />
              </div>
              <div className="hv5-meta">
                <span className="hv5-kind">
                  0{i + 1} · {p.kind}
                </span>
                <span className="hv5-name">
                  {p.title} <span className="arrow" aria-hidden="true">↗</span>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
