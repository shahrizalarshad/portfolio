import type { ComponentType } from "react";
import Hero from "../Hero";
import HeroBeforeAfter from "./HeroBeforeAfter";
import HeroCombined from "./HeroCombined";
import HeroDark from "./HeroDark";
import HeroProof from "./HeroProof";
import HeroStatement from "./HeroStatement";
import HeroWork from "./HeroWork";

// Senarai variasi hero untuk preview. "0" ialah hero asal yang live sekarang.
export type HeroVariant = { id: string; name: string; idea: string; Component: ComponentType };

export const heroVariants: HeroVariant[] = [
  { id: "0", name: "Asal", idea: "Hero yang live sekarang, untuk perbandingan.", Component: Hero },
  { id: "1", name: "Kenyataan", idea: "Tajuk besar merentang penuh, angka bukti dalam satu jalur.", Component: HeroStatement },
  { id: "2", name: "Bukti", idea: "Panel demo diganti grid nombor besar dari GeekFix ERP.", Component: HeroProof },
  { id: "3", name: "Gelap", idea: "Blok hitam dengan suapan aktiviti 'live' yang bergerak.", Component: HeroDark },
  { id: "4", name: "Sebelum / Selepas", idea: "Mula dengan masalah klien, tunjuk kekacauan dan sistem serentak.", Component: HeroBeforeAfter },
  { id: "5", name: "Kerja dulu", idea: "Tiga projek sebenar terus kelihatan dalam hero.", Component: HeroWork },
  { id: "6", name: "Gabungan", idea: "Hero gelap dengan jalur angka bukti, diikuti blok Sebelum / Selepas.", Component: HeroCombined },
];
