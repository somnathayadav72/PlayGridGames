import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Browser tab favicon — grid + play mark */
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #3B1F3D 0%, #6B2F3A 50%, #B5502E 100%)",
          borderRadius: 7,
          position: "relative",
        }}
      >
        {/* grid dots */}
        <div
          style={{
            position: "absolute",
            inset: 4,
            display: "flex",
            flexWrap: "wrap",
            gap: 3,
            opacity: 0.25,
          }}
        >
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              style={{
                width: 5,
                height: 5,
                borderRadius: 1,
                background: i === 0 ? "#5FD9C6" : i === 8 ? "#E85D75" : "#fff",
              }}
            />
          ))}
        </div>
        {/* play triangle */}
        <div
          style={{
            width: 0,
            height: 0,
            marginLeft: 3,
            borderTop: "7px solid transparent",
            borderBottom: "7px solid transparent",
            borderLeft: "12px solid #FFE9A8",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
