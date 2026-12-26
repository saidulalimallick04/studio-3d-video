import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { SamiRig2D } from "../characters/SamiRig2D";
import { BangPianText } from "../components/BangPianText";
import { GROUND_Y, SCENE_CX, bakeSamiSequence } from "../rig/samiTimeline";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Subtle comic dust puff rendered right on GROUND_Y for landings & impacts */
const DustPuff: React.FC<{ x: number; y: number; progress: number; flip?: boolean }> = ({
  x,
  y,
  progress,
  flip = false,
}) => {
  if (progress <= 0 || progress >= 1) return null;
  const dir = flip ? -1 : 1;
  const dx = progress * 82 * dir;
  const dy = -Math.sin(progress * Math.PI) * 26;
  const sc = 0.55 + progress * 0.85;
  const op = (1 - progress) * 0.85;
  return (
    <g transform={`translate(${x + dx}, ${y + dy}) scale(${sc})`} opacity={op}>
      <circle cx="0" cy="-10" r="21" fill="#E9E4D8" stroke="#1C1E1B" strokeWidth="4" />
      <circle cx={-16 * dir} cy="-4" r="14" fill="#E9E4D8" stroke="#1C1E1B" strokeWidth="3.5" />
    </g>
  );
};

/** Drifting cozy leaf (Image 1 vibe!) */
const DriftingLeaf: React.FC<{ x0: number; y0: number; timeSec: number; speed: number; phase: number; size: number }> = ({
  x0,
  y0,
  timeSec,
  speed,
  phase,
  size,
}) => {
  const driftX = Math.sin(timeSec * 1.4 + phase) * 58;
  const fallY = ((timeSec * speed + phase * 180) % 1220) - 80;
  const rot = Math.sin(timeSec * 2.1 + phase) * 32 + 24;
  return (
    <g transform={`translate(${x0 + driftX}, ${y0 + fallY}) rotate(${rot}) scale(${size})`} opacity="0.88">
      <path
        d="M 0,-26 C 22,-10 22,18 0,30 C -22,18 -22,-10 0,-26 Z"
        fill="#6D9161"
        stroke="#1C1E1B"
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path d="M 0,-18 L 0,24 M 0,-4 L 9,-10 M 0,6 L -9,0 M 0,14 L 8,9" fill="none" stroke="#1C1E1B" strokeWidth="2.8" strokeLinecap="round" />
    </g>
  );
};

/**
 * Pure 2D Skeletal Chibi Intro (`SamiIntro`, 1920x1080 @ 30fps, 270 frames = 9.0s).
 * Powered by open-source engines:
 * - **Anime.js v4** seekable timeline (`createTimeline({ autoplay: false })` + `spring()`)
 * - **Matter.js 0.20** deterministic 120 Hz rigid-body fall, bounce & floor contact
 * - **Analytic 2-bone IK** + **Verlet gravity drawstrings** + **hair spring oscillator**
 */
