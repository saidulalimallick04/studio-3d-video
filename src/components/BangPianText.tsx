import React from "react";

export interface BangPianTextProps {
  text: string;
  fill?: string;
  stroke?: string;
  extrudeColor?: string;
  fontSize?: number;
  depth?: number;
  /** Per-letter bounce phase in radians for subtle living motion */
  timeSec?: number;
  seed?: number;
  /** Optional reaction push on letter 0 ('S' when Sami leans on it!) */
  firstLetterPushX?: number;
  letterSpacing?: number;
}

const TILTS = [-5, 3, -2.5, 4.5, -3.5, 2, -4, 3];
const Y_OFF = [-4, 4, -2, 5, -3, 3, -5, 2];

/**
 * Chunky, tilted, 3D-extruded comic block letters matching the user's BANG PIAN reference:
 * thick #0B0908 ink contour, solid down-right black 3D extrusion, playful alternating tilts,
 * and continuous subtle breathing wobble so the typography stays alive.
 */
export const BangPianText: React.FC<BangPianTextProps> = ({
  text,
  fill = "#FFFFFF",
  stroke = "#0B0908",
  extrudeColor = "#0B0908",
  fontSize = 180,
  depth = 14,
  timeSec = 0,
  seed = 0,
  firstLetterPushX = 0,
  letterSpacing = 6,
}) => {
  const letters = Array.from(text);
  const layers = Array.from({ length: depth }, (_, i) => depth - i);

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: letterSpacing,
        fontFamily: '"Luckiest Guy", sans-serif',
        fontSize,
        lineHeight: 0.92,
        userSelect: "none",
      }}
    >
      {letters.map((ch, idx) => {
        if (ch === " ") {
          return <span key={idx} style={{ width: fontSize * 0.28, display: "inline-block" }} />;
        }
        const tilt = TILTS[(idx + seed) % TILTS.length];
        const yOff = Y_OFF[(idx + seed) % Y_OFF.length];
        const aliveBob = Math.sin(timeSec * 3.8 + idx * 0.9 + seed) * 2.6;
        const aliveTilt = Math.sin(timeSec * 2.6 + idx * 1.1) * 1.1;
        const pushX = idx === 0 ? firstLetterPushX : 0;

        // Hard 3D down-right extrusion via stacked CSS text-shadows (razor crisp at any scale!)
        const shadows = layers
          .map((d) => `${(d * 0.95).toFixed(1)}px ${(d * 1.15).toFixed(1)}px 0px ${extrudeColor}`)
          .join(", ");

        return (
          <span
            key={idx}
            style={{
              display: "inline-block",
              position: "relative",
              color: fill,
              WebkitTextStroke: `${Math.max(4, Math.round(fontSize * 0.068))}px ${stroke}`,
              paintOrder: "stroke fill",
              textShadow: shadows,
              transform: `translate(${pushX}px, ${(yOff + aliveBob).toFixed(1)}px) rotate(${(tilt + aliveTilt).toFixed(2)}deg)`,
              transformOrigin: "center bottom",
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};
