import React from "react";
import { BangPianText } from "./BangPianText";

interface RewindFxOverlayProps {
  /** 0..1 active sepia VHS rewind intensity */
  rewindAmount: number;
  /** Progress inside rewind (0..1) so tape clock & analog hands spin cleanly counterclockwise */
  rewindProgress: number;
  /** 0..1 dramatic freeze-frame cliffhanger card */
  freezeAmount: number;
  nextEpisodeTease: string;
  frame: number;
  timeSec: number;
  /** Show the large cinematic counterclockwise analog clock during rewind (default true!) */
  showAnalogClock?: boolean;
}

/**
 * Diegetic VHS Sepia Rewind VFX with a **Cinematic Counterclockwise Analog Rewind Clock**,
 * radial reverse-time swirl lines, blank-white Polaroid memory flicker,
 * AND zero-fade-to-black Freeze-Frame Cliffhanger hit (`CTRL+Z…?`).
 */
export const RewindFxOverlay: React.FC<RewindFxOverlayProps> = ({
  rewindAmount,
  rewindProgress,
  freezeAmount,
  nextEpisodeTease,
  frame,
  timeSec,
  showAnalogClock = true,
}) => {
  const showPolaroidFlash = rewindProgress > 0.42 && rewindProgress < 0.66;
  const secBack = Math.max(0, Math.round((1 - rewindProgress) * 180));
  const mm = String(Math.floor(secBack / 60)).padStart(2, "0");
  const ss = String(secBack % 60).padStart(2, "0");

  // Smooth rapid counterclockwise acceleration -> crisp lock stop!
  const easedP = rewindProgress < 0.5
    ? 2 * rewindProgress * rewindProgress
    : 1 - Math.pow(-2 * rewindProgress + 2, 2) / 2;

  // Hand angles (negative = COUNTERCLOCKWISE!)
  const secondAngle = -easedP * 1080; // 3 full blistering backward revolutions!
  const minuteAngle = -easedP * 240 - 40;
  const hourAngle = -easedP * 48 - 120;

  // Clock pop scale (snaps cleanly into center-upper frame during reverse!)
  const clockScale = Math.min(1, rewindAmount * 1.15) * (0.86 + Math.sin(rewindAmount * Math.PI * 0.5) * 0.14);

  // Build SVG trailing sweep wedge behind the reversing minute/second hand
  const arcSpanDeg = Math.min(130, 35 + Math.sin(rewindProgress * Math.PI) * 100);
  const startRad = ((secondAngle - 90) * Math.PI) / 180;
  const endRad = ((secondAngle + arcSpanDeg - 90) * Math.PI) / 180;
  const R = 104;
  const x1 = Math.cos(startRad) * R;
  const y1 = Math.sin(startRad) * R;
  const x2 = Math.cos(endRad) * R;
  const y2 = Math.sin(endRad) * R;
  const largeArc = arcSpanDeg > 180 ? 1 : 0;
  const trailPath = `M 0,0 L ${x1.toFixed(1)},${y1.toFixed(1)} A ${R},${R} 0 ${largeArc},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`;

  return (
    <>
      {/* 1. Sepia VHS Rewind Filter + Tracking Scanlines */}
      {rewindAmount > 0.02 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `rgba(196, 152, 86, ${(rewindAmount * 0.38).toFixed(3)})`,
            mixBlendMode: "multiply",
            pointerEvents: "none",
          }}
        />
      )}
      {rewindAmount > 0.02 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(255,248,228,0.12) 0px, rgba(255,248,228,0.12) 3px, rgba(0,0,0,0.08) 3px, rgba(0,0,0,0.08) 7px)",
            opacity: rewindAmount,
            transform: `translateY(${((frame * 17) % 14) - 7}px)`,
            pointerEvents: "none",
          }}
        />
      )}

      {/* 2. Cinematic Counterclockwise Analog Rewind Clock + Radial Speed Swirl */}
      {showAnalogClock && rewindAmount > 0.06 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 250,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            opacity: Math.min(1, rewindAmount * 1.15),
            transform: `scale(${clockScale.toFixed(3)})`,
            pointerEvents: "none",
          }}
        >
          <svg width="540" height="540" viewBox="-230 -230 460 460" style={{ overflow: "visible" }}>
            {/* Counterclockwise curved rewind arrows orbiting outside the clock! */}
            {[0, 120, 240].map((base) => {
              const rot = base - easedP * 360;
              return (
                <g key={base} transform={`rotate(${rot.toFixed(1)})`}>
                  <path
                    d="M 148,-24 A 150,150 0 0,0 108,-102"
                    fill="none"
                    stroke="#FAF6EA"
                    strokeWidth="9"
                    strokeLinecap="round"
                    opacity="0.88"
                  />
                  {/* Arrowhead pointing counterclockwise */}
                  <polygon points="96,-112 124,-104 106,-86" fill="#C7F23B" stroke="#1C1E1B" strokeWidth="3.2" strokeLinejoin="round" />
                </g>
              );
            })}

            {/* Hard comic drop shadow */}
            <circle cx="10" cy="12" r="126" fill="rgba(28,30,27,0.75)" />
            {/* Thick inked bezel */}
            <circle cx="0" cy="0" r="126" fill="#2A2D28" stroke="#1C1E1B" strokeWidth="9" />
            {/* Cream parchment clock dial */}
            <circle cx="0" cy="0" r="110" fill="#FAF6EA" stroke="#1C1E1B" strokeWidth="6" />

            {/* Electric-lime reverse-time sweep trail wedge! */}
            <path d={trailPath} fill="#C7F23B" opacity="0.34" />

            {/* Crisp 12-hour tick marks */}
            {Array.from({ length: 12 }).map((_, i) => {
              const isMajor = i % 3 === 0;
              return (
                <line
                  key={i}
                  x1="0"
                  y1={isMajor ? -98 : -94}
                  x2="0"
                  y2={isMajor ? -78 : -84}
                  stroke="#1C1E1B"
                  strokeWidth={isMajor ? 7 : 4}
                  strokeLinecap="round"
                  transform={`rotate(${i * 30})`}
                />
              );
            })}

            {/* Bold Roman/comic cardinal markers */}
            <text x="0" y="-56" textAnchor="middle" fontFamily='"Luckiest Guy", sans-serif' fontSize="24" fill="#1C1E1B">
              12
            </text>
            <text x="64" y="8" textAnchor="middle" fontFamily='"Luckiest Guy", sans-serif' fontSize="24" fill="#1C1E1B">
              3
            </text>
            <text x="0" y="72" textAnchor="middle" fontFamily='"Luckiest Guy", sans-serif' fontSize="24" fill="#1C1E1B">
              6
            </text>
            <text x="-64" y="8" textAnchor="middle" fontFamily='"Luckiest Guy", sans-serif' fontSize="24" fill="#1C1E1B">
              9
            </text>

            {/* Small diegetic "CTRL+Z" dial stamp */}
            <text x="0" y="38" textAnchor="middle" fontFamily='"Inter", sans-serif' fontWeight="900" fontSize="14" fill="#7D786C" letterSpacing="2">
              CTRL+Z
            </text>

            {/* Hour hand (reversing counterclockwise!) */}
            <line
              x1="0"
              y1="10"
              x2="0"
              y2="-54"
              stroke="#1C1E1B"
              strokeWidth="12"
              strokeLinecap="round"
              transform={`rotate(${hourAngle.toFixed(1)})`}
            />
            {/* Minute hand (reversing counterclockwise!) */}
            <line
              x1="0"
              y1="14"
              x2="0"
              y2="-80"
              stroke="#2C302B"
              strokeWidth="8"
              strokeLinecap="round"
              transform={`rotate(${minuteAngle.toFixed(1)})`}
            />
            {/* Rapid red-terracotta/lime second hand whipping counterclockwise! */}
            <line
              x1="0"
              y1="20"
              x2="0"
              y2="-94"
              stroke="#C94B38"
              strokeWidth="5.5"
              strokeLinecap="round"
              transform={`rotate(${secondAngle.toFixed(1)})`}
            />
            {/* Center pin */}
            <circle cx="0" cy="0" r="10" fill="#C7F23B" stroke="#1C1E1B" strokeWidth="4.5" />
          </svg>
        </div>
      )}

      {/* 3. Tape Counter + Brief Blank-White Polaroid Memory Flicker */}
      {rewindAmount > 0.15 && (
        <div
          style={{
            position: "absolute",
            top: 118,
            left: 72,
            right: 72,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            opacity: rewindAmount,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(28,30,27,0.88)",
              color: "#C7F23B",
              fontFamily: '"Inter", sans-serif',
              fontWeight: 900,
              fontSize: 38,
              padding: "10px 24px",
              borderRadius: 16,
              border: "4px solid #F5EFE2",
              letterSpacing: 3,
              boxShadow: "5px 5px 0 #1C1E1B",
            }}
          >
            ⏪ {mm}:{ss}
          </div>
          {showPolaroidFlash && (
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "5px solid #1C1E1B",
                borderRadius: 8,
                padding: "10px 10px 26px 10px",
                transform: `rotate(${Math.sin(frame * 2.1) * 6}deg)`,
                boxShadow: "6px 6px 0 #1C1E1B",
              }}
            >
              <div style={{ width: 92, height: 74, backgroundColor: "#ECECE8", border: "3px dashed #999" }} />
            </div>
          )}
        </div>
      )}

      {/* 4. Hard Freeze-Frame Cliffhanger Hit (Zero fade-to-black!) */}
      {freezeAmount > 0.02 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(ellipse at 50% 48%, rgba(28,30,27,0.12) 0%, rgba(20,22,20,0.58) 100%)",
            opacity: freezeAmount,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "210px 60px 240px 60px",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              transform: `scale(${(0.75 + freezeAmount * 0.28).toFixed(3)}) translateX(${Math.sin(frame * 13) * (1 - freezeAmount) * 18}px)`,
            }}
          >
            <BangPianText text="CTRL+Z…?" fill="#C7F23B" fontSize={148} depth={14} timeSec={timeSec} seed={2} letterSpacing={4} />
          </div>

          <div
            style={{
              backgroundColor: "#FFFFFF",
              color: "#1C1E1B",
              fontFamily: '"Inter", sans-serif',
              fontWeight: 900,
              fontSize: 40,
              padding: "16px 38px",
              borderRadius: 999,
              border: "6px solid #1C1E1B",
              boxShadow: "8px 8px 0 #1C1E1B",
              transform: `translateY(${((1 - freezeAmount) * 40).toFixed(1)}px) rotate(-1.5deg)`,
            }}
          >
            {nextEpisodeTease}
          </div>
        </div>
      )}
    </>
  );
};
