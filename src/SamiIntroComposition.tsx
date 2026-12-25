import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { SamiChibi2D, type SamiPoseMode } from "./components/SamiChibi2D";
import { BangPianText } from "./components/BangPianText";
import { easeOutBack, getBlinkAmount } from "./three/easing";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Subtle comic dust puff rendered on landings & impacts */
const DustPuff: React.FC<{ x: number; y: number; progress: number; flip?: boolean }> = ({
  x,
  y,
  progress,
  flip = false,
}) => {
  if (progress <= 0 || progress >= 1) return null;
  const dir = flip ? -1 : 1;
  const dx = progress * 75 * dir;
  const dy = -Math.sin(progress * Math.PI) * 28;
  const sc = 0.5 + progress * 0.9;
  const op = (1 - progress) * 0.85;
  return (
    <g transform={`translate(${x + dx}, ${y + dy}) scale(${sc})`} opacity={op}>
      <circle cx="0" cy="0" r="22" fill="#E9E4D8" stroke="#1C1E1B" strokeWidth="4" />
      <circle cx={-16 * dir} cy="6" r="14" fill="#E9E4D8" stroke="#1C1E1B" strokeWidth="3.5" />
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
 * Pure 2D Chibi Intro Trial (`SamiIntro`, 1920x1080 @ 30fps, 270 frames = 9.0s).
 * Golden Rule: Character & world are NEVER frozen — lively motion on every frame!
 */
export const SamiIntroComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;
  const cx = width / 2;
  const groundY = height * 0.72;

  // --- Camera zoom & micro-shake ---
  let camScale = 1.0;
  let camX = Math.sin(timeSec * 1.5) * 4;
  let camY = Math.cos(timeSec * 1.2) * 3;
  if (frame >= 45 && frame < 120) {
    camScale = lerp(1.0, 1.12, smooth(clamp01((frame - 45) / 48)));
  } else if (frame >= 120 && frame < 150) {
    camScale = lerp(1.12, 1.0, smooth(clamp01((frame - 120) / 28)));
  } else if (frame >= 216 && frame < 224) {
    const shk = (1 - (frame - 216) / 8) * 14;
    camX += Math.sin(frame * 14) * shk;
    camY += Math.cos(frame * 19) * shk * 0.8;
  } else if (frame >= 225) {
    camScale = lerp(1.03, 1.0, smooth(clamp01((frame - 225) / 24)));
  }

  // --- Character choreography (pure function of frame) ---
  let mode: SamiPoseMode = "seated-back-left";
  let charX = cx;
  let charY = groundY - 96;
  let scaleX = 1.0;
  let scaleY = 1.0;
  let surprise = 0;
  let glassesOn = 0;
  let glassesTilt = 0;
  let glintProgress = 0;
  let snapProgress = 0;
  let armsCrossed = 0;
  let leanDeg = 0;
  let walkEnergy = 0;
  let mood: "busy" | "startled" | "cool" | "smirk" | "fall" | "dizzy" = "busy";
  let shadowRx = 104;
  let shadowRy = 22;
  let shadowX = cx;

  if (frame < 45) {
    // Beat 1: Seated on empty ground facing back-left, fidgeting continuously!
    mode = "seated-back-left";
    surprise = frame >= 34 ? easeOutBack(clamp01((frame - 34) / 6), 1.6) : 0;
    charY = groundY - 110;
    shadowRx = 112;
  } else if (frame < 81) {
    // Beat 2: Panic anticipation squash -> bouncy hop & spin -> land facing camera!
    const f = frame - 45;
    if (f < 6) {
      // Anticipation squash
      const sq = smooth(f / 6);
      scaleX = lerp(1.0, 1.24, sq);
      scaleY = lerp(1.0, 0.78, sq);
      mode = "seated-back-left";
      surprise = 1;
      charY = groundY - 110 + sq * 22;
    } else if (f < 27) {
      const jt = (f - 6) / 21;
      const arc = Math.sin(jt * Math.PI);
      charY = groundY - 116 - arc * 220;
      mode = jt < 0.3 ? "seated-back-left" : "jump-spin";
      mood = "startled";
      // Mid-air stretch then flip!
      scaleX = jt < 0.45 ? lerp(0.84, 0.14, jt / 0.45) : lerp(0.14, 1.0, (jt - 0.45) / 0.55);
      scaleY = 1.08 + arc * 0.12;
      shadowRx = lerp(108, 48, arc);
      shadowRy = lerp(22, 12, arc);
    } else {
      // Landing squash bounce
      const lt = (f - 27) / 9;
      const bounce = Math.sin(lt * Math.PI);
      mode = "front-action";
      mood = "startled";
      charY = groundY - 122 + bounce * 10;
      scaleX = 1.0 + bounce * 0.18;
      scaleY = 1.0 - bounce * 0.14;
      shadowRx = 96 + bounce * 18;
    }
  } else if (frame < 120) {
    // Beat 3: Slap glasses on (crooked -> straightened w/ glint!) -> cool smirk -> SNAP!
    mode = "front-action";
    charY = groundY - 122;
    shadowRx = 92;
    if (frame < 95) {
      glassesOn = smooth(clamp01((frame - 81) / 9));
      glassesTilt = frame < 91 ? -14 : lerp(-14, 0, clamp01((frame - 91) / 4));
      mood = "startled";
    } else {
      glassesOn = 1;
      glassesTilt = 0;
      mood = "cool";
      glintProgress = clamp01((frame - 94) / 10);
    }
    if (frame >= 100) {
      snapProgress = clamp01((frame - 100) / 18);
    }
  } else if (frame < 150) {
    // Beat 4: Shuffle left with bouncy steps as bulky SAMI bursts out & slides right!
    const t = smooth(clamp01((frame - 120) / 28));
    mode = "front-action";
    mood = "cool";
    glassesOn = 1;
    charX = lerp(cx, cx - 295, t);
    charY = groundY - 122 - Math.abs(Math.sin(t * Math.PI * 3)) * 18;
    walkEnergy = 1 - Math.abs(t * 2 - 1) * 0.3;
    snapProgress = Math.max(0, 1 - (frame - 120) / 10);
    shadowX = charX;
    shadowRx = 92;
  } else if (frame < 186) {
    // Beat 5: Casual lean on left edge of 'S' + crossed arms + rhythmic bounce & toe-tap!
    const lt = clamp01((frame - 150) / 10);
    mode = "front-action";
    mood = "smirk";
    glassesOn = 1;
    charX = cx - 295 + easeOutBack(lt, 1.3) * 44;
    charY = groundY - 122;
    leanDeg = easeOutBack(lt, 1.3) * 12;
    armsCrossed = clamp01((frame - 150) / 8);
    shadowX = charX + 10;
    shadowRx = 96;
  } else if (frame < 225) {
    // Beat 6: Lose backrest -> windmill fall sideways -> land flat horizontally in center!
    glassesOn = 1;
    if (frame < 194) {
      // Surprised split-second hang!
      mode = "front-action";
      mood = "fall";
      charX = cx - 251 + (frame - 186) * 4;
      charY = groundY - 124;
      leanDeg = lerp(12, 26, (frame - 186) / 8);
      shadowX = charX;
    } else if (frame < 216) {
      const ft = (frame - 194) / 22;
      mode = "fall-spin";
      mood = "fall";
      charX = lerp(cx - 219, cx, smooth(ft));
      charY = lerp(groundY - 124, groundY - 58, ft * ft);
      leanDeg = lerp(26, 90, smooth(ft));
      shadowX = charX;
      shadowRx = lerp(96, 156, ft);
      shadowRy = lerp(22, 19, ft);
    } else {
      // Horizontal bounce landing!
      const bt = (frame - 216) / 9;
      const bounce = Math.sin(bt * Math.PI);
      mode = "lying-flat";
      mood = "dizzy";
      charX = cx;
      charY = groundY - 56 - bounce * 18;
      scaleX = 1.0 + bounce * 0.1;
      scaleY = 1.0 - bounce * 0.08;
      shadowX = cx;
      shadowRx = 166;
      shadowRy = 20;
    }
  } else {
    // Beat 7: Alive horizontal hold under bulky episode title!
    mode = "lying-flat";
    mood = "dizzy";
    glassesOn = 1;
    charX = cx;
    charY = groundY - 56;
    shadowX = cx;
    shadowRx = 166;
    shadowRy = 20;
  }

  // --- Giant bulky "SAMI" reveal behind character -> slide right -> collapse to center point! ---
  let showSami = false;
  let samiX = cx;
  let samiScale = 1.0;
  let samiRot = 0;
  let sPushX = 0;
  let collapsePop = 0;
  if (frame >= 119 && frame < 198) {
    showSami = true;
    if (frame < 150) {
      const p = clamp01((frame - 119) / 26);
      const pop = easeOutBack(p, 1.4);
      samiX = lerp(cx, cx + 150, smooth(p));
      samiScale = Math.max(0.05, lerp(0.18, 1.0, pop));
    } else if (frame < 186) {
      samiX = cx + 150;
      // Subtle reaction push right when Sami leans onto 'S' at frame 152!
      const impact = clamp01((frame - 151) / 10);
      sPushX = Math.sin(impact * Math.PI) * 14 * (1 - impact * 0.4);
    } else {
      // Collapse/zoom inward into one single center point!
      const cp = clamp01((frame - 186) / 12);
      const e = cp * cp;
      samiX = lerp(cx + 150, cx, e);
      samiScale = Math.max(0.01, 1 - e);
      samiRot = e * 18;
      if (cp > 0.72) collapsePop = (cp - 0.72) / 0.28;
    }
  }

  // --- Bulky BANG PIAN-style Episode Title (Beat 7) ---
  const showTitle = frame >= 224;
  const titlePop = showTitle ? easeOutBack(clamp01((frame - 224) / 14), 1.45) : 0;

  // Natural blinking across idle/cool/smirk/lying frames
  const blink = getBlinkAmount(timeSec + 0.4, 2.7);

  // Subtle paper-grain noise pattern SVG data URI (matching Image 1!)
  const grainOpacity = 0.085;

  return (
    <AbsoluteFill style={{ backgroundColor: "#7FA37C", overflow: "hidden" }}>
      {/* Soft subtle radial sunlit vignette on muted sage-green background */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 44%, #8FB28C 0%, #7FA37C 58%, #6B8D68 100%)",
        }}
      />

      {/* Subtle animated paper grain overlay (pure SVG turbulence!) */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: grainOpacity, pointerEvents: "none" }}>
        <filter id="paperGrain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={Math.floor(frame / 4)} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#paperGrain)" />
      </svg>

      {/* Camera Layer */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px) scale(${camScale.toFixed(4)})`,
          transformOrigin: "50% 56%",
        }}
      >
        {/* Drifting Cozy Leaves (Image 1 vibe!) */}
        <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <DriftingLeaf x0={290} y0={-40} timeSec={timeSec} speed={88} phase={0.4} size={1.1} />
          <DriftingLeaf x0={1610} y0={-80} timeSec={timeSec} speed={76} phase={2.1} size={0.95} />
          <DriftingLeaf x0={1390} y0={-20} timeSec={timeSec} speed={102} phase={4.0} size={0.78} />
        </svg>

        {/* Ground Contact Shadow (gives solid empty-ground illusion!) */}
        <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <ellipse
            cx={shadowX}
            cy={groundY + 12}
            rx={shadowRx}
            ry={shadowRy}
            fill="rgba(36, 54, 34, 0.34)"
          />
        </svg>

        {/* Giant Bulky 3D-Extruded "SAMI" (behind character on snap -> slides right -> collapses to center!) */}
        {showSami && (
          <div
            style={{
              position: "absolute",
              left: samiX,
              top: groundY - 235,
              transform: `translate(-50%, -50%) scale(${samiScale.toFixed(3)}) rotate(${samiRot.toFixed(1)}deg)`,
              transformOrigin: "center center",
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
                x1={cx - 120 + (frame - 120) * 16}
                y1={groundY - 290 + i * 75}
                x2={cx - 20 + (frame - 120) * 20}
                y2={groundY - 290 + i * 75}
                stroke="#FFFFFF"
                strokeWidth="7"
                strokeLinecap="round"
                opacity={1 - (frame - 120) / 18}
              />
            ))}
          </svg>
        )}

        {/* Pop star right where SAMI collapses into one single center point! */}
        {collapsePop > 0 && collapsePop < 1 && (
          <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
            <g transform={`translate(${cx}, ${groundY - 235}) scale(${0.4 + collapsePop * 1.4})`} opacity={1 - collapsePop}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <line
                  key={i}
                  x1="0"
                  y1="-18"
                  x2="0"
                  y2="-56"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  strokeLinecap="round"
                  transform={`rotate(${i * 60})`}
                />
              ))}
            </g>
          </svg>
        )}

        {/* SAMI 2D Chibi Character Layer */}
        <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <g transform={`translate(${charX.toFixed(1)}, ${charY.toFixed(1)}) scale(1.22)`}>
            <SamiChibi2D
              mode={mode}
              timeSec={timeSec}
              surprise={surprise}
              glassesOn={glassesOn}
              glassesTilt={glassesTilt}
              glintProgress={glintProgress}
              snapProgress={snapProgress}
              armsCrossed={armsCrossed}
              leanDeg={leanDeg}
              walkEnergy={walkEnergy}
              mood={mood}
              blink={blink}
              scaleX={scaleX}
              scaleY={scaleY}
            />
          </g>

          {/* Landing & impact dust puffs */}
          <DustPuff x={cx} y={groundY} progress={clamp01((frame - 71) / 14)} />
          <DustPuff x={cx} y={groundY} progress={clamp01((frame - 71) / 14)} flip />
          <DustPuff x={cx - 80} y={groundY} progress={clamp01((frame - 216) / 18)} flip />
          <DustPuff x={cx + 80} y={groundY} progress={clamp01((frame - 216) / 18)} />
        </svg>

        {/* Bulky BANG PIAN-Style Episode Title Card above horizontally resting character! */}
        {showTitle && (
          <div
            style={{
              position: "absolute",
              left: cx,
              top: height * 0.31,
              transform: `translate(-50%, -50%) scale(${Math.max(0.1, titlePop).toFixed(3)})`,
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
