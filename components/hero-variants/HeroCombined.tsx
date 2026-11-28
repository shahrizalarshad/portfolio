import HeroDark from "./HeroDark";
import { BeforeAfterCompare } from "./HeroBeforeAfter";

// Variasi 6: Gabungan. Hero gelap (3) dengan jalur angka bukti, kemudian blok Sebelum / Selepas (4) di bawahnya.
const PROOF = [
  { v: "26", k: "branches on one ERP" },
  { v: "~110", k: "staff paid through it" },
  { v: "0", k: "double data entry" },
  { v: "MyInvois", k: "e-invoice ready" },
];

export default function HeroCombined() {
  return (
    <HeroDark
      after={
        <div className="hv6-after">
          <h2 className="hv6-h">From four places to check, to one.</h2>
          <BeforeAfterCompare />
        </div>
      }
    >
      <dl className="hv6-proof hv-fade">
        {PROOF.map((p) => (
          <div key={p.k}>
            <dt>{p.k}</dt>
            <dd>{p.v}</dd>
          </div>
        ))}
        <span className="hv6-src">In production at GeekFix</span>
      </dl>
    </HeroDark>
  );
}
