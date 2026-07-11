import { ImageResponse } from "next/og";

export const alt = "Play Grid Games — multiplayer browser games";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social share / Open Graph image */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 72,
          background: "linear-gradient(160deg, #241128 0%, #3B1F3D 40%, #B5502E 100%)",
          color: "#FFF8F0",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            marginBottom: 28,
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: "linear-gradient(145deg, #3B1F3D, #B5502E)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid rgba(255,233,168,0.35)",
            }}
          >
            <div
              style={{
                width: 0,
                height: 0,
                marginLeft: 6,
                borderTop: "14px solid transparent",
                borderBottom: "14px solid transparent",
                borderLeft: "24px solid #FFE9A8",
              }}
            />
          </div>
          <div
            style={{
              fontSize: 28,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "rgba(255,233,168,0.85)",
            }}
          >
            Free multiplayer
          </div>
        </div>
        <div
          style={{
            fontSize: 84,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
          }}
        >
          Play Grid Games
        </div>
        <div
          style={{
            marginTop: 24,
            fontSize: 32,
            color: "rgba(255,248,240,0.7)",
            maxWidth: 800,
            lineHeight: 1.35,
          }}
        >
          Real-time browser games. Create a room, share a code, play with friends.
        </div>
        <div
          style={{
            display: "flex",
            gap: 16,
            marginTop: 48,
          }}
        >
          {["Snake", "Ludo", "More soon"].map((label) => (
            <div
              key={label}
              style={{
                padding: "12px 22px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.15)",
                fontSize: 22,
                color: "rgba(255,248,240,0.85)",
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
