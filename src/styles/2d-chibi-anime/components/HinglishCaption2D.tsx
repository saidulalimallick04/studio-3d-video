import React from "react";

interface HinglishCaption2DProps {
  speakerLabel?: string;
  speakerColor?: string;
  text: string;
}

/**
 * Clean Reels/Shorts safe-zone Hinglish subtitle pill (no clutter, high legibility!).
 * Positioned right below the cafe table line (bottom: 225px) and clear of right-side icons.
 */
export const HinglishCaption2D: React.FC<HinglishCaption2DProps> = ({
  speakerLabel,
  speakerColor = "#6D9161",
  text,
}) => {
  if (!text) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 72,
        right: 112, // Reels/Shorts right-edge UI safe zone!
        bottom: 220,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(255, 252, 244, 0.94)",
          border: "5px solid #1C1E1B",
          borderRadius: 24,
          boxShadow: "6px 6px 0 #1C1E1B",
          padding: "16px 26px",
          maxWidth: 880,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
          textAlign: "center",
        }}
      >
        {speakerLabel && (
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: "50%",
                backgroundColor: speakerColor,
                border: "2.5px solid #1C1E1B",
                display: "inline-block",
              }}
            />
            <span
              style={{
                fontFamily: '"Inter", sans-serif',
                fontWeight: 900,
                fontSize: 24,
                letterSpacing: 1.5,
                textTransform: "uppercase",
                color: "#1C1E1B",
              }}
            >
              {speakerLabel}
            </span>
          </div>
        )}
        <div
          style={{
            fontFamily: '"Inter", sans-serif',
            fontWeight: 800,
            fontSize: 38,
            lineHeight: 1.24,
            color: "#1C1E1B",
            textWrap: "balance",
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};