export const SamiIntroComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;

  // Bake full 270-frame physics + Anime.js timeline once deterministically!
  const baked = useMemo(() => bakeSamiSequence(), []);
  const idx = Math.max(0, Math.min(baked.frames.length - 1, frame));
  const pose = baked.frames[idx];

  const camScale = baked.camScale[idx];
  let camX = Math.sin(timeSec * 1.5) * 4;
  let camY = Math.cos(timeSec * 1.2) * 3;
  // Crisp floor-impact micro-shake when Matter.js ragdoll hits GROUND_Y!
  if (frame >= 204 && frame < 216) {
    const shk = (1 - (frame - 204) / 12) * 11;
    camX += Math.sin(frame * 15) * shk;
    camY += Math.cos(frame * 21) * shk * 0.75;
  }

  const showSami = frame >= 119 && frame < 198;
  const samiLeftX = baked.samiLeftX[idx];
  const samiScale = Math.max(0.02, baked.samiScale[idx]);
  const samiRot = baked.samiRot[idx];
  const sPushX = baked.sPushX[idx];
  const collapsePop = baked.collapsePop[idx];

  const showTitle = frame >= 224;
  const titlePop = Math.max(0.1, baked.titlePop[idx]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#7FA37C", overflow: "hidden" }}>
      {/* Soft muted sage-green sunlit vignette (Image 1 vibe!) */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 44%, #8FB28C 0%, #7FA37C 58%, #6B8D68 100%)",
        }}
      />

      {/* Subtle animated paper grain overlay */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.085, pointerEvents: "none" }}>
        <filter id="paperGrain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={Math.floor(frame / 4)} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#paperGrain)" />
      </svg>

      {/* Unified 1:1 World-Space Camera Layer */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px) scale(${camScale.toFixed(4)})`,
          transformOrigin: "50% 60%",
        }}
      >
        {/* Drifting Cozy Leaves */}
        <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <DriftingLeaf x0={290} y0={-40} timeSec={timeSec} speed={88} phase={0.4} size={1.1} />
          <DriftingLeaf x0={1610} y0={-80} timeSec={timeSec} speed={76} phase={2.1} size={0.95} />
          <DriftingLeaf x0={1390} y0={-20} timeSec={timeSec} speed={102} phase={4.0} size={0.78} />
        </svg>

        {/* Ground Contact Shadow derived directly from real foot/body clearance above GROUND_Y! */}
        <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <ellipse
            cx={pose.shadowX.toFixed(1)}
            cy={GROUND_Y + 4}
            rx={pose.shadowRx.toFixed(1)}
            ry={pose.shadowRy.toFixed(1)}
            fill={`rgba(34, 52, 32, ${pose.shadowAlpha.toFixed(2)})`}
          />
        </svg>

        {/* Giant Bulky 3D-Extruded "SAMI" — LEFT EDGE anchored cleanly at WALL_S_X (876px)! */}
        {showSami && (
          <div
            style={{
              position: "absolute",
              left: samiLeftX,
              top: GROUND_Y - 148,
              transform: `translate(0%, -50%) scale(${samiScale.toFixed(3)}) rotate(${samiRot.toFixed(1)}deg)`,
              transformOrigin: frame >= 186 ? "center center" : "left bottom",
              pointerEvents: "none",
            }}
          >
            <BangPianText
              text="SAMI"
              fill="#FFFFFF"
              fontSize={290}
              depth={16}
              timeSec={timeSec}
              firstLetterPushX={sPushX}
              letterSpacing={10}
            />
          </div>
        )}

        {/* Crisp speed lines during SAMI slide right */}
        {frame >= 120 && frame < 138 && (
          <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
            {[0, 1, 2].map((i) => (
              <line
                key={i}
                x1={SCENE_CX - 140 + (frame - 120) * 16}
                y1={GROUND_Y - 230 + i * 72}
                x2={SCENE_CX - 30 + (frame - 120) * 20}
                y2={GROUND_Y - 230 + i * 72}
                stroke="#FFFFFF"
                strokeWidth="7"
                strokeLinecap="round"
                opacity={1 - (frame - 120) / 18}
              />
            ))}
          </svg>
        )}

        {/* Collapse pop star right at center point when SAMI vanishes */}
        {collapsePop > 0.02 && collapsePop < 0.98 && (
          <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
            <g transform={`translate(${SCENE_CX}, ${GROUND_Y - 150}) scale(${0.4 + collapsePop * 1.4})`} opacity={1 - collapsePop}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <line
                  key={i}
                  x1="0"
                  y1="-18"
                  x2="0"
                  y2="-58"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  strokeLinecap="round"
                  transform={`rotate(${i * 60})`}
                />
              ))}
            </g>
          </svg>
        )}

        {/* 1:1 World-Space IK Skeletal Character Rig + Ground Dust Puffs */}
        <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <SamiRig2D pose={pose} />

          {/* Landing & impact dust puffs strictly along GROUND_Y! */}
          <DustPuff x={SCENE_CX} y={GROUND_Y} progress={clamp01((frame - 71) / 14)} />
          <DustPuff x={SCENE_CX} y={GROUND_Y} progress={clamp01((frame - 71) / 14)} flip />
          <DustPuff x={SCENE_CX - 90} y={GROUND_Y} progress={clamp01((frame - 205) / 16)} flip />
          <DustPuff x={SCENE_CX + 65} y={GROUND_Y} progress={clamp01((frame - 205) / 16)} />
        </svg>

        {/* Bulky BANG PIAN-Style Episode Title Card above horizontally reclining Sami */}
        {showTitle && (
          <div
            style={{
              position: "absolute",
              left: SCENE_CX,
              top: height * 0.31,
              transform: `translate(-50%, -50%) scale(${titlePop.toFixed(3)})`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
              pointerEvents: "none",
            }}
          >
            <BangPianText text="EPISODE 01" fill="#FFFFFF" fontSize={128} depth={12} timeSec={timeSec} seed={1} letterSpacing={6} />
            <BangPianText text="THE BEGINNING" fill="#C7F23B" fontSize={148} depth={14} timeSec={timeSec} seed={3} letterSpacing={5} />
          </div>
        )}
      </div>

      {/* Synchronized procedural BGM/SFX bed + crisp off-screen Hinglish crew voice line */}
      <Audio src={staticFile("audio/sami-intro/sami-intro-bed.wav")} volume={0.95} />
      <Sequence from={3} durationInFrames={70}>
        <Audio src={staticFile("audio/sami-intro/crew-cue.mp3")} volume={1.0} />
      </Sequence>
    </AbsoluteFill>
  );
};
