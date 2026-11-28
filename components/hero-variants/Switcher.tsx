import Link from "next/link";
import { heroVariants } from ".";

// Bar kecil terapung untuk tukar antara variasi masa preview. Tak muncul di homepage sebenar.
export default function Switcher({ current }: { current: string }) {
  const v = heroVariants.find((x) => x.id === current);
  return (
    <nav className="hv-switch" aria-label="Hero variations">
      <span className="hv-switch-name">{v?.name}</span>
      {heroVariants.map((x) => (
        <Link
          key={x.id}
          href={`/preview/hero/${x.id}`}
          className={x.id === current ? "is-active" : undefined}
          aria-current={x.id === current ? "page" : undefined}
          title={x.name}
        >
          {x.id === "0" ? "Asal" : x.id}
        </Link>
      ))}
    </nav>
  );
}
