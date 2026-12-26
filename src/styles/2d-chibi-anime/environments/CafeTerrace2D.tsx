import React from "react";

const INK = "#1C1E1B";

export const CAFE_TABLE_TOP_Y = 1235;
export const CAFE_GROUND_Y = 1525;

/** Minimalist Image-1 drifting cozy leaf */
export const DriftingLeaf2D: React.FC<{
  x0: number;
  y0: number;
  timeSec: number;
  speed: number;
  phase: number;
  size: number;
}> = ({ x0, y0, timeSec, speed, phase, size }) => {
  const dx = Math.sin(timeSec * 1.4 + phase) * 44;
  const fy = ((timeSec * speed + phase * 240) % 2040) - 90;
  const rot = Math.sin(timeSec * 2.0 + phase) * 32 + 24;
  return (
    <g transform={`translate(${(x0 + dx).toFixed(1)}, ${(y0 + fy).toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${size})`} opacity="0.86">
      <path d="M 0,-26 C 22,-10 22,18 0,30 C -22,18 -22,-10 0,-26 Z" fill="#6D9161" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
      <path d="M 0,-18 L 0,24 M 0,-4 L 9,-10 M 0,6 L -9,0" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    </g>
  );
};

/** Cozy warm sage-green cafe terrace background + string lights + window arch */
export const CafeTerraceBackdrop2D: React.FC<{ timeSec: number }> = ({ timeSec }) => {
  const sway = Math.sin(timeSec * 1.8) * 3;
  return (
    <g>
      {/* Subtle sunlit arch behind the table */}
      <path
        d="M 180,1240 L 180,580 C 180,320 900,320 900,580 L 900,1240 Z"
        fill="rgba(255, 248, 224, 0.14)"
        stroke="rgba(28,30,27,0.14)"
        strokeWidth="6"
      />
      {/* Cozy terrace railing behind characters */}
      <line x1="0" y1="1145" x2="1080" y2="1145" stroke="rgba(28,30,27,0.22)" strokeWidth="10" />
      {[120, 300, 480, 660, 840, 1020].map((x) => (
        <line key={x} x1={x} y1="1145" x2={x} y2="1520" stroke="rgba(28,30,27,0.12)" strokeWidth="7" />
      ))}
      {/* Potted plant resting solidly on wooden sill bracket */}
      <g transform={`translate(115, 1138) rotate(${(sway * 0.4).toFixed(1)})`}>
        <rect x="-46" y="56" width="92" height="14" rx="5" fill="#7D583C" stroke={INK} strokeWidth="4.2" />
        <path d="M -28,12 L 28,12 L 22,58 L -22,58 Z" fill="#C47B5A" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M -6,12 C -46,-18 -40,-70 -8,-78 C 4,-40 0,-10 -6,12 Z" fill="#5D8453" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
        <path d="M 8,12 C 42,-18 48,-62 16,-74 C 4,-42 6,-12 8,12 Z" fill="#6D9161" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
      </g>
      {/* Warm hanging Edison bulb */}
      <g transform={`translate(880, 0) rotate(${(sway * 0.5).toFixed(1)})`}>
        <line x1="0" y1="0" x2="0" y2="275" stroke={INK} strokeWidth="4.5" />
        <circle cx="0" cy="300" r="64" fill="rgba(255, 224, 130, 0.16)" />
        <rect x="-12" y="268" width="24" height="18" rx="4" fill="#3B3D38" stroke={INK} strokeWidth="4" />
        <circle cx="0" cy="300" r="21" fill="#FFF0AE" stroke={INK} strokeWidth="4.5" />
      </g>
    </g>
  );
};

