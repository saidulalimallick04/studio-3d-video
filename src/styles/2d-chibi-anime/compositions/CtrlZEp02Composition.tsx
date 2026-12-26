import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ChibiActor2D, type ActorMood } from "../characters/ChibiActor2D";
import { BangPianText } from "../components/BangPianText";
import { HinglishCaption2D } from "../components/HinglishCaption2D";
import { RewindFxOverlay } from "../components/RewindFxOverlay";
import { DriftingLeaf2D, LaptopFacingSami2D } from "../environments/CafeTerrace2D";
import {
  BrokenChair2D,
  ChaiGlass2D,
  ClientCallBadge2D,
  PG_DESK_TOP_Y,
  PgDesk2D,
  PgRoomBackdrop2D,
} from "../environments/PgRoom2D";
import timelineRaw from "../../../../public/generated/ctrlz-ep02/timeline.json";
import manifestRaw from "../../../../projects/2d-chibi-anime/ctrlz-ep02.json";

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
  speaker: "sami" | "kabir" | "client" | null;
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

export const CTRLZ_EP02_FRAMES = timeline.totalFrames;

function getBeatById(id: string): BeatEntry {
  const b = timeline.beats.find((x) => x.id === id);
  if (!b) throw new Error(`Missing beat ${id}`);
  return b;
}

/**
 * CTRL+Z — Episode 2: "FREE TRIAL" (1080x1920, 9:16 Vertical @ 30fps, 1459 frames = 48.63s).
 * Style: 2d-chibi-anime (cozy bachelor PG room, broken chair prank + reversible repair,
 * freelance client pitch fail -> rewind -> Deal Done ₹50k -> Kabir forgets Sami cliffhanger!).
 */
