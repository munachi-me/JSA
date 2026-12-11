import { ImageResponse } from "next/og";

export const alt = "JSA — JavaScript Analytics";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#09090b",
          color: "#f4f4f5",
          padding: "72px 80px",
          fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div style={{ width: 76, height: 76, borderRadius: 20, background: "#f4f4f5", color: "#111113", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 58, fontWeight: 700, lineHeight: 1 }}>j</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: 1 }}>JSA</span>
            <span style={{ fontSize: 15, color: "#a1a1aa", letterSpacing: 3, textTransform: "uppercase" }}>JavaScript Analytics</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 62, fontWeight: 650, letterSpacing: -2.5, lineHeight: 1.08 }}><span>Make your data</span><span>mean something.</span></div>
          <div style={{ fontSize: 25, color: "#a1a1aa", lineHeight: 1.45, maxWidth: 900 }}>A local-first analytics platform for preparing data, calculating results with Numiq and visualising them with Numviz.</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, color: "#c7d2fe", fontSize: 18 }}>
          <span>Next.js</span><span style={{ color: "#3f3f46" }}>·</span><span>Numiq</span><span style={{ color: "#3f3f46" }}>·</span><span>Numviz</span><span style={{ color: "#3f3f46" }}>·</span><span>Local-first</span>
        </div>
      </div>
    ),
    size,
  );
}
