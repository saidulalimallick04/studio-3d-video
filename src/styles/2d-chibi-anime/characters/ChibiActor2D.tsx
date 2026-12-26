import React from "react";
import { solveTwoBoneIK, torsoLocalToWorld } from "../rig/ikSolver";
import type { TwoBoneIKResult, Vec2 } from "../rig/animeRigTypes";

export type ActorId = "sami" | "tara" | "kabir";
export type ActorMood =
  | "neutral"
  | "awkward"
  | "tease"
  | "panic"
  | "cool"
  | "shock"
  | "smirk"
  | "confused";

export interface ChibiActorProps {
  actor: ActorId;
  hip: Vec2;
  scale?: number;
  torsoAngleDeg?: number;
  headAngleDeg?: number;
  view?: "front" | "back-3q" | "profile-left" | "profile-right";
  mood?: ActorMood;
  /** World-space IK hand/foot targets (scaled around hip automatically if passed in local space via helper) */
  handL: Vec2;
  handR: Vec2;
  footL?: Vec2;
  footR?: Vec2;
  showLegs?: boolean;
  armBendL?: 1 | -1;
  armBendR?: 1 | -1;
  legBendL?: 1 | -1;
  legBendR?: 1 | -1;
  /** Draw right arm in front of torso/head (for glasses adjust, snap, mug catch!) */
  rightArmFront?: boolean;
  /** Draw left arm in front of torso (for holding sketchbook / waving!) */
  leftArmFront?: boolean;
  isSnapping?: boolean;
  snapBurst?: number;
  glassesOn?: boolean;
  glassesTiltDeg?: number;
  glintProgress?: number;
  glassesCrack?: number; // 0..1 dramatic hairline crack on Scene 6 freeze!
  /** Real-time audio-amplitude lip sync (0..1) */
  mouthOpen?: number;
  blink?: number;
  timeSec: number;
  /** Secondary spring offset for hair/ponytail/drawstrings */
  motionLagX?: number;
  motionLagY?: number;
}

const INK = "#1C1E1B";
const SKIN = "#F5BE9E";
const SKIN_SH = "#E4A17E";
const BLUSH = "#E89288";
const SHOE = "#F4F4F0";
const SOLE = "#DCD9CF";

interface Palette {
  hair: string;
  hairHi: string;
  top: string;
  topSh: string;
  inner?: string;
  pants: string;
  pantsSh: string;
  clip?: string;
  strings?: boolean;
  glasses?: boolean;
}

const PALETTES: Record<ActorId, Palette> = {
  sami: {
    hair: "#232522",
    hairHi: "#3E423C",
    top: "#6D9161",
    topSh: "#537248",
    pants: "#5F686B",
    pantsSh: "#464D50",
    strings: true,
    glasses: true,
  },
  tara: {
    hair: "#2B211E",
    hairHi: "#4A3A34",
    top: "#C96A52",
    topSh: "#A8523D",
    inner: "#F5ECE0",
    pants: "#3E5D66",
    pantsSh: "#2C454C",
    clip: "#E8C547",
  },
  kabir: {
    hair: "#2A241E",
    hairHi: "#4A3F34",
    top: "#D4A24C",
    topSh: "#B28234",
    pants: "#363E4F",
    pantsSh: "#262C38",
  },
};

const CapsuleLimb: React.FC<{
  ik: TwoBoneIKResult;
  fill: string;
  width: number;
  cuff?: string;
  inkW?: number;
}> = ({ ik, fill, width, cuff, inkW = 5.0 }) => {
  const d = `M ${ik.root.x.toFixed(1)},${ik.root.y.toFixed(1)} L ${ik.mid.x.toFixed(1)},${ik.mid.y.toFixed(1)} L ${ik.end.x.toFixed(1)},${ik.end.y.toFixed(1)}`;
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={d} fill="none" stroke={INK} strokeWidth={width + inkW * 1.8} />
      <path d={d} fill="none" stroke={fill} strokeWidth={width} />
      {cuff && <circle cx={ik.end.x} cy={ik.end.y} r={width * 0.42} fill={cuff} stroke={INK} strokeWidth="2.8" />}
    </g>
  );
};

