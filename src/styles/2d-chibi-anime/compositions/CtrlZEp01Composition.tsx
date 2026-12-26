import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ChibiActor2D, type ActorMood } from "../characters/ChibiActor2D";
import { BangPianText } from "../components/BangPianText";
import { HinglishCaption2D } from "../components/HinglishCaption2D";
import { RewindFxOverlay } from "../components/RewindFxOverlay";
import {
  CAFE_GROUND_Y,
  CAFE_TABLE_TOP_Y,
  CafeTable2D,
  CafeTerraceBackdrop2D,
  ChaiMug2D,
  DriftingLeaf2D,
  LaptopFacingSami2D,
  PhoneMomCall2D,
  SketchbookPage2D,
} from "../environments/CafeTerrace2D";
import timelineRaw from "../../../../public/generated/ctrlz-ep01/timeline.json";
import manifestRaw from "../../../../projects/2d-chibi-anime/ctrlz-ep01.json";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOutBack = (t: number, s = 1.45) => {
  const u = t - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
};
const computeBlink = (tSec: number, seed: number, period = 2.8) => {
  const m = (tSec + seed) % period;
  if (m < 0.06) return m / 0.06;
  if (m < 0.14) return 1 - (m - 0.06) / 0.08;
  return 0;
};

interface BeatEntry {
  id: string;
  scene: string;
  speaker: "sami" | "tara" | "kabir" | "mom" | null;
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

export interface CtrlZTimeline {
  projectId: string;
  fps: number;
  totalFrames: number;
  totalDurationMs: number;
  beats: BeatEntry[];
}

const timeline = timelineRaw as CtrlZTimeline;
const manifest = manifestRaw as {
  nextEpisodeTease: string;
  cast: Record<string, { name: string; badgeColor: string }>;
};

export const CTRLZ_EP01_FRAMES = timeline.totalFrames;

function getBeatById(id: string): BeatEntry {
  const b = timeline.beats.find((x) => x.id === id);
  if (!b) throw new Error(`Missing beat ${id}`);
  return b;
}

/**
 * CTRL+Z — Episode 1: "THE FIRST SNAP" (1080x1920, 9:16 Vertical @ 30fps, 1455 frames = 48.5s).
 * Style: 2d-chibi-anime (cozy Image-1 sage terrace, 2-bone IK actors, gravity strings, reversible spill,
 * glasses-tap + outward SNAP!, sepia VHS rewind, blank-face sketchbook cliffhanger!).
 */
export const CtrlZEp01Composition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const b = useMemo(
    () => ({
      mom: getBeatById("b1-mom-call"),
      lie: getBeatById("b2-sami-lie"),
      title: getBeatById("b3-title-sting"),
      tara: getBeatById("b4-tara-enter"),
      kabir1: getBeatById("b5-kabir-bump"),
      gasp: getBeatById("b6-tara-gasp"),
      rewind: getBeatById("b7-rewind-fx"),
      kabir2: getBeatById("b8-kabir-repeat"),
      stun: getBeatById("b9-sami-stunned"),
      imp: getBeatById("b10-tara-impressed"),
      blank: getBeatById("b11-tara-blank"),
      freeze: getBeatById("b12-freeze-hit"),
    }),
    []
  );

  // Freeze visual clock cleanly on the final cliffhanger frame!
  const visualFrame = frame >= b.freeze.startFrame ? b.freeze.startFrame : frame;
  const timeSec = visualFrame / fps;

  // Determine active dialogue beat & RMS lip-sync envelope
  const activeBeat = timeline.beats.find(
    (bt) => visualFrame >= bt.startFrame && visualFrame < bt.startFrame + bt.durationFrames
  );
  const getMouth = (speaker: "sami" | "tara" | "kabir") => {
    if (!activeBeat || activeBeat.speaker !== speaker) return 0;
    const localMs = ((visualFrame - activeBeat.startFrame) / fps) * 1000 - activeBeat.leadInMs;
    if (localMs < 0 || localMs > activeBeat.audioDurationMs) return 0;
    const idx = Math.floor((localMs / 1000) * fps);
    return activeBeat.lipSync[idx] ?? 0;
  };

  // --- Key Story Timings ---
  const spillStart = b.kabir1.startFrame + 92; // Kabir shoulder bumps elbow right near end of sentence!
  const spillEnd = spillStart + 22;
  const rwStart = b.rewind.startFrame;
  const rwGlassesDone = rwStart + 16;
  const rwSnapFrame = rwStart + 29; // exact match to audio snap pop (+0.98s)!
  const rwTapeStart = rwStart + 33;
  const rwTapeEnd = b.rewind.startFrame + b.rewind.durationFrames - 4;
  const catchFrame = b.kabir2.startFrame + 86;

