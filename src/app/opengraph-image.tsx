import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Crew — Code-First Developer Hiring";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0B0F1A 0%, #111827 50%, #0B0F1A 100%)",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Grid pattern overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.04) 1px, transparent 0)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Blue glow */}
        <div
          style={{
            position: "absolute",
            top: -80,
            left: "50%",
            transform: "translateX(-50%)",
            width: 800,
            height: 400,
            borderRadius: "50%",
            background: "radial-gradient(ellipse, rgba(37,99,235,0.18) 0%, transparent 70%)",
          }}
        />

        {/* Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 24,
            zIndex: 1,
            padding: "0 80px",
            textAlign: "center",
          }}
        >
          {/* Logo row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              marginBottom: 8,
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: "rgba(37,99,235,0.2)",
                border: "1.5px solid rgba(37,99,235,0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 30,
              }}
            >
              🐯
            </div>
            <span
              style={{
                fontSize: 32,
                fontWeight: 700,
                color: "rgba(255,255,255,0.9)",
                letterSpacing: "-0.02em",
              }}
            >
              crew
            </span>
          </div>

          {/* Headline */}
          <div
            style={{
              fontSize: 72,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              color: "white",
            }}
          >
            Hire developers{" "}
            <span
              style={{
                background: "linear-gradient(90deg, #2563EB, #60A5FA)",
                backgroundClip: "text",
                WebkitBackgroundClip: "text",
                color: "transparent",
              }}
            >
              by their code
            </span>
          </div>

          {/* Subtext */}
          <div
            style={{
              fontSize: 26,
              color: "rgba(156,163,175,0.9)",
              lineHeight: 1.4,
              maxWidth: 700,
            }}
          >
            GitHub signals surface before resumes. Reputation scores. Real contributions.
          </div>

          {/* Stats row */}
          <div
            style={{
              display: "flex",
              gap: 32,
              marginTop: 16,
            }}
          >
            {[
              { label: "Stars", value: "GitHub" },
              { label: "Repos", value: "Open Source" },
              { label: "Reputation", value: "Score" },
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: "12px 24px",
                  borderRadius: 12,
                  background: "rgba(37,99,235,0.1)",
                  border: "1px solid rgba(37,99,235,0.2)",
                }}
              >
                <span style={{ color: "#60A5FA", fontSize: 18, fontWeight: 700 }}>
                  {s.value}
                </span>
                <span style={{ color: "rgba(156,163,175,0.7)", fontSize: 14, marginTop: 2 }}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom URL */}
        <div
          style={{
            position: "absolute",
            bottom: 36,
            color: "rgba(75,85,99,0.8)",
            fontSize: 18,
          }}
        >
          crew.tinobritty.me
        </div>
      </div>
    ),
    { ...size }
  );
}
