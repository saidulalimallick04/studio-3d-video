import React from "react";

const INK = "#1C1E1B";

export const ROOF_PARAPET_Y = 1235;
export const ROOF_GROUND_Y = 1525;

/** Cozy Indian apartment rooftop backdrop with distant skyline, water tank, & swaying string lights */
export const RooftopBackdrop2D: React.FC<{ timeSec: number }> = ({ timeSec }) => {
  const sway = Math.sin(timeSec * 1.7) * 6;
  return (
    <g>
      {/* Distant muted pastel city skyline */}
      <g opacity="0.28" fill="#50684D">
        <rect x="0" y="960" width="120" height="320" rx="4" />
        <rect x="140" y="880" width="95" height="400" rx="4" />
        <rect x="250" y="930" width="110" height="350" rx="4" />
        <rect x="380" y="840" width="130" height="440" rx="4" />
        <rect x="540" y="910" width="105" height="370" rx="4" />
        <rect x="665" y="860" width="125" height="420" rx="4" />
        <rect x="810" y="940" width="115" height="340" rx="4" />
        <rect x="945" y="895" width="140" height="385" rx="4" />
      </g>
      {/* Warm late-afternoon sun disk peeking through sage horizon */}
      <circle cx="835" cy="610" r="78" fill="#FFF3C4" opacity="0.42" />
      <circle cx="835" cy="610" r="52" fill="#FFF8DC" opacity="0.6" />

      {/* Gently swaying rooftop fairy string lights */}
      <path
        d={`M -20,380 Q 540,${470 + sway} 1100,360`}
        fill="none"
        stroke="rgba(28,30,27,0.55)"
        strokeWidth="5"
      />
      {[120, 260, 400, 540, 680, 820, 960].map((x, i) => {
        const t = x / 1080;
        const y = (1 - t) * (1 - t) * 380 + 2 * (1 - t) * t * (470 + sway) + t * t * 360;
        return (
          <g key={x} transform={`translate(${x}, ${y.toFixed(1)})`}>
            <circle cx="0" cy="14" r="22" fill="rgba(255,236,158,0.28)" />
            <circle cx="0" cy="14" r="9.5" fill={i % 2 === 0 ? "#FFF1AA" : "#FFE08A"} stroke={INK} strokeWidth="3.2" />
          </g>
        );
      })}
    </g>
  );
};

/** Brick/plaster rooftop parapet wall (props sit flat ON ROOF_PARAPET_Y = 1235!) */
export const RooftopParapet2D: React.FC = () => (
  <g>
    <rect x="0" y={ROOF_PARAPET_Y} width="1080" height="720" fill="#7D8F74" stroke={INK} strokeWidth="6" />
    {/* Coping concrete slab */}
    <rect x="-10" y={ROOF_PARAPET_Y} width="1100" height="46" rx="8" fill="#A4B09A" stroke={INK} strokeWidth="6" />
    <line x1="0" y1={ROOF_PARAPET_Y + 14} x2="1080" y2={ROOF_PARAPET_Y + 14} stroke="#C2CCB8" strokeWidth="4" opacity="0.6" />
    {/* Subtle vertical plaster joint lines */}
    {[220, 540, 860].map((x) => (
      <line key={x} x1={x} y1={ROOF_PARAPET_Y + 46} x2={x} y2="1920" stroke="rgba(28,30,27,0.12)" strokeWidth="5" />
    ))}
  </g>
);

/** Smoking burnt Maggi frying pan (turns golden & delicious during Rewind 1!) */
export const MaggiPan2D: React.FC<{
  x: number;
  y: number;
  burntAmount: number; // 1 = smoking charred black, 0 = fresh golden yummy!
  timeSec: number;
}> = ({ x, y, burntAmount, timeSec }) => (
  <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
    {/* Smoke puffs rising when burnt */}
    {burntAmount > 0.1 && (
      <g opacity={burntAmount * 0.82}>
        {[0, 1, 2].map((i) => {
          const rise = (timeSec * 65 + i * 32) % 110;
          return (
            <circle
              key={i}
              cx={Math.sin(timeSec * 4 + i * 2) * 18}
              cy={-48 - rise}
              r={18 + (rise / 110) * 20}
              fill="#555752"
              stroke={INK}
              strokeWidth="3.5"
              opacity={1 - rise / 110}
            />
          );
        })}
      </g>
    )}
    {/* Handle */}
    <rect x="44" y="-22" width="64" height="14" rx="7" fill="#3A3C38" stroke={INK} strokeWidth="4.4" />
    {/* Pan body */}
    <path d="M -56,-28 L 56,-28 L 48,0 L -48,0 Z" fill="#464A45" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    {/* Noodles inside (charcoal black -> golden yellow!) */}
    <ellipse
      cx="0"
      cy="-28"
      rx="46"
      ry="12"
      fill={burntAmount > 0.45 ? "#2B2622" : "#F5C645"}
      stroke={INK}
      strokeWidth="4"
    />
    {burntAmount <= 0.45 && (
      <path d="M -26,-30 Q -12,-38 0,-29 Q 14,-39 26,-30" fill="none" stroke="#E09A24" strokeWidth="4" strokeLinecap="round" />
    )}
  </g>
);

