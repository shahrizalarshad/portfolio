import { contactHref, site } from "@/lib/content";
import CopyEmailButton from "./CopyEmailButton";
import Mark from "./Mark";

// Penutup laman utama. Kepingan 3D berkumpul semula, kemudian teras kuningnya jadi separuh atas ikon
export default function Outro() {
  return (
    <footer className="contact outro" id="contact" data-outro>
      <div className="outro-stage wrap">
        <div className="outro-copy">
          <h2>Tell me what you need built.</h2>
          <div className="contact-actions">
            <a className="contact-mail" href={contactHref}>
              {site.email}
            </a>
            <CopyEmailButton email={site.email} />
          </div>
        </div>
        <div className="outro-block" data-block aria-hidden="true" />
        <div className="outro-sign">
          <span className="outro-name" aria-hidden="true">
            <Mark />
            {site.short}
          </span>
          <span className="outro-meta">
            {site.name} by {site.owner}, {site.location}
          </span>
        </div>
      </div>
    </footer>
  );
}
