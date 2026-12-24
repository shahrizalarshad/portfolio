import Mark from "./Mark";
import { site } from "@/lib/content";

// Tanda nama: ikon dua separuh, kemudian nama pendek. Warna ikut teks sekeliling.
export default function Wordmark() {
  return (
    <span className="wordmark">
      <Mark />
      {site.short}
    </span>
  );
}