/** Angry Landlord knocking door bubble (cold open beat 2!) */
export const LandlordKnockBubble2D: React.FC<{ x: number; y: number; timeSec: number }> = ({ x, y, timeSec }) => {
  const jiggle = Math.sin(timeSec * 36) * 4;
  return (
    <g transform={`translate(${(x + jiggle).toFixed(1)}, ${y.toFixed(1)})`}>
      <rect x="-128" y="-56" width="256" height="92" rx="22" fill="#FFFFFF" stroke={INK} strokeWidth="5.5" />
      <text x="0" y="-14" textAnchor="middle" fontFamily='"Luckiest Guy", sans-serif' fontSize="34" fill="#C94B38">
        KNOCK! KNOCK!
      </text>
      <text x="0" y="20" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="22" fill={INK}>
        Landlord · RENT!
      </text>
    </g>
  );
};

/** Cute wired white earphones drooping gracefully between Sami & Tara! */
export const SharedEarphones2D: React.FC<{ x1: number; y1: number; x2: number; y2: number; timeSec: number }> = ({
  x1,
  y1,
  x2,
  y2,
  timeSec,
}) => {
  const midX = (x1 + x2) / 2;
  const sag = Math.max(y1, y2) + 86 + Math.sin(timeSec * 3.4) * 5;
  return (
    <g>
      <path
        d={`M ${x1},${y1} Q ${midX},${sag} ${x2},${y2}`}
        fill="none"
        stroke={INK}
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path
        d={`M ${x1},${y1} Q ${midX},${sag} ${x2},${y2}`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      {/* Left & right white earbuds */}
      <circle cx={x1} cy={y1} r="8" fill="#FFFFFF" stroke={INK} strokeWidth="3.8" />
      <circle cx={x2} cy={y2} r="8" fill="#FFFFFF" stroke={INK} strokeWidth="3.8" />
    </g>
  );
};

/** Pocket Polaroid photo of Sami & Tara that turns HALF BLANK WHITE on the cliffhanger! */
export const PolaroidFade2D: React.FC<{ fadeAmount: number; size?: "sm" | "lg" }> = ({ fadeAmount, size = "lg" }) => {
  const w = size === "lg" ? 420 : 210;
  const h = size === "lg" ? 490 : 245;
  return (
    <svg width={w} height={h} viewBox="0 0 320 380" style={{ overflow: "visible" }}>
      <rect x="8" y="10" width="304" height="362" rx="14" fill="rgba(28,30,27,0.55)" />
      <rect x="0" y="0" width="304" height="362" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="8" />
      {/* Photo frame */}
      <rect x="22" y="22" width="260" height="252" rx="6" fill="#B6CEAC" stroke={INK} strokeWidth="5" />
      {/* Sunset disk */}
      <circle cx="210" cy="76" r="28" fill="#F8D978" stroke={INK} strokeWidth="3.5" />

      {/* Tara (right half — stays intact!) */}
      <g transform="translate(198, 168)">
        <circle cx="0" cy="0" r="30" fill="#F5BE9E" stroke={INK} strokeWidth="4.5" />
        <path d="M -30,-6 Q 0,-40 30,-6 L 26,-20 Q 0,-44 -26,-20 Z" fill="#2B211E" stroke={INK} strokeWidth="3.6" />
        <circle cx="-10" cy="4" r="3.6" fill={INK} />
        <circle cx="10" cy="4" r="3.6" fill={INK} />
        <path d="M -8,15 Q 0,22 8,15" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
        <rect x="-26" y="30" width="52" height="58" rx="12" fill="#C96A52" stroke={INK} strokeWidth="4.5" />
      </g>

      {/* Sami (left half — turns faded pure white!) */}
      <g transform="translate(106, 168)">
        <circle cx="0" cy="0" r="30" fill="#F5BE9E" stroke={INK} strokeWidth="4.5" />
        <path d="M -30,-6 L -18,-36 L -2,-16 L 10,-34 L 24,-14 L 30,-6 Z" fill="#232522" stroke={INK} strokeWidth="3.6" />
        <circle cx="-10" cy="4" r="8" fill="rgba(255,255,255,0.4)" stroke={INK} strokeWidth="3" />
        <circle cx="10" cy="4" r="8" fill="rgba(255,255,255,0.4)" stroke={INK} strokeWidth="3" />
        <path d="M -8,17 Q 0,23 8,17" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
        <rect x="-26" y="30" width="52" height="58" rx="12" fill="#6D9161" stroke={INK} strokeWidth="4.5" />
      </g>

      {/* Dramatic BLEACHED WHITE tear creeping over the LEFT half of the Polaroid! */}
      {fadeAmount > 0.02 && (
        <g opacity={fadeAmount}>
          <path
            d={`M 22,22 L ${22 + 132 * fadeAmount},22 L ${18 + 148 * fadeAmount},110 L ${20 + 124 * fadeAmount},190 L ${22 + 138 * fadeAmount},274 L 22,274 Z`}
            fill="#FFFFFF"
            stroke="#A5A29A"
            strokeWidth="3.5"
            strokeDasharray="8 6"
          />
          {fadeAmount > 0.55 && (
            <text x="86" y="168" textAnchor="middle" fontFamily='"Luckiest Guy", sans-serif' fontSize="42" fill="#B5B1A8">
              ?
            </text>
          )}
        </g>
      )}

      {/* Handwritten Polaroid caption */}
      <text x="152" y="324" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="22" fill="#4A4741">
        Rooftop Song ♪
      </text>
      <text x="152" y="348" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="700" fontSize="14" fill="#9B968B">
        Memory #{fadeAmount > 0.5 ? "— ERASED" : "03"}
      </text>
    </svg>
  );
};
