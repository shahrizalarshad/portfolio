import Link from "next/link";
import { heroVariants } from "@/components/hero-variants";
import Wordmark from "@/components/Wordmark";

export const metadata = { title: "Hero variations" };

export default function HeroIndex() {
  return (
    <main className="wrap hv-index">
      <Wordmark />
      <h1>Variasi hero</h1>
      <p>Setiap pautan buka homepage penuh dengan hero berbeza. Guna bar di bawah skrin untuk tukar.</p>
      <ol>
        {heroVariants.map((x) => (
          <li key={x.id}>
            <Link href={`/preview/hero/${x.id}`}>
              <span className="hv-index-no">{x.id === "0" ? "—" : `0${x.id}`}</span>
              <span className="hv-index-name">{x.name}</span>
              <span className="hv-index-idea">{x.idea}</span>
              <span className="arrow" aria-hidden="true">↗</span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