/** Wooden cafe terrace table (props placed ON CAFE_TABLE_TOP_Y = 1235!) */
export const CafeTable2D: React.FC = () => (
  <g>
    {/* Contact shadow under table */}
    <ellipse cx="540" cy={CAFE_GROUND_Y + 8} rx="420" ry="26" fill="rgba(34, 52, 32, 0.28)" />
    {/* Legs */}
    <rect x="210" y={CAFE_TABLE_TOP_Y + 28} width="26" height={CAFE_GROUND_Y - CAFE_TABLE_TOP_Y - 28} rx="6" fill="#7D583C" stroke={INK} strokeWidth="5.5" />
    <rect x="844" y={CAFE_TABLE_TOP_Y + 28} width="26" height={CAFE_GROUND_Y - CAFE_TABLE_TOP_Y - 28} rx="6" fill="#7D583C" stroke={INK} strokeWidth="5.5" />
    {/* Tabletop wood slab */}
    <rect x="115" y={CAFE_TABLE_TOP_Y} width="850" height="44" rx="14" fill="#A67650" stroke={INK} strokeWidth="6" />
    <line x1="150" y1={CAFE_TABLE_TOP_Y + 14} x2="930" y2={CAFE_TABLE_TOP_Y + 14} stroke="#BE8F68" strokeWidth="5" strokeLinecap="round" opacity="0.65" />
  </g>
);

