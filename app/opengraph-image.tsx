// Dijana sekali masa build (diperlukan untuk static export).
export const dynamic = "force-static";

import { ImageResponse } from "next/og";
import { mark } from "@/components/Mark";
import { intro, site } from "@/lib/content";

export const alt = `${site.name} — Systems, websites and landing pages`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#ffffff",
          color: "#0a0a0a",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-end", fontSize: 42, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1 }}>
            <svg width="25" height="28" viewBox={`0 0 ${mark.width} ${mark.height}`} style={{ marginRight: 5, marginBottom: 5 }}>
              <path fill="#0a0a0a" d={mark.top} />
              <path fill="#0a0a0a" d={mark.bottom} />
            </svg>
            <span>{site.short}</span>
          </div>
          <div style={{ fontSize: 22, color: "#5f5f5f" }}>{site.location}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 76,
              fontWeight: 700,
              lineHeight: 0.96,
              letterSpacing: "-0.045em",
            }}
          >
            <span>I build the software</span>
            <span>your business</span>
            <span style={{ display: "flex", alignSelf: "flex-start", background: "#ffe23d", padding: "0 16px 10px", marginLeft: -16, marginTop: 16 }}>
              runs on.
            </span>
          </div>
          <div style={{ fontSize: 28, color: "#5f5f5f", maxWidth: 880, lineHeight: 1.35 }}>
            {intro}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #0a0a0a",
            paddingTop: 24,
            fontSize: 22,
            color: "#0a0a0a",
          }}
        >
          <span>ERP systems · Websites · Landing pages</span>
          <span style={{ color: "#5f5f5f" }}>SAP · Laravel · Next.js</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