const Hand: React.FC<{ pos: Vec2; isSnap?: boolean; snapBurst?: number; mirror?: boolean }> = ({
  pos,
  isSnap = false,
  snapBurst = 0,
  mirror = false,
}) => {
  const dir = mirror ? -1 : 1;
  return (
    <g transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`}>
      {isSnap ? (
        <>
          <path
            d={`M ${-8 * dir},8 C ${-14 * dir},-4 ${-6 * dir},-16 ${4 * dir},-14 L ${10 * dir},-26 C ${14 * dir},-28 ${16 * dir},-20 ${10 * dir},-12 L ${18 * dir},-10 C ${22 * dir},-6 ${18 * dir},4 ${8 * dir},10 Z`}
            fill={SKIN}
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          {snapBurst > 0.04 && snapBurst < 0.99 && (
            <g
              transform={`translate(${16 * dir}, -28) scale(${(0.75 + snapBurst * 0.55).toFixed(2)})`}
              opacity={Math.min(1, Math.sin(snapBurst * Math.PI) * 1.15)}
            >
              <line x1="0" y1="-8" x2="0" y2="-40" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <line x1={14 * dir} y1="-4" x2={42 * dir} y2="-28" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <line x1={18 * dir} y1="12" x2={48 * dir} y2="12" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <line x1="0" y1="-8" x2="0" y2="-40" stroke="#FFFFFF" strokeWidth="6.5" strokeLinecap="round" />
              <line x1={14 * dir} y1="-4" x2={42 * dir} y2="-28" stroke="#FFFFFF" strokeWidth="6.5" strokeLinecap="round" />
              <line x1={18 * dir} y1="12" x2={48 * dir} y2="12" stroke="#C7F23B" strokeWidth="6.5" strokeLinecap="round" />
            </g>
          )}
        </>
      ) : (
        <>
          <circle cx="0" cy="0" r="12.5" fill={SKIN} stroke={INK} strokeWidth="4.4" />
          <ellipse cx={-7 * dir} cy="-3" rx="4.5" ry="3.8" fill={SKIN} stroke={INK} strokeWidth="3.2" />
        </>
      )}
    </g>
  );
};

const Sneaker: React.FC<{ pos: Vec2; facing?: "left" | "front" | "right" }> = ({ pos, facing = "front" }) => {
  const sx = facing === "left" ? -5 : facing === "right" ? 5 : 0;
  return (
    <g transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`}>
      <path
        d={`M ${-22 + sx},4 C ${-22 + sx},-9 ${18 + sx},-9 ${22 + sx},4 L ${24 + sx},10 C ${24 + sx},14 ${20 + sx},14 ${14 + sx},14 L ${-18 + sx},14 C ${-24 + sx},14 ${-24 + sx},10 ${-22 + sx},4 Z`}
        fill={SHOE}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      <path d={`M ${-21 + sx},9 L ${22 + sx},9 L ${21 + sx},12.5 C ${18 + sx},13.5 ${-18 + sx},13.5 ${-20 + sx},12 Z`} fill={SOLE} />
      <line x1={-6 + sx} y1={-1} x2={6 + sx} y2={-1} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
    </g>
  );
};

/**
 * Reusable parameterized 2D IK Chibi Anime Actor for the CTRL+Z series.
 * Supports Sami (olive hoodie + round glasses + drawstrings), Tara (terracotta cardigan + side ponytail),
 * and Kabir (mustard tee + bouncy curls), with continuous breathing, blinks, and real RMS lip-sync.
 */