  // Sepia VHS rewind FX metrics
  const isRewinding = frame >= rwTapeStart && frame < rwTapeEnd;
  const rewindProgress = isRewinding ? clamp01((frame - rwTapeStart) / (rwTapeEnd - rwTapeStart)) : 0;
  const rewindAmount = isRewinding
    ? Math.min(1, Math.min((frame - rwTapeStart) / 6, (rwTapeEnd - frame) / 8))
    : 0;

  // Freeze-frame cliffhanger hit (zero fade-to-black!)
  const isFreeze = frame >= b.freeze.startFrame;
  const freezeAmount = isFreeze ? clamp01((frame - b.freeze.startFrame) / 8) : 0;

  // --- Camera Framing (Continuous subtle drift + punch-ins, ZERO black fades!) ---
  let camScale = 1.0;
  let camX = Math.sin(timeSec * 1.4) * 5;
  let camY = Math.cos(timeSec * 1.1) * 4;
  if (visualFrame < b.title.startFrame) {
    // Cozy tighter framing on Sami's cold open w/ laptop facing him
    camScale = 1.12;
    camY = 30;
  } else if (visualFrame >= spillStart && visualFrame < rwStart) {
    // Shake on mug spill impact!
    const sh = clamp01(1 - (visualFrame - spillStart) / 14) * 16;
    camScale = 1.06;
    camX += Math.sin(visualFrame * 18) * sh;
    camY += Math.cos(visualFrame * 23) * sh * 0.7;
  } else if (visualFrame >= rwStart && visualFrame < rwTapeStart) {
    camScale = lerp(1.06, 1.24, smooth(clamp01((visualFrame - rwStart) / 18)));
    camX = 40;
    camY = 55;
  } else if (visualFrame >= b.blank.startFrame && !isFreeze) {
    // Dramatic push-in toward Tara's sketchbook reveal
    camScale = lerp(1.0, 1.16, smooth(clamp01((visualFrame - b.blank.startFrame) / 26)));
  } else if (isFreeze) {
    // Hard punch onto Sami's shocked wide eyes + lens crack!
    camScale = 1.28;
    camX = 110;
    camY = 70;
  }

  // --- Dynamic Props (Mug, Spill, Laptop, Sketchbook) ---
  let mugX = 520;
  let mugY = CAFE_TABLE_TOP_Y + 2;
  let mugRot = 0;
  let spillProgress = 0;
  let sketchStain = 0;
  let showSketchbookOnTable = visualFrame >= b.tara.startFrame + 32;
  let showSketchbookMacro = visualFrame >= b.blank.startFrame && !isFreeze;
  let blankSamiInSketch = visualFrame >= b.blank.startFrame;

  if (visualFrame >= spillStart && visualFrame < rwTapeStart) {
    const sp = clamp01((visualFrame - spillStart) / (spillEnd - spillStart));
    mugX = lerp(520, 610, sp);
    mugY = CAFE_TABLE_TOP_Y + 2 - Math.sin(sp * Math.PI) * 58;
    mugRot = lerp(0, 78, sp);
    spillProgress = clamp01((visualFrame - (spillStart + 6)) / 18);
    sketchStain = clamp01((visualFrame - (spillStart + 10)) / 18);
  } else if (isRewinding) {
    // LITERALLY REWIND THE CHAI SPILL & MUG BACKWARD!!
    const inv = 1 - rewindProgress;
    mugX = lerp(520, 610, inv);
    mugY = CAFE_TABLE_TOP_Y + 2 - Math.sin(inv * Math.PI) * 44;
    mugRot = lerp(0, 78, inv);
    spillProgress = inv;
    sketchStain = inv;
  } else if (visualFrame >= catchFrame - 10 && visualFrame < catchFrame + 16) {
    // Hero one-hand mid-air catch & spin back onto coaster!
    const cp = clamp01((visualFrame - (catchFrame - 10)) / 26);
    mugX = lerp(520, 492, Math.sin(cp * Math.PI));
    mugY = CAFE_TABLE_TOP_Y + 2 - Math.sin(cp * Math.PI) * 95;
    mugRot = Math.sin(cp * Math.PI) * -28;
  }