export const CtrlZEp02Composition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const b = useMemo(
    () => ({
      doubt: getBeatById("b1-sami-doubt"),
      prank: getBeatById("b2-kabir-prank"),
      title: getBeatById("b3-title-sting"),
      test: getBeatById("b4-sami-test"),
      rw1: getBeatById("b5-rewind-chair"),
      cFail: getBeatById("b6-client-fail"),
      fumble: getBeatById("b7-sami-fumble"),
      rw2: getBeatById("b8-rewind-pitch"),
      ace: getBeatById("b9-sami-ace"),
      deal: getBeatById("b10-client-deal"),
      forget: getBeatById("b11-kabir-forget"),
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
  const getMouth = (speaker: "sami" | "kabir") => {
    if (!activeBeat || activeBeat.speaker !== speaker) return 0;
    const localMs = ((visualFrame - activeBeat.startFrame) / fps) * 1000 - activeBeat.leadInMs;
    if (localMs < 0 || localMs > activeBeat.audioDurationMs) return 0;
    const idx = Math.floor((localMs / 1000) * fps);
    return activeBeat.lipSync[idx] ?? 0;
  };

  // --- Key action timestamps ---
  const chairCrackFrame = b.doubt.startFrame + b.doubt.durationFrames - 7;
  const rw1SnapFrame = b.rw1.startFrame + 16;
  const rw1TapeStart = b.rw1.startFrame + 20;
  const rw1TapeEnd = b.rw1.startFrame + b.rw1.durationFrames - 3;

  const rw2SnapFrame = b.rw2.startFrame + 16;
  const rw2TapeStart = b.rw2.startFrame + 20;
  const rw2TapeEnd = b.rw2.startFrame + b.rw2.durationFrames - 3;

  const inRw1 = frame >= rw1TapeStart && frame < rw1TapeEnd;
  const inRw2 = frame >= rw2TapeStart && frame < rw2TapeEnd;
  const rewindAmount = inRw1
    ? Math.min(1, Math.min((frame - rw1TapeStart) / 5, (rw1TapeEnd - frame) / 7))
    : inRw2
    ? Math.min(1, Math.min((frame - rw2TapeStart) / 5, (rw2TapeEnd - frame) / 7))
    : 0;
  const rewindProgress = inRw1
    ? clamp01((frame - rw1TapeStart) / (rw1TapeEnd - rw1TapeStart))
    : inRw2
    ? clamp01((frame - rw2TapeStart) / (rw2TapeEnd - rw2TapeStart))
    : 0;
  const freezeAmount = isFreeze ? clamp01((frame - b.freeze.startFrame) / 8) : 0;

  // --- Camera Framing (zero fade-to-black!) ---
  let camScale = 1.0;
  let camX = Math.sin(timeSec * 1.4) * 5;
  let camY = Math.cos(timeSec * 1.1) * 4;
  if (visualFrame >= chairCrackFrame && visualFrame < chairCrackFrame + 14) {
    const sh = clamp01(1 - (visualFrame - chairCrackFrame) / 14) * 18;
    camX += Math.sin(visualFrame * 20) * sh;
    camY += Math.cos(visualFrame * 17) * sh * 0.8;
  } else if (visualFrame >= b.rw1.startFrame && visualFrame < rw1TapeStart) {
    camScale = 1.18;
    camX = 28;
    camY = 48;
  } else if (visualFrame >= b.rw2.startFrame && visualFrame < rw2TapeStart) {
    camScale = 1.2;
    camX = 32;
    camY = 52;
  } else if (visualFrame >= b.forget.startFrame && !isFreeze) {
    camScale = lerp(1.0, 1.12, smooth(clamp01((visualFrame - b.forget.startFrame) / 36)));
  } else if (isFreeze) {
    camScale = 1.28;
    camX = 105;
    camY = 66;
  }

  // --- Broken Chair physics (reverses cleanly on Rewind 1!) ---
  let chairBroken = 0;
  if (visualFrame >= chairCrackFrame && visualFrame < rw1TapeStart) {
    chairBroken = clamp01((visualFrame - chairCrackFrame) / 12);
  } else if (inRw1) {
    chairBroken = 1 - rewindProgress;
  }

  // --- Client phone call badge state (right side of desk, clear of laptop & hidden before Kabir!) ---
  let phoneState: "idle" | "ringing" | "fail" | "deal" = "idle";
  if (visualFrame >= b.cFail.startFrame && visualFrame < b.fumble.startFrame + b.fumble.durationFrames - 18) {
    phoneState = "ringing";
  } else if (visualFrame >= b.fumble.startFrame + b.fumble.durationFrames - 18 && visualFrame < rw2TapeStart) {
    phoneState = "fail";
  } else if (inRw2) {
    phoneState = rewindProgress < 0.5 ? "fail" : "ringing";
  } else if (visualFrame >= b.ace.startFrame && visualFrame < b.deal.startFrame + b.deal.durationFrames - 28) {
    phoneState = "ringing";
  } else if (visualFrame >= b.deal.startFrame + b.deal.durationFrames - 28 && visualFrame < b.forget.startFrame - 8) {
    phoneState = "deal";
  }

  // --- SAMI state ---
  let samiX = 430;
  let samiY = 1230;
  let samiTorso = Math.sin(timeSec * 2.2) * 2;
  let samiHead = Math.sin(timeSec * 3.0) * 2.5;
  let samiMood: ActorMood = "neutral";
  let samiHandL = { x: samiX - 56, y: samiY - 22 + Math.sin(timeSec * 5) * 5 };
  let samiHandR = { x: samiX + 58, y: samiY - 20 + Math.cos(timeSec * 4.8) * 5 };
  let samiRightFront = false;
  let samiIsSnap = false;
  let samiSnapBurst = 0;
  let samiGlassesTilt = 0;
  let samiGlint = 0;
  let samiCrack = 0;

  if (visualFrame < chairCrackFrame) {
    samiMood = "awkward";
    samiGlassesTilt = -5;
    samiHandL = { x: samiX - 58, y: samiY - 122 + Math.sin(timeSec * 12) * 4 };
  } else if (visualFrame < b.title.startFrame) {
    // Dropped down from broken chair prank (leaning clear of laptop so shocked eyes show!)
    const dp = clamp01((visualFrame - chairCrackFrame) / 10);
    samiX = 430 + dp * 44;
    samiY = 1230 + dp * 28;
    samiTorso = 12 * dp;
    samiHead = 10 * dp;
    samiMood = "shock";
    samiGlassesTilt = -16;
    samiHandL = { x: samiX - 88, y: samiY - 102 };
    samiHandR = { x: samiX + 90, y: samiY - 96 };
  } else if (visualFrame < b.rw1.startFrame) {
    samiMood = "smirk";
    samiGlassesTilt = -4;
    samiHandR = { x: samiX + 76, y: samiY - 92 };
    samiRightFront = true;
  } else if ((visualFrame >= b.rw1.startFrame && visualFrame < rw1TapeStart) || (visualFrame >= b.rw2.startFrame && visualFrame < rw2TapeStart)) {
    const start = visualFrame < b.rw2.startFrame ? b.rw1.startFrame : b.rw2.startFrame;
    const snapF = visualFrame < b.rw2.startFrame ? rw1SnapFrame : rw2SnapFrame;
    samiRightFront = true;
    if (visualFrame < start + 9) {
      const gp = clamp01((visualFrame - start) / 8);
      samiMood = "cool";
      samiGlassesTilt = lerp(-12, 0, gp);
      samiHandR = { x: lerp(samiX + 82, samiX + 52, gp), y: lerp(samiY - 120, samiY - 148, gp) };
      samiGlint = clamp01((visualFrame - (start + 4)) / 6);
    } else {
      const sp = clamp01((visualFrame - (start + 9)) / 10);
      samiMood = "cool";
      samiIsSnap = true;
      samiHandR = { x: lerp(samiX + 52, samiX + 132, easeOutBack(sp)), y: lerp(samiY - 148, samiY - 116, sp) };
      samiSnapBurst = clamp01((visualFrame - snapF + 2) / 9);
    }
  } else if (inRw1 || inRw2) {
    samiMood = "cool";
  } else if (visualFrame >= b.cFail.startFrame && visualFrame < b.rw2.startFrame) {
    samiMood = "awkward";
    samiGlassesTilt = -10;
    samiHandL = { x: samiX - 58, y: samiY - 118 };
    samiHandR = { x: samiX + 74, y: samiY - 96 };
  } else if (visualFrame >= b.ace.startFrame && visualFrame < b.forget.startFrame) {
    samiMood = visualFrame >= b.deal.startFrame ? "cool" : "smirk";
    samiTorso = 4;
    if (visualFrame >= b.deal.startFrame + 60) {
      // Celebratory fist pump on Deal Done!
      samiRightFront = true;
      samiHandR = { x: samiX + 94, y: samiY - 134 + Math.sin(timeSec * 12) * 8 };
    }
  } else if (visualFrame >= b.forget.startFrame && !isFreeze) {
    samiMood = "confused";
    samiGlassesTilt = -4;
    samiHandR = { x: samiX + 56, y: samiY - 18 };
  } else if (isFreeze) {
    samiMood = "shock";
    samiGlassesTilt = -10;
    samiCrack = 1;
    samiHandL = { x: samiX - 78, y: samiY - 112 };
    samiHandR = { x: samiX + 82, y: samiY - 112 };
  }

  // --- KABIR state (laughing prankster -> dead-serious blank memory!) ---
  const showKabirPrank = visualFrame >= b.prank.startFrame - 8 && visualFrame < b.title.startFrame;
  const showKabirCliff = visualFrame >= b.forget.startFrame - 10;
  const showKabir = showKabirPrank || showKabirCliff;
  let kabirX = 820;
  let kabirY = 1230;
  let kabirMood: ActorMood = "tease";
  let kabirBlink = computeBlink(timeSec, 1.3);
  if (showKabirPrank) {
    const enter = smooth(clamp01((visualFrame - (b.prank.startFrame - 8)) / 24));
    kabirX = lerp(1120, 745, enter);
    kabirY = 1230 - Math.abs(Math.sin(timeSec * 10)) * 10;
    kabirMood = "smirk";
  } else if (showKabirCliff) {
    const enter = smooth(clamp01((visualFrame - (b.forget.startFrame - 10)) / 32));
    kabirX = lerp(1120, 748, enter);
    kabirY = 1230;
    kabirMood = "confused"; // eerie dead-serious unblinking stare!
    kabirBlink = 0;
  }

  const showTitleSting = visualFrame >= b.title.startFrame && visualFrame < b.title.startFrame + b.title.durationFrames;
  const titlePop = showTitleSting ? easeOutBack(clamp01((visualFrame - b.title.startFrame) / 14), 1.45) : 0;
  const showCaption = Boolean(activeBeat && activeBeat.speaker && activeBeat.captionText && !isFreeze);
  const speakerMeta = activeBeat?.speaker ? manifest.cast[activeBeat.speaker] : undefined;

  return (
    <AbsoluteFill style={{ backgroundColor: "#7FA37C", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, #8FB28C 0%, #7FA37C 58%, #6B8D68 100%)",
        }}
      />
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.08, pointerEvents: "none" }}>
        <filter id="ep2Grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed={Math.floor(visualFrame / 4)} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#ep2Grain)" />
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
          <PgRoomBackdrop2D timeSec={timeSec} />
          <DriftingLeaf2D x0={865} y0={480} timeSec={timeSec} speed={68} phase={1.2} size={0.76} />

          {/* Broken wooden chair grounded flush on PG_GROUND_Y (1433 + 92 = 1525!) */}
          <BrokenChair2D x={430} y={1433} brokenProgress={chairBroken} />

          {/* SAMI */}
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
            blink={isFreeze ? 0.55 : computeBlink(timeSec, 0.25)}
            timeSec={timeSec}
          />

          {/* KABIR */}
          {showKabir && (
            <ChibiActor2D
              actor="kabir"
              hip={{ x: kabirX, y: kabirY }}
              scale={1.22}
              torsoAngleDeg={showKabirPrank ? -6 : 0}
              headAngleDeg={showKabirCliff ? 0 : Math.sin(timeSec * 6) * 4}
              mood={kabirMood}
              handL={{ x: kabirX - 64, y: showKabirPrank ? kabirY - 102 : kabirY - 24 }}
              handR={{ x: kabirX + 64, y: kabirY - 24 }}
              showLegs={false}
              mouthOpen={getMouth("kabir")}
              blink={kabirBlink}
              timeSec={timeSec}
            />
          )}

          {/* Wooden PG study desk + Laptop facing Sami + Client phone on right + Chai glasses! */}
          <PgDesk2D />
          <g transform={`translate(340, ${PG_DESK_TOP_Y + 4})`}>
            <LaptopFacingSami2D showScreen={false} />
          </g>
          <ClientCallBadge2D x={735} y={PG_DESK_TOP_Y + 2} state={phoneState} timeSec={timeSec} />
          <ChaiGlass2D x={515} y={PG_DESK_TOP_Y + 2} timeSec={timeSec} seed={0} />
          {showKabirCliff && <ChaiGlass2D x={605} y={PG_DESK_TOP_Y + 2} timeSec={timeSec} seed={1} />}
        </svg>

        {/* Bulky BANG PIAN Title Sting (clean upper wall clear of poster & window!) */}
        {showTitleSting && (
          <div
            style={{
              position: "absolute",
              left: width / 2,
              top: 325,
              transform: `translate(-50%, -50%) scale(${Math.max(0.1, titlePop).toFixed(3)})`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
              pointerEvents: "none",
            }}
          >
            <BangPianText text="CTRL+Z" fill="#C7F23B" fontSize={186} depth={16} timeSec={timeSec} seed={1} letterSpacing={6} />
            <BangPianText text="EP 02 · FREE TRIAL" fill="#FFFFFF" fontSize={72} depth={9} timeSec={timeSec} seed={3} letterSpacing={4} />
          </div>
        )}
      </div>

      {/* Diegetic Sepia VHS Rewind VFX + Hard Freeze-Frame Cliffhanger Hit */}
      <RewindFxOverlay
        rewindAmount={rewindAmount}
        rewindProgress={rewindProgress}
        freezeAmount={freezeAmount}
        nextEpisodeTease={manifest.nextEpisodeTease}
        frame={frame}
        timeSec={timeSec}
      />

      {showCaption && (
        <HinglishCaption2D
          speakerLabel={speakerMeta?.name}
          speakerColor={speakerMeta?.badgeColor}
          text={activeBeat?.captionText ?? ""}
        />
      )}

      {/* Audio */}
      <Audio src={staticFile("audio/ctrlz-ep02/ctrlz-ep02-bed.wav")} volume={0.92} />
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
