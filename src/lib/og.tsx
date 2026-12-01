import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/** Shared Open Graph card: drawing on the left, name and price on the right, on the drafting-paper ground. */
export function ogCard({ title, subtitle, price, art }: { title: string; subtitle: string; price?: string; art?: { svg: string; viewBox: string } }) {
  const src = art ? `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${art.viewBox}">${art.svg}</svg>`).toString("base64")}` : null;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#E8EBE4", fontFamily: "sans-serif" }}>
        <div style={{ width: 660, height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#F7F8F4", borderRight: "2px solid #C5CBC1" }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          {src ? <img src={src} width={620} height={465} /> : <div style={{ fontSize: 120, fontWeight: 800, color: "#22407A" }}>D</div>}
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 48px" }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: "#23262B", letterSpacing: -1 }}>Darukala</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 50, fontWeight: 800, color: "#23262B", lineHeight: 1.05 }}>{title}</div>
            <div style={{ fontSize: 26, color: "#4A4F57", marginTop: 16 }}>{subtitle}</div>
            {price && <div style={{ fontSize: 40, fontWeight: 700, color: "#22407A", marginTop: 24 }}>{price}</div>}
          </div>
          <div style={{ fontSize: 22, color: "#646A72" }}>Made to measure in Kanpur · free delivery and fitting</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