/** Steaming ceramic masala chai mug with reversible spill/catch physics! */
export const ChaiMug2D: React.FC<{
  x: number;
  y: number;
  rotDeg?: number;
  steam?: number;
  spillProgress?: number; // 0 = dry upright, 1 = splashing brown chai onto table/sketchbook!
  timeSec: number;
}> = ({ x, y, rotDeg = 0, steam = 1, spillProgress = 0, timeSec }) => (
  <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
    {/* Rising steam wisps */}
    {steam > 0.05 && spillProgress < 0.2 && (
      <g opacity={steam * 0.72}>
        {[-12, 6].map((ox, i) => {
          const rise = ((timeSec * 42 + i * 28) % 62);
          return (
            <path
              key={i}
              d={`M ${ox},${-44 - rise} Q ${ox + Math.sin(timeSec * 5 + i) * 9},${-58 - rise} ${ox - 4},${-72 - rise}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity={1 - rise / 62}
            />
          );
        })}
      </g>
    )}
    {/* Chai coaster */}
    <ellipse cx="0" cy="2" rx="34" ry="8" fill="#8C5F3B" stroke={INK} strokeWidth="3.5" />

    {/* Splashing masala chai arcs & droplets (fully reversible during VHS rewind!) */}
    {spillProgress > 0.04 && (
      <g>
        <path
          d={`M 26,-16 Q ${55 + spillProgress * 95},${-48 + spillProgress * 12} ${85 + spillProgress * 155},${6}`}
          fill="none"
          stroke="#7A4424"
          strokeWidth={18 * (0.4 + spillProgress * 0.7)}
          strokeLinecap="round"
          opacity={Math.min(1, spillProgress * 1.4)}
        />
        <ellipse
          cx={110 + spillProgress * 145}
          cy={2}
          rx={24 + spillProgress * 64}
          ry={8 + spillProgress * 8}
          fill="#7A4424"
          stroke={INK}
          strokeWidth="3.5"
        />
        {[0, 1, 2, 3].map((i) => {
          const dx = 48 + i * 44 * spillProgress;
          const dy = -18 - Math.sin(spillProgress * Math.PI + i) * 44;
          return <circle key={i} cx={dx} cy={dy} r={6 + (i % 2) * 3} fill="#935530" stroke={INK} strokeWidth="2.6" />;
        })}
      </g>
    )}

    {/* Mug body */}
    <g transform={`rotate(${rotDeg.toFixed(1)}, 14, -2)`}>
      <path d="M 24,-34 C 46,-34 46,-8 24,-8" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M 24,-34 C 44,-34 44,-8 24,-8" fill="none" stroke="#F4EFE2" strokeWidth="4.2" strokeLinecap="round" />
      <rect x="-24" y="-44" width="48" height="44" rx="10" fill="#F4EFE2" stroke={INK} strokeWidth="4.8" />
      <rect x="-19" y="-39" width="38" height="9" rx="4" fill="#9A5B34" />
    </g>
  </g>
);

/** Tara's open spiral sketchbook — shows a cute rooftop doodle OR Sami's BLANK WHITE OUTLINE! */
export const SketchbookPage2D: React.FC<{
  blankSami?: boolean;
  stain?: number;
  zoomMode?: boolean;
}> = ({ blankSami = false, stain = 0, zoomMode = false }) => {
  const w = zoomMode ? 760 : 210;
  const h = zoomMode ? 560 : 120;
  return (
    <svg width={w} height={h} viewBox="0 0 380 280" style={{ overflow: "visible" }}>
      {/* Cream sketchbook spread */}
      <rect x="10" y="16" width="360" height="248" rx="16" fill="#C96A52" stroke={INK} strokeWidth="8" />
      <rect x="22" y="26" width="164" height="228" rx="8" fill="#FAF6EA" stroke={INK} strokeWidth="5" />
      <rect x="194" y="26" width="164" height="228" rx="8" fill="#FAF6EA" stroke={INK} strokeWidth="5" />
      {/* Spiral wire rings */}
      {[56, 98, 140, 182, 224].map((ry) => (
        <rect key={ry} x="178" y={ry - 6} width="24" height="12" rx="6" fill="#3B3D38" stroke={INK} strokeWidth="3.5" />
      ))}

      {/* Left page: tiny doodles + rooftop sky */}
      <text x="104" y="64" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="800" fontSize="14.5" fill="#6B6558">
        Rooftop · 2 yrs ago
      </text>
      <circle cx="96" cy="122" r="24" fill="#F6D87B" stroke={INK} strokeWidth="4" />
      <path d="M 40,200 L 164,200" stroke="#9B9382" strokeWidth="4" strokeDasharray="8 6" />
      <text x="104" y="232" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="700" fontSize="15" fill="#9E5643">
        ♥ 2 chai + sunset
      </text>

      {/* Right page: TARA + SAMI (turns BLANK EMPTY WHITE OUTLINE in Scene 6!) */}
      <g transform="translate(248, 142)">
        {/* Tara sketch (always intact!) */}
        <circle cx="62" cy="16" r="26" fill="#F5BE9E" stroke={INK} strokeWidth="4.2" />
        <path d="M 38,10 Q 62,-18 86,10 L 82,-6 Q 62,-24 42,-4 Z" fill="#2B211E" stroke={INK} strokeWidth="3.2" />
        <circle cx="53" cy="18" r="3.4" fill={INK} />
        <circle cx="71" cy="18" r="3.4" fill={INK} />
        <path d="M 55,28 Q 62,34 69,28" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        <rect x="40" y="42" width="44" height="44" rx="10" fill="#C96A52" stroke={INK} strokeWidth="4.2" />
      </g>

      <g transform="translate(226, 142)">
        {blankSami ? (
          /* EERIE BLANK WHITE EMPTY OUTLINE where Sami used to be! */
          <g>
            <circle cx="18" cy="16" r="26" fill="#FFFFFF" stroke="#8C877D" strokeWidth="4.2" strokeDasharray="7 5" />
            <rect x="-4" y="42" width="44" height="44" rx="10" fill="#FFFFFF" stroke="#8C877D" strokeWidth="4.2" strokeDasharray="7 5" />
            <text x="18" y="23" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="26" fill="#9B968B">
              ?
            </text>
          </g>
        ) : (
          /* Intact cute Sami drawing (olive hoodie + round glasses!) */
          <g>
            <circle cx="18" cy="16" r="26" fill="#F5BE9E" stroke={INK} strokeWidth="4.2" />
            <path d="M -8,8 L 0,-18 L 12,-4 L 22,-18 L 32,-2 L 42,-14 L 44,10 Z" fill="#232522" stroke={INK} strokeWidth="3" />
            <circle cx="9" cy="18" r="7" fill="rgba(255,255,255,0.4)" stroke={INK} strokeWidth="2.8" />
            <circle cx="27" cy="18" r="7" fill="rgba(255,255,255,0.4)" stroke={INK} strokeWidth="2.8" />
            <path d="M 12,30 Q 18,35 24,30" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <rect x="-4" y="42" width="44" height="44" rx="10" fill="#6D9161" stroke={INK} strokeWidth="4.2" />
          </g>
        )}
      </g>

      {/* Chai spill stain when ruined in Scene 3 */}
      {stain > 0.02 && (
        <g opacity={stain * 0.92}>
          <ellipse cx="220" cy="156" rx={85 * stain + 20} ry={60 * stain + 16} fill="#7A4424" />
          <ellipse cx="285" cy="196" rx={42 * stain + 8} ry={32 * stain + 6} fill="#935530" />
        </g>
      )}
    </svg>
  );
};

/** Laptop facing Sami (back-corner cold open shows rejection email!) */
export const LaptopFacingSami2D: React.FC<{ showScreen?: boolean }> = ({ showScreen = false }) =>
  showScreen ? (
    <g>
      {/* Back-corner angle showing glowing screen toward Sami */}
      <rect x="-112" y="-128" width="224" height="140" rx="12" fill="#2F332E" stroke={INK} strokeWidth="5.5" />
      <rect x="-98" y="-114" width="196" height="112" rx="6" fill="#FAF6EA" stroke={INK} strokeWidth="3.5" />
      <rect x="-82" y="-96" width="164" height="22" rx="4" fill="#D96B59" />
      <text x="0" y="-80" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="13" fill="#FFFFFF">
        Unfortunately…
      </text>
      <rect x="-80" y="-62" width="150" height="8" rx="4" fill="#CFCAC0" />
      <rect x="-80" y="-46" width="118" height="8" rx="4" fill="#CFCAC0" />
      <rect x="-80" y="-30" width="90" height="8" rx="4" fill="#E6B2AA" />
      <path d="M -134,12 L 134,12 L 116,28 L -116,28 Z" fill="#4E534C" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    </g>
  ) : (
    /* Front reverse view: laptop lid faces camera with minimal emblem! */
    <g>
      <rect x="-96" y="-108" width="192" height="106" rx="12" fill="#4E534C" stroke={INK} strokeWidth="5.2" />
      <circle cx="0" cy="-55" r="14" fill="#6D9161" stroke={INK} strokeWidth="3.5" />
      <rect x="-108" y="-4" width="216" height="14" rx="5" fill="#3B3E38" stroke={INK} strokeWidth="4.8" />
    </g>
  );

/** Mom incoming phone call badge floating subtly beside vibrating smartphone */
export const PhoneMomCall2D: React.FC<{ x: number; y: number; ringing: boolean; timeSec: number }> = ({
  x,
  y,
  ringing,
  timeSec,
}) => {
  const buzz = ringing ? Math.sin(timeSec * 48) * 3.5 : 0;
  return (
    <g transform={`translate(${(x + buzz).toFixed(1)}, ${y.toFixed(1)})`}>
      {ringing && (
        <circle
          cx="0"
          cy="0"
          r={48 + ((timeSec * 60) % 32)}
          fill="none"
          stroke="#C7F23B"
          strokeWidth="5"
          opacity={Math.max(0, 1 - ((timeSec * 60) % 32) / 32)}
        />
      )}
      <rect x="-24" y="-8" width="48" height="14" rx="5" fill="#2B2D2A" stroke={INK} strokeWidth="4" />
      {ringing && (
        <g transform="translate(0, -68)">
          <rect x="-86" y="-32" width="172" height="58" rx="16" fill="#FFFFFF" stroke={INK} strokeWidth="4.8" />
          <circle cx="-54" cy="-3" r="15" fill="#8C6D91" stroke={INK} strokeWidth="3" />
          <text x="-54" y="3" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="16" fill="#FFFFFF">
            M
          </text>
          <text x="14" y="-6" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="18" fill={INK}>
            Mom ❤️
          </text>
          <text x="14" y="14" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="700" fontSize="13" fill="#5D8453">
            Calling…
          </text>
        </g>
      )}
    </g>
  );
};