  // --- Character States (Continuous Never-Still IK Animation!) ---
  const showRejectionScreen = visualFrame < b.title.startFrame;
  const isPhoneRinging = visualFrame < b.lie.startFrame + b.lie.durationFrames - 18;

  // 1. SAMI
  const samiHipBaseY = 1230;
  let samiX = 430;
  let samiY = samiHipBaseY;
  let samiTorso = Math.sin(timeSec * 2.2) * 2;
  let samiHead = Math.sin(timeSec * 3.1) * 3;
  let samiMood: ActorMood = "neutral";
  let samiHandL = { x: samiX - 58, y: samiY - 22 + Math.sin(timeSec * 6) * 5 };
  let samiHandR = { x: samiX + 62, y: samiY - 20 + Math.cos(timeSec * 5.2) * 5 };
  let samiRightFront = false;
  let samiIsSnap = false;
  let samiSnapBurst = 0;
  let samiGlassesTilt = -4;
  let samiGlint = 0;
  let samiCrack = 0;

  if (visualFrame < b.mom.startFrame + b.mom.durationFrames) {
    samiMood = "awkward";
    samiX = 480;
    samiTorso = -5;
    samiHandL = { x: samiX - 56, y: samiY - 122 + Math.sin(timeSec * 12) * 4 }; // fidgeting hair!
  } else if (visualFrame < b.title.startFrame) {
    samiMood = "awkward";
    samiX = 480;
    samiHead = 4 + Math.sin(timeSec * 5) * 4;
    samiHandR = { x: samiX + 54, y: samiY - 102 }; // holding phone vibe!
    samiRightFront = true;
  } else if (visualFrame < b.tara.startFrame) {
    // Title sting comical forehead bonk onto table!
    const tt = clamp01((visualFrame - b.title.startFrame) / 14);
    samiX = 450;
    samiTorso = lerp(0, 18, Math.sin(tt * Math.PI * 0.7));
    samiHead = 16;
    samiMood = "awkward";
    samiHandL = { x: samiX - 42, y: CAFE_TABLE_TOP_Y - 10 };
    samiHandR = { x: samiX + 44, y: CAFE_TABLE_TOP_Y - 10 };
  } else if (visualFrame >= spillStart && visualFrame < rwStart) {
    samiX = 430;
    samiMood = "panic";
    samiGlassesTilt = -16;
    samiHandL = { x: samiX - 78, y: samiY - 132 };
    samiHandR = { x: samiX + 82, y: samiY - 126 };
  } else if (visualFrame >= rwStart && visualFrame < rwTapeStart) {
    // Signature CTRL+Z trigger: tap crooked glasses -> glint -> outward SNAP!
    samiX = 430;
    samiRightFront = true;
    if (visualFrame < rwGlassesDone) {
      const gp = clamp01((visualFrame - rwStart) / 12);
      samiMood = "panic";
      samiGlassesTilt = lerp(-16, 0, smooth(gp));
      samiHandR = { x: lerp(samiX + 82, samiX + 52, gp), y: lerp(samiY - 126, samiY - 150, gp) };
      samiGlint = clamp01((visualFrame - (rwStart + 8)) / 10);
    } else {
      const sp = clamp01((visualFrame - rwGlassesDone) / 13);
      samiMood = "cool";
      samiGlassesTilt = 0;
      samiIsSnap = true;
      samiHandR = { x: lerp(samiX + 52, samiX + 132, easeOutBack(sp)), y: lerp(samiY - 150, samiY - 118, sp) };
      samiSnapBurst = clamp01((visualFrame - rwSnapFrame + 2) / 10);
    }
  } else if (isRewinding) {
    samiMood = "cool";
    samiGlassesTilt = 0;
    samiX = 430;
  } else if (visualFrame >= catchFrame - 10 && visualFrame < b.stun.startFrame) {
    // HERO one-hand mug catch!
    samiX = 468;
    samiTorso = 8;
    samiMood = "cool";
    samiGlassesTilt = 0;
    samiRightFront = true;
    samiHandR = { x: mugX + 2, y: mugY - 22 };
  } else if (visualFrame >= b.stun.startFrame && visualFrame < b.blank.startFrame) {
    samiX = 430;
    samiMood = visualFrame < b.imp.startFrame ? "smirk" : "cool";
    samiGlassesTilt = 0;
    samiHandR = { x: samiX + 56, y: samiY - 16 };
  } else if (isFreeze) {
    // Shocked wide-eyed freeze cliffhanger + hairline lens crack!
    samiX = 430;
    samiMood = "shock";
    samiGlassesTilt = -8;
    samiCrack = 1;
    samiHandL = { x: samiX - 72, y: samiY - 120 };
    samiHandR = { x: samiX + 74, y: samiY - 120 };
  }

