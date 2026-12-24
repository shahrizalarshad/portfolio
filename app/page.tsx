import Link from "next/link";
import Hero from "@/components/Hero";
import Clients from "@/components/Clients";
import CaseArt from "@/components/CaseArt";
import Flow3D from "@/components/flow3d/Flow3D";
import Outro from "@/components/Outro";
import StoryPlayer from "@/components/StoryPlayer";
import Wordmark from "@/components/Wordmark";
import { about, projects, services, site } from "@/lib/content";

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#top">
        Skip to content
      </a>

      <header className="nav nav-over wrap">
        <a className="nav-name" href="#top" aria-label={`${site.name}, back to top`}>
          <Wordmark />
        </a>
        <nav aria-label="Main">
          <a href="#work" className="nav-keep">
            Work
          </a>
          <a href="#services">Services</a>
          <a href="#about">About</a>
          <a href="#contact" className="nav-keep">
            Contact
          </a>
        </nav>
      </header>

      <StoryPlayer />

      <main id="top">
        <Hero />

        <Clients />

        <Flow3D>
          <section className="work3d" id="work" aria-labelledby="work-heading">
            <h2 className="wrap" id="work-heading">
              Selected work
            </h2>
            {projects.map((p, idx) => (
              <article className="work-item wrap" id={p.slug && `work-${p.slug}`} key={p.title}>
                <div className="work-copy">
                  <div className="work-eyebrow">
                    <span className="work-no" aria-hidden="true">
                      0{idx + 1}
                    </span>
                    <span className="work-kind-pill">{p.kind}</span>
                  </div>
                  <h3 className="work-title">{p.title}</h3>
                  <p className="work-what">{p.what}</p>
                  {p.meta && p.meta.length > 0 && <p className="work-meta">{p.meta.join(" · ")}</p>}
                  {p.slug && (
                    <Link className="work-cta" href={`/work/${p.slug}`} data-case={p.slug}>
                      Case study<span className="visually-hidden">: {p.title}</span>{" "}
                      <span className="arrow" aria-hidden="true">
                        ↗
                      </span>
                    </Link>
                  )}
                </div>
                <CaseArt project={p} />
              </article>
            ))}
          </section>

          <section className="section wrap" id="services">
            <h2>What I build</h2>
            <div className="services">
              {services.map((s, idx) => (
                <div key={s.title}>
                  <span className="service-no" aria-hidden="true">
                    0{idx + 1}
                  </span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="section wrap about" id="about">
            <h2>About</h2>
            <div className="about-body">
              {about.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </section>
          <Outro />
        </Flow3D>
      </main>
    </>
  );
}
