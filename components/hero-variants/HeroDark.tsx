"use client";

import { useEffect, useState, type ReactNode } from "react";
import { headline, intro } from "@/lib/content";
import { HeroActions, HeroTitle } from "./shared";

// Variasi 3: Blok hitam penuh. Suapan "live" yang bergerak sendiri tunjuk sistem sedang berjalan.
const FEED = [
  { t: "09:41", ref: "JOB-1042", what: "iPhone 15 OLED replacement", where: "Petaling Jaya", v: "RM 680" },
  { t: "09:42", ref: "TRF-0319", what: "Stock transfer HQ → Subang", where: "12 units", v: "Synced" },
  { t: "09:44", ref: "INV-1042", what: "E-invoice submitted", where: "MyInvois", v: "Valid" },
  { t: "09:47", ref: "JOB-1043", what: "Galaxy S24 battery", where: "Subang", v: "RM 240" },
  { t: "09:50", ref: "PAY-0526", what: "Payroll run approved", where: "110 staff", v: "Posted" },
];

export default function HeroDark({ children, after }: { children?: ReactNode; after?: ReactNode }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % FEED.length), 2200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="hv3-wrap wrap" aria-labelledby="hero-heading">
      <div className="hv3">
        <div className="hv3-left">
          <p className="hv-eyebrow">For businesses that outgrew spreadsheets</p>
          <HeroTitle lines={headline} />
          <div className="hero-aside">
            <p>{intro}</p>
            <HeroActions dark />
          </div>
        </div>
        <div className="hv3-feed hv-fade" aria-label="Example activity from a live system">
          <div className="hv3-feed-head">
            <span>
              <i className="hv3-dot" aria-hidden="true" /> Live · 26 branches
            </span>
            <span>Today</span>
          </div>
          <ol>
            {FEED.map((f, i) => (
              <li key={f.ref} className={i === active ? "is-active" : undefined}>
                <span className="hv3-time">{f.t}</span>
                <span className="hv3-main">
                  <span className="hv3-what">{f.what}</span>
                  <span className="hv3-where">
                    {f.ref} · {f.where}
                  </span>
                </span>
                <span className="hv3-v">{f.v}</span>
              </li>
            ))}
          </ol>
        </div>
        {children}
      </div>
      {after}
    </section>
  );
}