  // 2. TARA (enters right in Scene 3!)
  const showTara = visualFrame >= b.tara.startFrame && !showSketchbookMacro;
  const taraEnterT = smooth(clamp01((visualFrame - b.tara.startFrame) / 26));
  let taraX = lerp(1120, 745, taraEnterT);
  let taraY = 1230 - Math.abs(Math.sin(taraEnterT * Math.PI * 3)) * 12 * (1 - taraEnterT);
  let taraMood: ActorMood = "tease";
  let taraHandL = { x: taraX - 66, y: taraY - 40 + Math.sin(timeSec * 5) * 6 };
  let taraHandR = { x: taraX + 54, y: taraY - 18 };
  let taraHead = Math.sin(timeSec * 3.6 + 1) * 3;
  if (visualFrame >= spillStart + 6 && visualFrame < rwTapeStart) {
    taraMood = "shock";
    taraHandL = { x: taraX - 96, y: taraY - 68 };
    taraHandR = { x: taraX + 94, y: taraY - 68 };
  } else if (isRewinding) {
    taraMood = "tease";
    taraX = lerp(745, 795, rewindProgress * 0.4);
  } else if (visualFrame >= b.imp.startFrame && visualFrame < b.blank.startFrame) {
    taraMood = "smirk";
    taraHandL = { x: taraX - 74, y: taraY - 88 };
  } else if (isFreeze) {
    taraMood = "confused";
  }

  // 3. KABIR (bursts in left for spill AND identically after rewind!)
  const k1Active = visualFrame >= b.kabir1.startFrame && visualFrame < b.kabir1.startFrame + b.kabir1.durationFrames + 36;
  const k2Active = visualFrame >= b.kabir2.startFrame && visualFrame < b.kabir2.startFrame + b.kabir2.durationFrames + 26;
  const showKabir = (k1Active || k2Active || (isRewinding && rewindProgress < 0.72)) && !showSketchbookMacro;
  let kabirX = -180;
  let kabirMood: ActorMood = "panic";
  let kabirTorso = 12;
  if (k1Active) {
    const p = smooth(clamp01((visualFrame - b.kabir1.startFrame) / 36));
    const exitP = smooth(clamp01((visualFrame - (b.kabir1.startFrame + b.kabir1.durationFrames)) / 30));
    kabirX = lerp(-160, 210, p) - exitP * 380;
  } else if (isRewinding) {
    kabirX = lerp(210, -180, smooth(clamp01(rewindProgress / 0.7)));
    kabirTorso = -10;
  } else if (k2Active) {
    const p = smooth(clamp01((visualFrame - b.kabir2.startFrame) / 36));
    const exitP = smooth(clamp01((visualFrame - (b.kabir2.startFrame + b.kabir2.durationFrames)) / 24));
    kabirX = lerp(-160, 195, p) - exitP * 380;
  }
  const kabirY = 1246 - Math.abs(Math.sin(timeSec * 14)) * 12;

  // Title sting pop
  const showTitleSting = visualFrame >= b.title.startFrame && visualFrame < b.title.startFrame + b.title.durationFrames;
  const titlePop = showTitleSting ? easeOutBack(clamp01((visualFrame - b.title.startFrame) / 14), 1.45) : 0;

  // Caption props
  const showCaption = Boolean(activeBeat && activeBeat.speaker && activeBeat.captionText && !isFreeze);
  const speakerMeta = activeBeat?.speaker ? manifest.cast[activeBeat.speaker] : undefined;

