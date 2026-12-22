import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "NFC Facile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "#ffd51f",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "flex-end",
          padding: "72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 22, fontWeight: 700, color: "#16203a", marginBottom: 18 }}>
          NFC Facile
        </div>
        <div style={{ fontSize: 72, fontWeight: 800, color: "#16203a", letterSpacing: "-3px", lineHeight: 0.95 }}>
          Tag NFC programmati, pronti all’uso
        </div>
        <div style={{ marginTop: 24, fontSize: 24, color: "#16203a" }}>
          Sticker, tessere, braccialetti e lettori
        </div>
      </div>
    ),
    { ...size }
  );
}
