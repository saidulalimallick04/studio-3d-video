import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ChibiActor2D, type ActorMood } from "../characters/ChibiActor2D";
import { BangPianText } from "../components/BangPianText";
import { HinglishCaption2D } from "../components/HinglishCaption2D";
import { RewindFxOverlay } from "../components/RewindFxOverlay";
import { DriftingLeaf2D } from "../environments/CafeTerrace2D";
import {
  LandlordKnockBubble2D,
  MaggiPan2D,
  PolaroidFade2D,
  ROOF_PARAPET_Y,
  RooftopBackdrop2D,
  RooftopParapet2D,
  SharedEarphones2D,
} from "../environments/RooftopTapri2D";
import timelineRaw from "../../../../public/generated/ctrlz-ep03/timeline.json";
import manifestRaw from "../../../../projects/2d-chibi-anime/ctrlz-ep03.json";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOutBack = (t: number, s = 1.45) => {
  const u = t - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
};
const computeBlink = (tSec: number, seed: number, period = 2.7) => {
  const m = (tSec + seed) % period;
  if (m < 0.06) return m / 0.06;
  if (m < 0.14) return 1 - (m - 0.06) / 0.08;
  return 0;
};

interface BeatEntry {
  id: string;
  scene: string;
  speaker: "sami" | "tara" | "landlord" | null;
  captionText: string;
  audioFile: string | null;
  startMs: number;
  durationMs: number;
  leadInMs: number;
  audioDurationMs: number;
  startFrame: number;
  durationFrames: number;
  lipSync: number[];
}

interface EpTimeline {
  projectId: string;
  fps: number;
  totalFrames: number;
  totalDurationMs: number;
  beats: BeatEntry[];
}

const timeline = timelineRaw as EpTimeline;
const manifest = manifestRaw as {
  nextEpisodeTease: string;
  cast: Record<string, { name: string; badgeColor: string }>;
};

export const CTRLZ_EP03_FRAMES = timeline.totalFrames;

function getBeatById(id: string): BeatEntry {
  const b = timeline.beats.find((x) => x.id === id);
  if (!b) throw new Error(`Missing beat ${id}`);
  return b;
}

/**
 * CTRL+Z — Episode 3: "CTRL+Z ABUSE" (1080x1920, 9:16 Vertical @ 30fps, 1222 frames = 40.73s).
 * Features our upgraded **Cinematic Counterclockwise Analog Rewind Clock** in RewindFxOverlay!
 */
