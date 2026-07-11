import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS home-screen / Apple touch icon */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #3B1F3D 0%, #6B2F3A 45%, #B5502E 100%)",
          borderRadius: 36,
          position: "relative",
        }}
      >
        {/* grid cells */}
        <div
          style={{
            position: "absolute",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            opacity: 0.9,
          }}
        >
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "#5FD9C6" }} />
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "rgba(255,255,255,0.12)" }} />
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "#8E7DE3" }} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "rgba(255,255,255,0.12)" }} />
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: "rgba(255,233,168,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            />
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "rgba(255,255,255,0.12)" }} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "rgba(255,255,255,0.12)" }} />
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "rgba(255,255,255,0.12)" }} />
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "#E85D75" }} />
          </div>
        </div>
        {/* play mark */}
        <div
          style={{
            width: 0,
            height: 0,
            marginLeft: 8,
            borderTop: "28px solid transparent",
            borderBottom: "28px solid transparent",
            borderLeft: "46px solid #FFE9A8",
            filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.35))",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