export const ChibiActor2D: React.FC<ChibiActorProps> = ({
  actor,
  hip,
  scale = 1,
  torsoAngleDeg = 0,
  headAngleDeg = 0,
  view = "front",
  mood = "neutral",
  handL,
  handR,
  footL,
  footR,
  showLegs = true,
  armBendL = 1,
  armBendR = -1,
  legBendL = 1,
  legBendR = -1,
  rightArmFront = false,
  leftArmFront = false,
  isSnapping = false,
  snapBurst = 0,
  glassesOn = true,
  glassesTiltDeg = 0,
  glintProgress = 0,
  glassesCrack = 0,
  mouthOpen = 0,
  blink = 0,
  timeSec,
  motionLagX = 0,
  motionLagY = 0,
}) => {
  const pal = PALETTES[actor];
  const isBack = view === "back-3q";
  const breath = Math.sin(timeSec * 4.2 + (actor === "tara" ? 1.2 : actor === "kabir" ? 2.4 : 0)) * 2.4;

  // Bone sockets in scaled world coordinates
  const hipL = torsoLocalToWorld(hip, torsoAngleDeg, { x: -22 * scale, y: 0 });
  const hipR = torsoLocalToWorld(hip, torsoAngleDeg, { x: 22 * scale, y: 0 });
  const shL = torsoLocalToWorld(hip, torsoAngleDeg, { x: -42 * scale, y: -64 * scale + breath * 0.4 });
  const shR = torsoLocalToWorld(hip, torsoAngleDeg, { x: 42 * scale, y: -64 * scale + breath * 0.4 });
  const neck = torsoLocalToWorld(hip, torsoAngleDeg, { x: 0, y: -80 * scale + breath * 0.7 });

  const defFootL: Vec2 = { x: hip.x - 24 * scale, y: hip.y + 72 * scale };
  const defFootR: Vec2 = { x: hip.x + 24 * scale, y: hip.y + 72 * scale };
  const legIKL = solveTwoBoneIK(hipL, footL ?? defFootL, 38 * scale, 36 * scale, legBendL);
  const legIKR = solveTwoBoneIK(hipR, footR ?? defFootR, 38 * scale, 36 * scale, legBendR);
  const armIKL = solveTwoBoneIK(shL, handL, 38 * scale, 36 * scale, armBendL);
  const armIKR = solveTwoBoneIK(shR, handR, 38 * scale, 36 * scale, armBendR);

  // Gravity-correct white drawstrings (hang strictly along +Y world space!)
  const strRootL = torsoLocalToWorld(hip, torsoAngleDeg, { x: -13 * scale, y: -68 * scale + breath * 0.5 });
  const strRootR = torsoLocalToWorld(hip, torsoAngleDeg, { x: 13 * scale, y: -68 * scale + breath * 0.5 });
  const strSway = Math.sin(timeSec * 4.5) * 3.8 + motionLagX * 0.9;

  const eyeSY = Math.max(0.12, 1 - blink);
  const ponySway = Math.sin(timeSec * 4.8) * 6 + motionLagX * 1.4;
  const mouthH = Math.max(0, Math.min(1, mouthOpen));

  const renderBackHair = () => {
    if (actor === "tara") {
      return (
        <g transform={`translate(${(motionLagX * 0.4).toFixed(1)}, ${(motionLagY * 0.4).toFixed(1)})`}>
          {/* Cozy swinging side ponytail! */}
          <g transform={`translate(50, -14) rotate(${(12 + ponySway).toFixed(1)})`}>
            <path
              d="M -4,-6 C 24,-10 38,24 22,64 C 12,78 -4,76 -10,58 C -16,32 -12,8 -4,-6 Z"
              fill={pal.hair}
              stroke={INK}
              strokeWidth="5.2"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="-2" r="9.5" fill={pal.clip} stroke={INK} strokeWidth="3.8" />
          </g>
          <path
            d="M -72,18 C -88,-16 -80,-68 -46,-84 C -20,-96 22,-96 48,-82 C 80,-64 88,-14 72,18 C 64,34 52,40 42,38 L -42,38 C -54,40 -66,32 -72,18 Z"
            fill={pal.hair}
            stroke={INK}
            strokeWidth="5.4"
            strokeLinejoin="round"
          />
        </g>
      );
    }
    if (actor === "kabir") {
      return (
        <g transform={`translate(${(motionLagX * 0.4).toFixed(1)}, ${(motionLagY * 0.4).toFixed(1)})`}>
          {/* Bouncy messy curls! */}
          <path
            d="M -72,14 C -86,-14 -82,-54 -56,-74 C -48,-96 -20,-104 -4,-88 C 12,-106 40,-100 50,-78 C 78,-62 88,-18 72,14 C 66,28 54,36 42,34 L -42,34 C -54,36 -66,28 -72,14 Z"
            fill={pal.hair}
            stroke={INK}
            strokeWidth="5.4"
            strokeLinejoin="round"
          />
        </g>
      );
    }
    // Sami signature sculpted chibi tufts
    return (
      <g transform={`translate(${(motionLagX * 0.4).toFixed(1)}, ${(motionLagY * 0.4).toFixed(1)})`}>
        <path
          d="M -72,14 C -88,-16 -80,-66 -48,-82 C -22,-96 22,-96 48,-80 C 80,-62 88,-14 72,14 C 66,28 54,36 42,34 L -42,34 C -54,36 -66,28 -72,14 Z"
          fill={pal.hair}
          stroke={INK}
          strokeWidth="5.4"
          strokeLinejoin="round"
        />
        <path
          d="M -54,-66 C -70,-82 -68,-98 -50,-92 C -42,-88 -36,-82 -30,-80 C -26,-98 -10,-112 0,-96 C 6,-88 10,-86 14,-86 C 24,-104 42,-104 44,-84 C 58,-92 70,-82 58,-60 Z"
          fill={pal.hair}
          stroke={INK}
          strokeWidth="5.2"
          strokeLinejoin="round"
        />
      </g>
    );
  };

  const renderFrontBangs = () => {
    if (isBack) {
      return (
        <g>
          <path
            d="M -70,12 C -84,-14 -78,-62 -48,-80 C -24,-94 24,-94 48,-78 C 78,-60 84,-14 70,12 C 66,26 52,36 42,34 L -42,34 C -54,36 -66,26 -70,12 Z"
            fill={pal.hair}
            stroke={INK}
            strokeWidth="5.4"
            strokeLinejoin="round"
          />
          <path d="M -30,-68 Q 0,-80 32,-64" fill="none" stroke={pal.hairHi} strokeWidth="5" strokeLinecap="round" opacity="0.58" />
        </g>
      );
    }
    if (actor === "tara") {
      return (
        <g>
          <path
            d="M -60,-18 C -58,-56 -28,-78 2,-76 C 32,-76 58,-54 62,-18 L 48,-16 Q 28,-42 4,-22 Q -18,-44 -44,-18 Z"
            fill={pal.hair}
            stroke={INK}
            strokeWidth="4.8"
            strokeLinejoin="round"
          />
          {/* Gold hair clip */}
          <rect x="-40" y="-34" width="18" height="7" rx="3" fill={pal.clip} stroke={INK} strokeWidth="2.8" transform="rotate(-14, -31, -30)" />
        </g>
      );
    }
    return (
      <g>
        <path
          d="M -60,-18 C -58,-54 -28,-76 0,-74 C 30,-76 58,-54 62,-18 L 50,-16 L 36,-34 L 18,-15 L 0,-36 L -18,-16 L -35,-34 L -50,-16 Z"
          fill={pal.hair}
          stroke={INK}
          strokeWidth="4.8"
          strokeLinejoin="round"
        />
        <path d="M -28,-64 Q -2,-76 26,-62" fill="none" stroke={pal.hairHi} strokeWidth="4.8" strokeLinecap="round" opacity="0.65" />
      </g>
    );
  };

  const renderMouth = () => {
    if (mood === "shock" || mood === "panic") {
      return <ellipse cx="0" cy="24" rx={8.5 + mouthH * 3} ry={10 + mouthH * 4} fill="#4B1B18" stroke={INK} strokeWidth="4" />;
    }
    if (mouthH > 0.16) {
      const h = 4 + mouthH * 11;
      return (
        <path
          d={`M -11,21 Q 0,${21 + h * 1.45} 11,21 Q 0,${19 + h * 0.2} -11,21 Z`}
          fill="#6B2520"
          stroke={INK}
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
      );
    }
    if (mood === "awkward") {
      return <path d="M -12,24 Q -4,20 2,25 Q 8,28 13,22" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />;
    }
    if (mood === "cool" || mood === "smirk" || mood === "tease") {
      return <path d="M -8,23 Q 4,30 14,19" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />;
    }
    if (mood === "confused") {
      return <path d="M -8,25 Q 0,21 8,25" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />;
    }
    return <path d="M -10,21 Q 0,30 10,21" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />;
  };

  return (
    <g>
      {/* Legs */}
      {showLegs && (
        <g>
          <CapsuleLimb ik={legIKL} fill={pal.pants} width={22 * scale} />
          <Sneaker pos={legIKL.end} facing={isBack ? "left" : "front"} />
          <CapsuleLimb ik={legIKR} fill={pal.pantsSh} width={22 * scale} />
          <Sneaker pos={legIKR.end} facing={isBack ? "left" : "front"} />
        </g>
      )}

      {/* Back Arms */}
      {!leftArmFront && (
        <g>
          <CapsuleLimb ik={armIKL} fill={isBack ? pal.top : pal.topSh} width={18 * scale} cuff={pal.topSh} />
          <Hand pos={armIKL.end} />
        </g>
      )}
      {!rightArmFront && (
        <g>
          <CapsuleLimb ik={armIKR} fill={isBack ? pal.topSh : pal.top} width={18 * scale} cuff={pal.topSh} />
          <Hand pos={armIKR.end} mirror />
        </g>
      )}

      {/* Torso */}
      <g
        transform={`translate(${hip.x.toFixed(1)}, ${hip.y.toFixed(1)}) rotate(${torsoAngleDeg.toFixed(2)}) scale(${scale.toFixed(3)})`}
      >
        <path
          d="M -44,-78 L 44,-78 C 58,-56 58,-12 46,6 L -46,6 C -58,-12 -58,-56 -44,-78 Z"
          fill={pal.top}
          stroke={INK}
          strokeWidth="5.4"
          strokeLinejoin="round"
        />
        {isBack ? (
          actor === "sami" && (
            <path d="M -44,-78 C -36,-38 38,-38 46,-78 C 30,-94 -30,-94 -44,-78 Z" fill={pal.topSh} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          )
        ) : actor === "tara" ? (
          <>
            {/* Cream tee peeking inside terracotta cardigan */}
            <path d="M -18,-78 L 18,-78 L 16,6 L -16,6 Z" fill={pal.inner} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
            <circle cx="-24" cy="-34" r="3.5" fill={INK} />
            <circle cx="-24" cy="-16" r="3.5" fill={INK} />
          </>
        ) : actor === "sami" ? (
          <>
            <path d="M -38,-78 C -22,-58 22,-58 38,-78" fill={pal.topSh} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
            <path d="M -28,-24 L 28,-24 L 32,2 L -32,2 Z" fill={pal.topSh} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          </>
        ) : (
          /* Kabir relaxed crew neck collar */
          <path d="M -24,-78 Q 0,-60 24,-78" fill="none" stroke={pal.topSh} strokeWidth="7" strokeLinecap="round" />
        )}
      </g>

      {/* Gravity-obeying white hoodie drawstrings on Sami */}
      {!isBack && pal.strings && (
        <g>
          {[strRootL, strRootR].map((root, i) => {
            const x1 = root.x + strSway * (i === 0 ? 0.6 : 0.45);
            const y1 = root.y + 40 * scale;
            const d = `M ${root.x.toFixed(1)},${root.y.toFixed(1)} Q ${(root.x + strSway * 0.25).toFixed(1)},${(root.y + 20 * scale).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
            return (
              <g key={i}>
                <path d={d} fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" opacity="0.2" />
                <path d={d} fill="none" stroke="#F4F4F0" strokeWidth="4.4" strokeLinecap="round" />
                <circle cx={x1} cy={y1} r="2.8" fill={SHOE} stroke={INK} strokeWidth="1.6" />
              </g>
            );
          })}
        </g>
      )}

      {/* Head */}
      <g
        transform={`translate(${neck.x.toFixed(1)}, ${(neck.y - 36 * scale).toFixed(1)}) rotate(${headAngleDeg.toFixed(2)}) scale(${scale.toFixed(3)})`}
      >
        {renderBackHair()}
        {!isBack && <path d="M -16,42 Q 0,50 16,42 L 16,56 L -16,56 Z" fill={SKIN_SH} />}
        {isBack ? (
          <>
            <circle cx="-54" cy="4" r="14" fill={SKIN} stroke={INK} strokeWidth="5" />
            <ellipse cx="-16" cy="-4" rx="52" ry="48" fill={SKIN} stroke={INK} strokeWidth="5.4" />
            {renderFrontBangs()}
          </>
        ) : (
          <>
            <circle cx="-56" cy="4" r="14.5" fill={SKIN} stroke={INK} strokeWidth="5" />
            <circle cx="56" cy="4" r="14.5" fill={SKIN} stroke={INK} strokeWidth="5" />
            <ellipse cx="0" cy="-2" rx="58" ry="51" fill={SKIN} stroke={INK} strokeWidth="5.5" />
            <ellipse cx="-34" cy="18" rx="11.5" ry="6.2" fill={BLUSH} opacity="0.78" />
            <ellipse cx="34" cy="18" rx="11.5" ry="6.2" fill={BLUSH} opacity="0.78" />

            {/* Expressive Eyes */}
            {mood === "shock" || mood === "panic" ? (
              <>
                <circle cx="-20" cy="4" r="9.2" fill="#FFFFFF" stroke={INK} strokeWidth="4.4" />
                <circle cx="-20" cy="4" r="3.4" fill={INK} />
                <circle cx="20" cy="4" r="9.2" fill="#FFFFFF" stroke={INK} strokeWidth="4.4" />
                <circle cx="20" cy="4" r="3.4" fill={INK} />
              </>
            ) : (
              <>
                <ellipse cx="-20" cy="4" rx="5.8" ry={8.4 * eyeSY} fill={INK} />
                <ellipse cx="20" cy="4" rx="5.8" ry={8.4 * eyeSY} fill={INK} />
                {eyeSY > 0.45 && (
                  <>
                    <circle cx="-22" cy="1" r="1.8" fill="#FFFFFF" />
                    <circle cx="18" cy="1" r="1.8" fill="#FFFFFF" />
                  </>
                )}
              </>
            )}

            {/* Eyebrows */}
            <path
              d={
                mood === "shock" || mood === "panic"
                  ? "M -32,-20 Q -20,-28 -10,-20"
                  : mood === "confused"
                  ? "M -31,-14 Q -20,-20 -11,-12"
                  : "M -31,-14 Q -20,-18 -11,-13"
              }
              fill="none"
              stroke={INK}
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d={
                mood === "shock" || mood === "panic"
                  ? "M 10,-20 Q 20,-28 32,-20"
                  : mood === "confused"
                  ? "M 11,-21 Q 20,-24 31,-15"
                  : "M 11,-15 Q 20,-20 31,-13"
              }
              fill="none"
              stroke={INK}
              strokeWidth="3.8"
              strokeLinecap="round"
            />

            {renderMouth()}

            {/* Sami's signature round black-frame glasses + diagonal glint + hairline crack! */}
            {pal.glasses && glassesOn && (
              <g transform={`rotate(${glassesTiltDeg.toFixed(1)})`}>
                <circle cx="-21" cy="4" r="17.5" fill="rgba(255,255,255,0.22)" stroke={INK} strokeWidth="4.6" />
                <circle cx="21" cy="4" r="17.5" fill="rgba(255,255,255,0.22)" stroke={INK} strokeWidth="4.6" />
                <line x1="-3.5" y1="3" x2="3.5" y2="3" stroke={INK} strokeWidth="4.6" />
                <line x1="-38.5" y1="2" x2="-55" y2="-1" stroke={INK} strokeWidth="4" />
                <line x1="38.5" y1="2" x2="55" y2="-1" stroke={INK} strokeWidth="4" />
                {glintProgress > 0.02 && glintProgress < 0.98 && (
                  <line
                    x1={-33 + glintProgress * 22}
                    y1={-10}
                    x2={-23 + glintProgress * 22}
                    y2={18}
                    stroke="#FFFFFF"
                    strokeWidth="6"
                    strokeLinecap="round"
                    opacity={Math.sin(glintProgress * Math.PI)}
                  />
                )}
                {glassesCrack > 0.05 && (
                  <path
                    d="M 33,-9 L 27,1 L 34,9 L 28,17"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={glassesCrack}
                  />
                )}
              </g>
            )}

            {renderFrontBangs()}
          </>
        )}
      </g>

      {/* Foreground Arms */}
      {leftArmFront && (
        <g>
          <CapsuleLimb ik={armIKL} fill={pal.top} width={18 * scale} cuff={pal.topSh} />
          <Hand pos={armIKL.end} />
        </g>
      )}
      {rightArmFront && (
        <g>
          <CapsuleLimb ik={armIKR} fill={pal.top} width={18 * scale} cuff={pal.topSh} />
          <Hand pos={armIKR.end} isSnap={isSnapping} snapBurst={snapBurst} />
        </g>
      )}
    </g>
  );
};
