"use client";

import { useEffect, useState } from "react";

// Suapan aktiviti contoh dalam hero. Baris yang diserlahkan bergerak sendiri setiap beberapa saat.
const FEED = [
  { t: "09:41", ref: "JOB-1042", what: "iPhone 15 OLED replacement", where: "Petaling Jaya", v: "RM 680" },
  { t: "09:42", ref: "TRF-0319", what: "Stock transfer HQ → Subang", where: "12 units", v: "Synced" },
  { t: "09:44", ref: "INV-1042", what: "E-invoice submitted", where: "MyInvois", v: "Valid" },
  { t: "09:47", ref: "JOB-1043", what: "Galaxy S24 battery", where: "Subang", v: "RM 240" },
  { t: "09:50", ref: "PAY-0526", what: "Payroll run approved", where: "110 staff", v: "Posted" },
];

export default function HeroFeed() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % FEED.length), 2200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="hero-dark-feed hero-fade" aria-label="Example activity from a live system">
      <div className="hero-dark-feed-head">
        <span>
          <i className="hero-dark-dot" aria-hidden="true" /> Live · 26 branches
        </span>
        <span>Today</span>
      </div>
      <ol>
        {FEED.map((f, i) => (
          <li key={f.ref} className={i === active ? "is-active" : undefined}>
            <span className="hero-dark-time">{f.t}</span>
            <span className="hero-dark-main">
              <span className="hero-dark-what">{f.what}</span>
              <span className="hero-dark-where">
                {f.ref} · {f.where}
              </span>
            </span>
            <span className="hero-dark-v">{f.v}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
