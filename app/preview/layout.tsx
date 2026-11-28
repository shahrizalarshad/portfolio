import type { Metadata } from "next";
import "./hero-variants.css";

// Halaman preview sahaja: jangan diindeks oleh Google.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
