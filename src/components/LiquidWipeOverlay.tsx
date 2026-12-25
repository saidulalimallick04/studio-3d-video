import React from "react";

export interface LiquidWipeProps {
  mode: "none" | "cover" | "reveal";
  /** 0..1 progress within the beat */
  progress: number;
}

/**
 * Frame-deterministic full-screen cel-shaded liquid wipe (ZERO fade-to-black!).
 * Colors match the blended Pathvex phone vortex: deep teal, warm amber, cream, and #0B0908 comic ink.
 */
export const LiquidWipeOverlay: React.FC<LiquidWipeProps> = ({ mode, progress }) => {
  if (mode === "none") return null;

  const p = Math.max(0, Math.min(1, progress));
  // cover: surges from bottom (118%) -> full screen (-15%) with wavy crest
  // reveal: parts downward from top (-15%) -> clears bottom (118%)
  const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const edgeY = mode === "cover" ? 115 - ease * 135 : -15 + ease * 135;
  const wavePhase = p * Math.PI * 5;

  const makeWavePath = (yOffset: number, amp: number, phase: number, closeTop: boolean) => {
    const base = edgeY + yOffset;
    const pts: string[] = [];
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const x = -6 + (i / steps) * 112;
      const wave =
        Math.sin((i / steps) * Math.PI * 2.8 + phase) * amp +
        Math.cos((i / steps) * Math.PI * 1.4 - phase * 0.7) * (amp * 0.45);
      pts.push(`${x.toFixed(1)},${(base + wave).toFixed(1)}`);
    }
    if (closeTop) {
      return `M -6,-10 L 106,-10 L ${pts.reverse().join(" L ")} Z`;
    }
    return `M ${pts.join(" L ")} L 106,125 L -6,125 Z`;
  };

  // While covering, liquid fills below the rising crest; while revealing, liquid drains below the falling crest.
  const fillBottom = true;
  const tealPath = makeWavePath(0, 7.2, wavePhase, !fillBottom);
  const amberPath = makeWavePath(9, 6.0, wavePhase + 1.4, !fillBottom);
  const creamPath = makeWavePath(18, 5.2, wavePhase + 2.6, !fillBottom);
  const inkStroke = "#0B0908";

  // Floating comic splash droplets above the leading crest (compensated 16:9 ratio so circles stay round on 9:16!)
  const drops = [
    { x: 16, y: edgeY - 10 - Math.sin(wavePhase) * 3.5, r: 3.4, c: "#E89A5D" },
    { x: 34, y: edgeY - 14 + Math.cos(wavePhase * 1.2) * 2.8, r: 2.3, c: "#F5EDE1" },
    { x: 56, y: edgeY - 12 - Math.sin(wavePhase + 1.1) * 4.0, r: 3.8, c: "#1D6E6B" },
    { x: 76, y: edgeY - 15 + Math.sin(wavePhase * 0.9) * 2.8, r: 2.6, c: "#E89A5D" },
    { x: 88, y: edgeY - 9 - Math.cos(wavePhase) * 2.5, r: 2.1, c: "#F5EDE1" },
  ];

  // Swirling glossy highlight ribbons visible while liquid coats most of the screen
  const swirlOpacity = Math.sin(Math.min(1, p) * Math.PI) * 0.65;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <path d={tealPath} fill="#1D6E6B" stroke={inkStroke} strokeWidth="1.2" />
        <path d={amberPath} fill="#E89A5D" stroke={inkStroke} strokeWidth="1.0" />
        <path d={creamPath} fill="#F5EDE1" stroke={inkStroke} strokeWidth="0.9" />
        {swirlOpacity > 0.05 && (
          <g opacity={swirlOpacity}>
            <path
              d={`M -10,${(edgeY + 34).toFixed(1)} Q 28,${(edgeY + 18).toFixed(1)} 52,${(edgeY + 42).toFixed(1)} T 112,${(edgeY + 32).toFixed(1)}`}
              fill="none"
              stroke="#1D6E6B"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d={`M -10,${(edgeY + 56).toFixed(1)} Q 35,${(edgeY + 70).toFixed(1)} 65,${(edgeY + 48).toFixed(1)} T 112,${(edgeY + 62).toFixed(1)}`}
              fill="none"
              stroke="#E89A5D"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d={`M -5,${(edgeY + 45).toFixed(1)} Q 40,${(edgeY + 32).toFixed(1)} 70,${(edgeY + 58).toFixed(1)} T 110,${(edgeY + 46).toFixed(1)}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity={0.7}
            />
          </g>
        )}
        {drops.map((d, i) => (
          <ellipse
            key={i}
            cx={d.x}
            cy={d.y}
            rx={d.r * 1.15}
            ry={d.r * 0.65}
            fill={d.c}
            stroke={inkStroke}
            strokeWidth="0.7"
          />
        ))}
      </svg>
    </div>
  );
};