export const CtrlZEp03Composition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const b = useMemo(
    () => ({
      maggi: getBeatById("b1-maggi-burn"),
      rw1: getBeatById("b2-rewind-maggi"),
      landlord: getBeatById("b3-landlord"),
      title: getBeatById("b4-title-sting"),
      bad: getBeatById("b5-bad-joke"),
      deadpan: getBeatById("b6-tara-deadpan"),
      rw2: getBeatById("b7-rewind-joke"),
      good: getBeatById("b8-good-joke"),
      laugh: getBeatById("b9-tara-laugh"),
      ear: getBeatById("b10-earphone-share"),
      silence: getBeatById("b11-sami-silence"),
      freeze: getBeatById("b12-freeze-hit"),
    }),
    []
  );

  const isFreeze = frame >= b.freeze.startFrame;
  const visualFrame = isFreeze ? b.freeze.startFrame : frame;
  const timeSec = visualFrame / fps;

  const activeBeat = timeline.beats.find(
    (bt) => visualFrame >= bt.startFrame && visualFrame < bt.startFrame + bt.durationFrames
  );
  const getMouth = (speaker: "sami" | "tara") => {
    if (!activeBeat || activeBeat.speaker !== speaker) return 0;
    const localMs = ((visualFrame - activeBeat.startFrame) / fps) * 1000 - activeBeat.leadInMs;
    if (localMs < 0 || localMs > activeBeat.audioDurationMs) return 0;
    const idx = Math.floor((localMs / 1000) * fps);
    return activeBeat.lipSync[idx] ?? 0;
  };

  // --- Rewind Clock Windows ---
  const rw1SnapFrame = b.rw1.startFrame + 14;
  const rw1TapeStart = b.rw1.startFrame + 18;
  const rw1TapeEnd = b.rw1.startFrame + b.rw1.durationFrames - 2;

  const rw2SnapFrame = b.rw2.startFrame + 14;
  const rw2TapeStart = b.rw2.startFrame + 18;
  const rw2TapeEnd = b.rw2.startFrame + b.rw2.durationFrames - 2;

  const inRw1 = frame >= rw1TapeStart && frame < rw1TapeEnd;
  const inRw2 = frame >= rw2TapeStart && frame < rw2TapeEnd;
  const rewindAmount = inRw1
    ? Math.min(1, Math.min((frame - rw1TapeStart) / 5, (rw1TapeEnd - frame) / 7))
    : inRw2
    ? Math.min(1, Math.min((frame - rw2TapeStart) / 6, (rw2TapeEnd - frame) / 8))
    : 0;
  const rewindProgress = inRw1
    ? clamp01((frame - rw1TapeStart) / (rw1TapeEnd - rw1TapeStart))
    : inRw2
    ? clamp01((frame - rw2TapeStart) / (rw2TapeEnd - rw2TapeStart))
    : 0;
  const freezeAmount = isFreeze ? clamp01((frame - b.freeze.startFrame) / 8) : 0;

  // --- Camera framing ---
  let camScale = 1.0;
  let camX = Math.sin(timeSec * 1.4) * 5;
  let camY = Math.cos(timeSec * 1.1) * 4;
  if (visualFrame >= b.rw1.startFrame && visualFrame < rw1TapeStart) {
    camScale = 1.14;
    camX = 24;
    camY = 36;
  } else if (visualFrame >= b.rw2.startFrame && visualFrame < rw2TapeStart) {
    camScale = 1.18;
    camX = 48;
    camY = 44;
  } else if (visualFrame >= b.ear.startFrame && visualFrame < b.silence.startFrame) {
    camScale = 1.08;
  } else if (isFreeze) {
    camScale = 1.24;
    camX = 95;
    camY = 62;
  }

  // --- Maggi pan state (reverses charcoal -> golden yummy on Rewind 1!) ---
  const showMaggi = visualFrame < b.title.startFrame;
  let maggiBurnt = 1;
  if (inRw1) maggiBurnt = 1 - rewindProgress;
  else if (visualFrame >= rw1TapeEnd) maggiBurnt = 0;

  // --- SAMI state ---
  let samiX = visualFrame < b.title.startFrame ? 520 : 385;
  let samiY = 1230;
  let samiTorso = Math.sin(timeSec * 2.2) * 2;
  let samiHead = Math.sin(timeSec * 3.0) * 2.5;
  let samiMood: ActorMood = "neutral";
  let samiHandL = { x: samiX - 58, y: samiY - 24 };
  let samiHandR = { x: samiX + 60, y: samiY - 20 };
  let samiRightFront = false;
  let samiIsSnap = false;
  let samiSnapBurst = 0;
  let samiGlassesTilt = 0;
  let samiGlint = 0;
  let samiCrack = 0;

  if (visualFrame < b.rw1.startFrame) {
    samiMood = "awkward";
    samiGlassesTilt = -6;
    samiHandR = { x: samiX + 68, y: samiY - 96 };
  } else if ((visualFrame >= b.rw1.startFrame && visualFrame < rw1TapeStart) || (visualFrame >= b.rw2.startFrame && visualFrame < rw2TapeStart)) {
    const start = visualFrame < b.rw2.startFrame ? b.rw1.startFrame : b.rw2.startFrame;
    const snapF = visualFrame < b.rw2.startFrame ? rw1SnapFrame : rw2SnapFrame;
    samiRightFront = true;
    if (visualFrame < start + 8) {
      const gp = clamp01((visualFrame - start) / 7);
      samiMood = "cool";
      samiGlassesTilt = lerp(-12, 0, gp);
      samiHandR = { x: lerp(samiX + 82, samiX + 52, gp), y: lerp(samiY - 120, samiY - 148, gp) };
      samiGlint = clamp01((visualFrame - (start + 3)) / 5);
    } else {
      const sp = clamp01((visualFrame - (start + 8)) / 9);
      samiMood = "cool";
      samiIsSnap = true;
      samiHandR = { x: lerp(samiX + 52, samiX + 132, easeOutBack(sp)), y: lerp(samiY - 148, samiY - 116, sp) };
      samiSnapBurst = clamp01((visualFrame - snapF + 2) / 9);
    }
  } else if (visualFrame >= b.landlord.startFrame && visualFrame < b.title.startFrame) {
    // Duck behind parapet hiding from Landlord!
    const dk = smooth(clamp01((visualFrame - b.landlord.startFrame) / 14));
    samiY = 1230 + dk * 64;
    samiMood = "panic";
    samiGlassesTilt = -12;
  } else if (visualFrame >= b.bad.startFrame && visualFrame < b.deadpan.startFrame) {
    samiMood = "smirk";
    samiHandR = { x: samiX + 82, y: samiY - 88 + Math.sin(timeSec * 6) * 8 };
    samiRightFront = true;
  } else if (visualFrame >= b.deadpan.startFrame && visualFrame < b.rw2.startFrame) {
    samiMood = "awkward";
    samiGlassesTilt = -10;
    samiHandL = { x: samiX - 56, y: samiY - 118 };
  } else if (visualFrame >= b.good.startFrame && visualFrame < b.ear.startFrame) {
    samiMood = "cool";
    samiTorso = 4;
  } else if (visualFrame >= b.ear.startFrame && visualFrame < b.silence.startFrame) {
    samiX = 430;
    samiMood = "smirk";
  } else if (visualFrame >= b.silence.startFrame && !isFreeze) {
    samiX = 430;
    samiMood = "shock";
    samiGlassesTilt = -6;
  } else if (isFreeze) {
    samiX = 430;
    samiMood = "shock";
    samiGlassesTilt = -10;
    samiCrack = 1;
    samiHandL = { x: samiX - 78, y: samiY - 112 };
    samiHandR = { x: samiX + 80, y: samiY - 112 };
  }

  // --- TARA state (joins rooftop Scene 3 onward!) ---
  const showTara = visualFrame >= b.bad.startFrame && visualFrame < b.silence.startFrame;
  const taraShowFreeze = isFreeze;
  let taraX = visualFrame >= b.ear.startFrame ? 660 : 715;
  let taraY = 1230;
  let taraMood: ActorMood = "neutral";
  if (visualFrame >= b.deadpan.startFrame && visualFrame < rw2TapeEnd) {
    taraMood = "confused";
  } else if (visualFrame >= b.laugh.startFrame && visualFrame < b.ear.startFrame) {
    taraMood = "tease";
    taraY = 1230 - Math.abs(Math.sin(timeSec * 12)) * 9;
  } else if (visualFrame >= b.ear.startFrame && visualFrame < b.silence.startFrame) {
    taraMood = "smirk";
  } else if (isFreeze) {
    taraMood = "confused";
  }

  // Dramatic Polaroid macro reveal during b11-sami-silence!
  const showPolaroidMacro = visualFrame >= b.silence.startFrame && !isFreeze;
  const polaroidFade = showPolaroidMacro
    ? clamp01((visualFrame - (b.silence.startFrame + 14)) / 42)
    : isFreeze
    ? 1
    : 0;

  // Shared earphones cable connecting Sami & Tara
  const showEarphones = visualFrame >= b.ear.startFrame && visualFrame < b.silence.startFrame;

  const showTitleSting = visualFrame >= b.title.startFrame && visualFrame < b.title.startFrame + b.title.durationFrames;
  const titlePop = showTitleSting ? easeOutBack(clamp01((visualFrame - b.title.startFrame) / 14), 1.45) : 0;
  const showCaption = Boolean(activeBeat && activeBeat.speaker && activeBeat.captionText && !isFreeze);
  const speakerMeta = activeBeat?.speaker ? manifest.cast[activeBeat.speaker] : undefined;

  return (
    <AbsoluteFill style={{ backgroundColor: "#87A47B", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, #9AB68D 0%, #87A47B 56%, #6B8B62 100%)",
        }}
      />
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.08, pointerEvents: "none" }}>
        <filter id="ep3Grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed={Math.floor(visualFrame / 4)} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#ep3Grain)" />
      </svg>

      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px) scale(${camScale.toFixed(4)})`,
          transformOrigin: "50% 58%",
        }}
      >
        <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <RooftopBackdrop2D timeSec={timeSec} />
          <DriftingLeaf2D x0={160} y0={-20} timeSec={timeSec} speed={88} phase={0.2} size={0.95} />
          <DriftingLeaf2D x0={910} y0={-60} timeSec={timeSec} speed={76} phase={2.1} size={0.82} />

          {/* Behind-parapet actors */}
          {!showPolaroidMacro && (
            <ChibiActor2D
              actor="sami"
              hip={{ x: samiX, y: samiY }}
              scale={1.26}
              torsoAngleDeg={samiTorso}
              headAngleDeg={samiHead}
              mood={samiMood}
              handL={samiHandL}
              handR={samiHandR}
              showLegs={false}
              rightArmFront={samiRightFront}
              isSnapping={samiIsSnap}
              snapBurst={samiSnapBurst}
              glassesTiltDeg={samiGlassesTilt}
              glintProgress={samiGlint}
              glassesCrack={samiCrack}
              mouthOpen={getMouth("sami")}
              blink={computeBlink(timeSec, 0.3)}
              timeSec={timeSec}
            />
          )}

          {(showTara || taraShowFreeze) && (
            <ChibiActor2D
              actor="tara"
              hip={{ x: taraX, y: taraY }}
              scale={1.24}
              headAngleDeg={Math.sin(timeSec * 3.2) * 3}
              mood={taraMood}
              handL={{ x: taraX - 66, y: taraY - 26 }}
              handR={{ x: taraX + 58, y: taraY - 24 }}
              showLegs={false}
              mouthOpen={getMouth("tara")}
              blink={visualFrame >= b.deadpan.startFrame && visualFrame < b.rw2.startFrame ? 0 : computeBlink(timeSec, 0.9)}
              timeSec={timeSec}
            />
          )}

          {/* Golden sparkle burst when Tara laughs at the good joke! */}
          {visualFrame >= b.laugh.startFrame && visualFrame < b.laugh.startFrame + 38 && (
            <g transform={`translate(${taraX + 78}, ${taraY - 196}) scale(${(0.7 + Math.sin(timeSec * 12) * 0.15).toFixed(2)})`}>
              <path d="M 0,-26 L 7,-7 L 26,0 L 7,7 L 0,26 L -7,7 L -26,0 L -7,-7 Z" fill="#FFF08A" stroke="#1C1E1B" strokeWidth="4" />
            </g>
          )}

          {/* Wired white earphones draped between Sami & Tara */}
          {showEarphones && (
            <SharedEarphones2D x1={samiX + 64} y1={samiY - 142} x2={taraX - 64} y2={taraY - 142} timeSec={timeSec} />
          )}

          {/* Brick/concrete parapet wall */}
          {!showPolaroidMacro && <RooftopParapet2D />}

          {/* Smoking burnt Maggi pan on cold open */}
          {showMaggi && <MaggiPan2D x={340} y={ROOF_PARAPET_Y + 4} burntAmount={maggiBurnt} timeSec={timeSec} />}

          {/* Angry Landlord knock-knock comic bubble */}
          {visualFrame >= b.landlord.startFrame && visualFrame < b.title.startFrame && (
            <LandlordKnockBubble2D x={250} y={840} timeSec={timeSec} />
          )}
        </svg>

        {/* Dramatic Polaroid fade-to-white macro reveal (Cliffhanger b11) */}
        {showPolaroidMacro && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              paddingBottom: 150,
              pointerEvents: "none",
            }}
          >
            <div style={{ transform: "rotate(-3deg)" }}>
              <PolaroidFade2D fadeAmount={polaroidFade} size="lg" />
            </div>
          </div>
        )}

        {/* Small half-white Polaroid floating clearly above-left of Sami for continuity! */}
        {isFreeze && (
          <div
            style={{
              position: "absolute",
              left: 110,
              top: 670,
              transform: "rotate(-10deg)",
              pointerEvents: "none",
            }}
          >
            <PolaroidFade2D fadeAmount={1} size="sm" />
          </div>
        )}

        {/* Bulky BANG PIAN Title Sting (cleanly above fairy string lights!) */}
        {showTitleSting && (
          <div
            style={{
              position: "absolute",
              left: width / 2,
              top: 235,
              transform: `translate(-50%, -50%) scale(${Math.max(0.1, titlePop).toFixed(3)})`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
              pointerEvents: "none",
            }}
          >
            <BangPianText text="CTRL+Z" fill="#C7F23B" fontSize={186} depth={16} timeSec={timeSec} seed={1} letterSpacing={6} />
            <BangPianText text="EP 03 · CTRL+Z ABUSE" fill="#FFFFFF" fontSize={68} depth={9} timeSec={timeSec} seed={3} letterSpacing={4} />
          </div>
        )}
      </div>

      {/* UPGRADED Cinematic Counterclockwise Analog Rewind Clock + VHS Scanlines + Freeze Hit! */}
      <RewindFxOverlay
        rewindAmount={rewindAmount}
        rewindProgress={rewindProgress}
        freezeAmount={freezeAmount}
        nextEpisodeTease={manifest.nextEpisodeTease}
        frame={frame}
        timeSec={timeSec}
        showAnalogClock
      />

      {showCaption && (
        <HinglishCaption2D
          speakerLabel={speakerMeta?.name}
          speakerColor={speakerMeta?.badgeColor}
          text={activeBeat?.captionText ?? ""}
        />
      )}

      {/* Audio */}
      <Audio src={staticFile("audio/ctrlz-ep03/ctrlz-ep03-bed.wav")} volume={0.92} />
      {timeline.beats.map((bt) => {
        if (!bt.audioFile) return null;
        const leadFrames = Math.round((bt.leadInMs / 1000) * fps);
        const startF = bt.startFrame + leadFrames;
        const durF = Math.max(1, bt.durationFrames - leadFrames);
        return (
          <Sequence key={bt.id} from={startF} durationInFrames={durF}>
            <Audio src={staticFile(bt.audioFile)} volume={1.0} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