  return (
    <AbsoluteFill style={{ backgroundColor: "#7FA37C", overflow: "hidden" }}>
      {/* Soft sage-green Image-1 radial sunlit backdrop */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, #8FB28C 0%, #7FA37C 58%, #6B8D68 100%)",
        }}
      />
      {/* Subtle animated paper grain */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.08, pointerEvents: "none" }}>
        <filter id="ctrlzGrain">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed={Math.floor(visualFrame / 4)} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#ctrlzGrain)" />
      </svg>

      {/* Camera Layer */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px) scale(${camScale.toFixed(4)})`,
          transformOrigin: "50% 58%",
        }}
      >
        <svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <CafeTerraceBackdrop2D timeSec={timeSec} />
          <DriftingLeaf2D x0={140} y0={-20} timeSec={timeSec} speed={85} phase={0.3} size={1.0} />
          <DriftingLeaf2D x0={920} y0={-80} timeSec={timeSec} speed={72} phase={2.2} size={0.85} />
          <DriftingLeaf2D x0={620} y0={-40} timeSec={timeSec} speed={96} phase={4.1} size={0.72} />

          {/* Behind-Table Cast */}
          {showKabir && (
            <ChibiActor2D
              actor="kabir"
              hip={{ x: kabirX, y: kabirY }}
              scale={1.18}
              torsoAngleDeg={kabirTorso}
              headAngleDeg={-4}
              mood={kabirMood}
              handL={{ x: kabirX - 58, y: kabirY - 122 }}
              handR={{ x: kabirX + 68, y: kabirY - 82 }}
              showLegs={false}
              mouthOpen={getMouth("kabir")}
              blink={computeBlink(timeSec, 1.4)}
              timeSec={timeSec}
              motionLagX={-8}
            />
          )}

          {!showSketchbookMacro && (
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
              blink={computeBlink(timeSec, 0.2)}
              timeSec={timeSec}
            />
          )}

          {showTara && (
            <ChibiActor2D
              actor="tara"
              hip={{ x: taraX, y: taraY }}
              scale={1.22}
              torsoAngleDeg={Math.sin(timeSec * 2.5) * 2}
              headAngleDeg={taraHead}
              mood={taraMood}
              handL={taraHandL}
              handR={taraHandR}
              showLegs={false}
              leftArmFront={false}
              mouthOpen={getMouth("tara")}
              blink={computeBlink(timeSec, 0.9)}
              timeSec={timeSec}
              motionLagX={taraEnterT < 0.95 ? 10 : 0}
            />
          )}

          {/* Wooden Cafe Table & Props (strictly grounded on CAFE_TABLE_TOP_Y!) */}
          {!showSketchbookMacro && (
            <>
              <CafeTable2D />
              <g transform={`translate(340, ${CAFE_TABLE_TOP_Y + 4})`}>
                <LaptopFacingSami2D showScreen={showRejectionScreen} />
              </g>
              <PhoneMomCall2D x={735} y={CAFE_TABLE_TOP_Y + 2} ringing={isPhoneRinging} timeSec={timeSec} />
              <ChaiMug2D
                x={mugX}
                y={mugY}
                rotDeg={mugRot}
                spillProgress={spillProgress}
                timeSec={timeSec}
              />
            </>
          )}
        </svg>

        {/* Tara's open sketchbook on table OR dramatic macro over-the-shoulder cliffhanger! */}
        {showSketchbookOnTable && !showSketchbookMacro && (
          <div
            style={{
              position: "absolute",
              left: 695,
              top: CAFE_TABLE_TOP_Y - 12,
              transform: "translate(-50%, -70%) rotate(-3deg)",
              pointerEvents: "none",
            }}
          >
            <SketchbookPage2D blankSami={blankSamiInSketch} stain={sketchStain} />
          </div>
        )}

        {showSketchbookMacro && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              paddingBottom: 140,
              pointerEvents: "none",
            }}
          >
            <div style={{ transform: "rotate(-2deg)" }}>
              <SketchbookPage2D blankSami={blankSamiInSketch} stain={0} zoomMode />
            </div>
          </div>
        )}

        {/* Bulky BANG PIAN-style Episode Title Sting (Scene 2) */}
        {showTitleSting && (
          <div
            style={{
              position: "absolute",
              left: width / 2,
              top: 560,
              transform: `translate(-50%, -50%) scale(${Math.max(0.1, titlePop).toFixed(3)})`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
              pointerEvents: "none",
            }}
          >
            <BangPianText text="CTRL+Z" fill="#C7F23B" fontSize={186} depth={16} timeSec={timeSec} seed={1} letterSpacing={6} />
            <BangPianText text="EP 01 · THE FIRST SNAP" fill="#FFFFFF" fontSize={68} depth={9} timeSec={timeSec} seed={3} letterSpacing={4} />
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

      {/* Reels-safe Hinglish captions */}
      {showCaption && (
        <HinglishCaption2D
          speakerLabel={speakerMeta?.name}
          speakerColor={speakerMeta?.badgeColor}
          text={activeBeat?.captionText ?? ""}
        />
      )}

      {/* Synchronized Procedural Cafe Lo-Fi Bed + Foley + Multi-Speaker Neural Voiceovers */}
      <Audio src={staticFile("audio/ctrlz-ep01/ctrlz-ep01-bed.wav")} volume={0.92} />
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
