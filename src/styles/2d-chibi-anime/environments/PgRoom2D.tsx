import React from "react";

const INK = "#1C1E1B";

export const PG_DESK_TOP_Y = 1235;
export const PG_GROUND_Y = 1525;

/** Cozy Indian bachelor PG room interior (Sage Morning #7FA37C, Image 1 minimal ink style) */
export const PgRoomBackdrop2D: React.FC<{ timeSec: number }> = ({ timeSec }) => {
  const curtain = Math.sin(timeSec * 1.9) * 5;
  return (
    <g>
      {/* Subtle room baseboard & corner perspective line */}
      <rect x="0" y="1395" width="1080" height="530" fill="#6F906B" opacity="0.55" />
      <line x1="0" y1="1395" x2="1080" y2="1395" stroke="rgba(28,30,27,0.22)" strokeWidth="8" />

      {/* Left floating wooden shelf with grounded Maggi cup + tiny plant */}
      <g transform="translate(175, 765)">
        <rect x="-110" y="0" width="220" height="22" rx="7" fill="#8C6242" stroke={INK} strokeWidth="5" />
        <rect x="-82" y="22" width="14" height="32" rx="4" fill="#6A4830" stroke={INK} strokeWidth="4" />
        <rect x="68" y="22" width="14" height="32" rx="4" fill="#6A4830" stroke={INK} strokeWidth="4" />
        {/* Yellow instant-noodle cup sitting flat on shelf */}
        <path d="M -78,-58 L -32,-58 L -38,0 L -72,0 Z" fill="#F2C84B" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
        <rect x="-78" y="-36" width="46" height="14" fill="#D95338" stroke={INK} strokeWidth="2.8" />
        {/* Small grounded potted plant */}
        <path d="M 28,-40 L 76,-40 L 70,0 L 34,0 Z" fill="#C47B5A" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
        <path d="M 52,-40 C 18,-72 28,-112 52,-104 C 76,-112 86,-72 52,-40 Z" fill="#5D8453" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
      </g>

      {/* Fun minimal wall poster + RENT sticky note */}
      <g transform="translate(490, 610) rotate(-2)">
        <rect x="-76" y="-92" width="152" height="184" rx="10" fill="#FAF6EA" stroke={INK} strokeWidth="5" />
        <rect x="-26" y="-104" width="52" height="22" rx="4" fill="#E8C547" stroke={INK} strokeWidth="3.2" opacity="0.9" />
        <text x="0" y="-22" textAnchor="middle" fontFamily='"Luckiest Guy", sans-serif' fontSize="34" fill="#1C1E1B">
          SLEEP
        </text>
        <text x="0" y="18" textAnchor="middle" fontFamily='"Luckiest Guy", sans-serif' fontSize="34" fill="#C96A52">
          LATER
        </text>
        <path d="M -42,48 L 42,48 M -30,66 L 30,66" stroke="#CFCAC0" strokeWidth="6" strokeLinecap="round" />
      </g>
      {/* Taped RENT sticky note */}
      <g transform="translate(650, 742) rotate(5)">
        <rect x="-46" y="-44" width="92" height="88" rx="6" fill="#FFF08A" stroke={INK} strokeWidth="4.4" />
        <text x="0" y="-6" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="16" fill={INK}>
          RENT
        </text>
        <text x="0" y="18" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="18" fill="#C94B38">
          ₹5,000
        </text>
      </g>

      {/* Cozy right window with warm morning sunlight & gently swaying curtains */}
      <g transform="translate(880, 640)">
        <rect x="-92" y="-130" width="184" height="250" rx="18" fill="#DCE9C9" stroke={INK} strokeWidth="5.5" />
        <line x1="0" y1="-130" x2="0" y2="120" stroke={INK} strokeWidth="5" />
        <line x1="-92" y1="-12" x2="92" y2="-12" stroke={INK} strokeWidth="5" />
        {/* Soft sunlit beams */}
        <circle cx="-38" cy="-76" r="32" fill="#FFF6C2" opacity="0.7" />
        {/* Swaying side curtain */}
        <path
          d={`M -92,-130 L -54,-130 C ${-48 + curtain},-40 ${-68 + curtain},40 ${-58 + curtain},120 L -92,120 Z`}
          fill="#F5ECE0"
          stroke={INK}
          strokeWidth="4.8"
          strokeLinejoin="round"
        />
        <path
          d={`M 92,-130 L 54,-130 C ${48 - curtain},-40 ${68 - curtain},40 ${58 - curtain},120 L 92,120 Z`}
          fill="#F5ECE0"
          stroke={INK}
          strokeWidth="4.8"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
};

/** PG Wooden Study Desk (grounded on PG_GROUND_Y = 1525) */
export const PgDesk2D: React.FC = () => (
  <g>
    <ellipse cx="540" cy={PG_GROUND_Y + 8} rx="420" ry="26" fill="rgba(34, 52, 32, 0.28)" />
    <rect x="200" y={PG_DESK_TOP_Y + 28} width="26" height={PG_GROUND_Y - PG_DESK_TOP_Y - 28} rx="6" fill="#7A563B" stroke={INK} strokeWidth="5.5" />
    <rect x="854" y={PG_DESK_TOP_Y + 28} width="26" height={PG_GROUND_Y - PG_DESK_TOP_Y - 28} rx="6" fill="#7A563B" stroke={INK} strokeWidth="5.5" />
    <rect x="115" y={PG_DESK_TOP_Y} width="850" height="44" rx="14" fill="#A67650" stroke={INK} strokeWidth="6" />
    <line x1="150" y1={PG_DESK_TOP_Y + 14} x2="930" y2={PG_DESK_TOP_Y + 14} stroke="#BE8F68" strokeWidth="5" strokeLinecap="round" opacity="0.65" />
  </g>
);

/** Kabir's prank wooden chair with reversible snap-apart leg physics! */
export const BrokenChair2D: React.FC<{
  x: number;
  y: number;
  brokenProgress: number; // 0 = intact upright, 1 = cracked leg flying + seat collapsed!
}> = ({ x, y, brokenProgress }) => {
  const tilt = brokenProgress * -24;
  const dropY = brokenProgress * 34;
  const legOffX = brokenProgress * 46;
  const legRot = brokenProgress * 62;
  return (
    <g transform={`translate(${x.toFixed(1)}, ${(y + dropY).toFixed(1)}) rotate(${tilt.toFixed(1)})`}>
      {/* Backrest */}
      <rect x="-52" y="-128" width="104" height="58" rx="10" fill="#8C5F3B" stroke={INK} strokeWidth="5" />
      {/* Seat */}
      <rect x="-62" y="-36" width="124" height="22" rx="8" fill="#A67650" stroke={INK} strokeWidth="5" />
      {/* Intact left leg */}
      <rect x="-48" y="-14" width="18" height="106" rx="5" fill="#7D583C" stroke={INK} strokeWidth="4.8" />
      {/* Snapping prank right leg! */}
      <g transform={`translate(${(30 + legOffX).toFixed(1)}, -14) rotate(${legRot.toFixed(1)})`}>
        <rect x="0" y="0" width="18" height="106" rx="5" fill="#7D583C" stroke={INK} strokeWidth="4.8" />
        {brokenProgress > 0.15 && (
          <path d="M -8,0 L 22,-10" stroke="#FAF6EA" strokeWidth="5" strokeLinecap="round" />
        )}
      </g>
      {brokenProgress > 0.2 && (
        <g transform="translate(36, -34)" opacity={brokenProgress}>
          <line x1="0" y1="-6" x2="18" y2="-24" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
          <line x1="12" y1="6" x2="36" y2="2" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

/** Freelance Client Phone Call UI card cleanly on the right side of Sami's desk */
export const ClientCallBadge2D: React.FC<{
  x: number;
  y: number;
  state: "idle" | "ringing" | "fail" | "deal";
  timeSec: number;
}> = ({ x, y, state, timeSec }) => {
  const buzz = state === "ringing" ? Math.sin(timeSec * 46) * 3 : 0;
  return (
    <g transform={`translate(${(x + buzz).toFixed(1)}, ${y.toFixed(1)})`}>
      {state === "ringing" && (
        <circle
          cx="0"
          cy="0"
          r={48 + ((timeSec * 62) % 30)}
          fill="none"
          stroke="#C7F23B"
          strokeWidth="5"
          opacity={Math.max(0, 1 - ((timeSec * 62) % 30) / 30)}
        />
      )}
      <rect x="-26" y="-8" width="52" height="14" rx="5" fill="#2B2D2A" stroke={INK} strokeWidth="4" />
      {state !== "idle" && (
        <g transform="translate(0, -76)">
          <rect x="-124" y="-36" width="248" height="64" rx="18" fill="#FFFFFF" stroke={INK} strokeWidth="4.8" />
          <circle
            cx="-88"
            cy="-4"
            r="16"
            fill={state === "fail" ? "#D95B4A" : state === "deal" ? "#4F9B5F" : "#5C7BA6"}
            stroke={INK}
            strokeWidth="3.2"
          />
          <text x="-88" y="3" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="17" fill="#FFFFFF">
            {state === "fail" ? "✕" : state === "deal" ? "✓" : "C"}
          </text>
          <text x="16" y="-8" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="17.5" fill={INK}>
            {state === "fail" ? "Call Ended" : state === "deal" ? "Deal Done! ₹50k" : "Client Pitch"}
          </text>
          <text
            x="16"
            y="14"
            textAnchor="middle"
            fontFamily='"Inter", sans-serif'
            fontWeight="800"
            fontSize="13.5"
            fill={state === "fail" ? "#C94B38" : state === "deal" ? "#3D7E4A" : "#5C7BA6"}
          >
            {state === "fail" ? "No reply…" : state === "deal" ? "Advance Received" : "Incoming Call…"}
          </text>
        </g>
      )}
    </g>
  );
};

/** PG steel cutting-chai glass with rising steam */
export const ChaiGlass2D: React.FC<{ x: number; y: number; timeSec: number; seed?: number }> = ({
  x,
  y,
  timeSec,
  seed = 0,
}) => (
  <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
    {[-8, 6].map((ox, i) => {
      const rise = (timeSec * 38 + i * 24 + seed * 15) % 52;
      return (
        <path
          key={i}
          d={`M ${ox},${-46 - rise} Q ${ox + Math.sin(timeSec * 4.8 + i) * 7},${-58 - rise} ${ox - 3},${-68 - rise}`}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinecap="round"
          opacity={(1 - rise / 52) * 0.72}
        />
      );
    })}
    <path d="M -18,-42 L 18,-42 L 14,0 L -14,0 Z" fill="#EFE8D8" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    <path d="M -15,-30 L 15,-30 L 13,-4 L -13,-4 Z" fill="#9A5B34" />
    <line x1="-18" y1="-42" x2="18" y2="-42" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />
  </g>
);
