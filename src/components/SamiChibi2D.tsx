import React from "react";

export type SamiPoseMode =
  | "seated-back-left"
  | "jump-spin"
  | "front-action"
  | "fall-spin"
  | "lying-flat";

export interface SamiChibi2DProps {
  mode: SamiPoseMode;
  timeSec: number;
  /** 0..1 jump/spin rotation progress */
  spinProgress?: number;
  /** 0..1 startled exclamation burst */
  surprise?: number;
  /** 0..1 glasses slide on progress */
  glassesOn?: number;
  /** Glasses tilt in degrees (crooked -> straightened -> crooked on fall) */
  glassesTilt?: number;
  /** 0..1 diagonal lens glint sweep */
  glintProgress?: number;
  /** 0..1 finger snap raise & comic burst */
  snapProgress?: number;
  /** 0..1 arms crossed while leaning */
  armsCrossed?: number;
  /** Body lean angle in degrees (positive = leans right onto 'S'!) */
  leanDeg?: number;
  /** Bouncy shuffle step intensity (0..1) */
  walkEnergy?: number;
  /** Expression */
  mood?: "busy" | "startled" | "cool" | "smirk" | "fall" | "dizzy";
  /** Eye blink 0..1 */
  blink?: number;
  /** Extra scale squash/stretch */
  scaleX?: number;
  scaleY?: number;
}

const INK = "#1C1E1B";
const HAIR = "#232522";
const HAIR_HI = "#3A3E38";
const SKIN = "#F5BE9E";
const SKIN_SH = "#E5A381";
const BLUSH = "#E89288";
const HOODIE = "#6D9161";
const HOODIE_SH = "#56754B";
const PANTS = "#5F686B";
const PANTS_SH = "#485052";
const SHOE = "#F4F4F0";
const STRING = "#F4F4F0";

/**
 * Pure 2D Chibi / Cozy Minimal Anime Character Rig (matching Image 1!).
 * Every pose includes continuous secondary life (breathing, drawstrings, hair bounce,
 * toe-tapping, fidgeting, blinking dot eyes) so the character is NEVER frozen.
 */
export const SamiChibi2D: React.FC<SamiChibi2DProps> = ({
  mode,
  timeSec,
  surprise = 0,
  glassesOn = 0,
  glassesTilt = 0,
  glintProgress = 0,
  snapProgress = 0,
  armsCrossed = 0,
  leanDeg = 0,
  walkEnergy = 0,
  mood = "smirk",
  blink = 0,
  scaleX = 1,
  scaleY = 1,
}) => {
  const breathe = Math.sin(timeSec * 4.4) * 3.2;
  const hairBounce = Math.sin(timeSec * 5.2 + 0.5) * 2.2;
  const stringSway = Math.sin(timeSec * 4.8) * 5.5 + leanDeg * 0.45;
  const tapFoot = Math.abs(Math.sin(timeSec * 7.2)) * (mode === "front-action" ? 8 : 5);
  const fidget = Math.sin(timeSec * 16.0);
  const stepL = Math.sin(timeSec * 18.0) * 14 * walkEnergy;
  const stepR = -stepL;
  const eyeScaleY = Math.max(0.12, 1 - blink);

  const renderBackHair = () => (
    <g transform={`translate(0, ${hairBounce * 0.45})`}>
      {/* Back hair volume sitting BEHIND face ellipse */}
      <path
        d="M -70,12 C -84,-16 -78,-62 -48,-78 C -24,-92 24,-92 48,-76 C 78,-58 86,-16 72,12 C 66,24 54,32 42,30 L -44,30 C -56,30 -66,22 -70,12 Z"
        fill={HAIR}
        stroke={INK}
        strokeWidth="5.5"
        strokeLinejoin="round"
      />
      {/* Top spiky tufts (Image 1 silhouette!) */}
      <path
        d="M -52,-68 L -66,-94 L -32,-80 L -18,-106 L 4,-84 L 26,-102 L 36,-78 L 64,-88 L 52,-60 Z"
        fill={HAIR}
        stroke={INK}
        strokeWidth="5.5"
        strokeLinejoin="round"
      />
    </g>
  );

  const renderFrontBangs = (backView = false) => (
    <g transform={`translate(0, ${hairBounce * 0.45})`}>
      {!backView ? (
        <>
          {/* Front cozy bangs high on forehead — leaves eyes, blush, smile & glasses 100% clear! */}
          <path
            d="M -58,-18 C -56,-52 -28,-74 0,-72 C 30,-74 58,-52 60,-18 L 48,-16 L 34,-34 L 18,-16 L 0,-36 L -18,-18 L -34,-34 L -48,-16 Z"
            fill={HAIR}
            stroke={INK}
            strokeWidth="4.8"
            strokeLinejoin="round"
          />
          <path d="M -26,-62 Q -4,-74 22,-60" fill="none" stroke={HAIR_HI} strokeWidth="4.5" strokeLinecap="round" opacity="0.65" />
        </>
      ) : (
        /* Cute full rear hair mass + nape tips for back-left view */
        <>
          <path
            d="M -68,12 C -82,-14 -78,-58 -48,-76 C -26,-90 22,-92 48,-74 C 78,-56 84,-16 70,12 C 66,22 52,32 42,30 L -44,30 C -56,30 -66,22 -68,12 Z"
            fill={HAIR}
            stroke={INK}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path d="M -30,-66 Q 0,-78 32,-62" fill="none" stroke={HAIR_HI} strokeWidth="5" strokeLinecap="round" opacity="0.55" />
          <path d="M -40,28 L -32,12 L -16,28 L 0,14 L 16,28 L 32,12 L 42,28" fill={HAIR} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
        </>
      )}
    </g>
  );

  // --- POSE 1: SEATED FACING BACK-LEFT (Cold Open — fidgeting on empty ground!) ---
  if (mode === "seated-back-left") {
    const headFidget = Math.sin(timeSec * 9.5) * 4.5 + surprise * -10;
    const armFidget = fidget * 7;
    const jerkY = surprise * -12;
    return (
      <g transform={`translate(0, ${jerkY}) scale(${scaleX}, ${scaleY})`}>
        {/* Tucked sneakers & joggers behind/underneath left side */}
        <g transform="translate(-44, 96)">
          <ellipse cx="-16" cy={18 - tapFoot * 0.6} rx="22" ry="13" fill={SHOE} stroke={INK} strokeWidth="5" />
          <path d="M -28,12 L -10,12" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="42" cy="18" rx="22" ry="13" fill={SHOE} stroke={INK} strokeWidth="5" />
          <path d="M 32,12 L 48,12" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        </g>

        {/* Seated Chibi Joggers */}
        <path
          d="M -54,58 C -66,76 -58,108 -30,110 L 34,108 C 58,106 62,78 50,58 Z"
          fill={PANTS}
          stroke={INK}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <path d="M -10,66 L -12,108" stroke={PANTS_SH} strokeWidth="4" strokeLinecap="round" opacity="0.6" />

        {/* Back-left olive hoodie torso + rounded hood resting on back */}
        <g transform={`translate(0, ${breathe * 0.7})`}>
          {/* Left arm fidgeting up toward hair! */}
          <path
            d={`M -48,16 C -76,${4 + armFidget * 0.5} -84,${-26 + armFidget} -64,${-38 + armFidget * 0.4}`}
            fill="none"
            stroke={INK}
            strokeWidth="29"
            strokeLinecap="round"
          />
          <path
            d={`M -48,16 C -76,${4 + armFidget * 0.5} -84,${-26 + armFidget} -64,${-38 + armFidget * 0.4}`}
            fill="none"
            stroke={HOODIE}
            strokeWidth="19"
            strokeLinecap="round"
          />
          <circle cx="-62" cy={-40 + armFidget * 0.4} r="13" fill={SKIN} stroke={INK} strokeWidth="4.8" />

          {/* Right arm fidgeting near hip/string */}
          <path
            d={`M 48,14 C 66,${28 - armFidget * 0.4} 58,${54 - armFidget * 0.3} 38,${50 - armFidget * 0.3}`}
            fill="none"
            stroke={INK}
            strokeWidth="28"
            strokeLinecap="round"
          />
          <path
            d={`M 48,14 C 66,${28 - armFidget * 0.4} 58,${54 - armFidget * 0.3} 38,${50 - armFidget * 0.3}`}
            fill="none"
            stroke={HOODIE_SH}
            strokeWidth="18"
            strokeLinecap="round"
          />

          {/* Hoodie back body */}
          <path
            d="M -46,-2 L 46,-2 C 62,18 62,62 50,74 L -50,74 C -62,62 -60,18 -46,-2 Z"
            fill={HOODIE}
            stroke={INK}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          {/* Cozy hood resting on back */}
          <path
            d="M -44,-4 C -36,34 38,34 46,-4 C 32,-18 -28,-18 -44,-4 Z"
            fill={HOODIE_SH}
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
        </g>

        {/* Head rotated slightly toward back-left corner */}
        <g transform={`translate(-6, ${-48 + breathe}) rotate(${-10 + headFidget})`}>
          {/* Left cheek + tiny ear peeking out on left */}
          <circle cx="-54" cy="4" r="14" fill={SKIN} stroke={INK} strokeWidth="5" />
          <ellipse cx="-16" cy="-4" rx="52" ry="48" fill={SKIN} stroke={INK} strokeWidth="5.5" />
          {renderBackHair()}
          {renderFrontBangs(true)}

          {/* Subtle cute cheek peeking out while looking toward back-left */}
          {surprise > 0.25 && (
            <g transform="translate(-76, -54) rotate(-14)">
              <path
                d="M -8,-30 L 8,-30 L 4,-4 L -4,-4 Z"
                fill="#FFFFFF"
                stroke={INK}
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <circle cx="0" cy="10" r="6" fill="#FFFFFF" stroke={INK} strokeWidth="4.2" />
            </g>
          )}
        </g>
      </g>
    );
  }

  // --- POSE 2: LYING HORIZONTALLY FLAT ACROSS CENTER (Alive hold under title!) ---
  if (mode === "lying-flat") {
    const kick = Math.sin(timeSec * 6.5) * 9;
    const chestRise = Math.sin(timeSec * 4.2) * 3.5;
    return (
      <g transform={`rotate(-90) translate(0, 0) scale(${scaleX}, ${scaleY})`}>
        {/* Legs relaxed + top sneaker gently kicking/tapping! */}
        <g transform="translate(0, 66)">
          <rect x="-34" y="0" width="28" height="44" rx="13" fill={PANTS} stroke={INK} strokeWidth="5.2" />
          <rect x="6" y="0" width="28" height="42" rx="13" fill={PANTS_SH} stroke={INK} strokeWidth="5.2" />
          <ellipse cx="-22" cy="48" rx="19" ry="12" fill={SHOE} stroke={INK} strokeWidth="5" transform={`rotate(${kick}, -22, 42)`} />
          <ellipse cx="22" cy="48" rx="19" ry="12" fill={SHOE} stroke={INK} strokeWidth="5" transform={`rotate(${-kick * 0.6}, 22, 42)`} />
        </g>

        {/* Hoodie torso breathing sideways */}
        <g transform={`scale(${1 + chestRise * 0.012}, 1)`}>
          {/* Arms splayed cozy & relaxed */}
          <path d="M -46,16 C -74,26 -86,52 -74,70" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
          <path d="M -46,16 C -74,26 -86,52 -74,70" fill="none" stroke={HOODIE} strokeWidth="17" strokeLinecap="round" />
          <circle cx="-73" cy="72" r="12" fill={SKIN} stroke={INK} strokeWidth="4.6" />

          <path d="M 46,16 C 72,22 86,44 76,66" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
          <path d="M 46,16 C 72,22 86,44 76,66" fill="none" stroke={HOODIE_SH} strokeWidth="17" strokeLinecap="round" />
          <circle cx="75" cy="68" r="12" fill={SKIN} stroke={INK} strokeWidth="4.6" />

          <path
            d="M -42,-4 L 42,-4 C 54,18 54,60 44,74 L -44,74 C -54,60 -52,18 -42,-4 Z"
            fill={HOODIE}
            stroke={INK}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path d="M -14,2 L -16,38" stroke={STRING} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M 14,2 L 16,36" stroke={STRING} strokeWidth="4.2" strokeLinecap="round" />
        </g>

        {/* Head rotated right back toward viewer with crooked glasses + amused dizzy grin! */}
        <g transform={`translate(0, -48) rotate(${90 + Math.sin(timeSec * 3.2) * 3})`}>
          {renderBackHair()}
          <circle cx="-54" cy="4" r="14" fill={SKIN} stroke={INK} strokeWidth="5" />
          <circle cx="54" cy="4" r="14" fill={SKIN} stroke={INK} strokeWidth="5" />
          <ellipse cx="0" cy="-2" rx="56" ry="50" fill={SKIN} stroke={INK} strokeWidth="5.5" />
          <ellipse cx="-32" cy="18" rx="11" ry="6" fill={BLUSH} opacity="0.72" />
          <ellipse cx="32" cy="18" rx="11" ry="6" fill={BLUSH} opacity="0.72" />
          {/* Cute dot eyes + gentle blink */}
          <ellipse cx="-20" cy="4" rx="5.5" ry={8 * eyeScaleY} fill={INK} />
          <ellipse cx="20" cy="4" rx="5.5" ry={8 * eyeScaleY} fill={INK} />
          <path d="M -10,22 Q 0,32 10,22" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
          {/* Slightly crooked glasses! */}
          <g transform={`rotate(${14 + Math.sin(timeSec * 4.5) * 2})`}>
            <circle cx="-21" cy="4" r="16" fill="rgba(255,255,255,0.22)" stroke={INK} strokeWidth="4.5" />
            <circle cx="21" cy="4" r="16" fill="rgba(255,255,255,0.22)" stroke={INK} strokeWidth="4.5" />
            <line x1="-5" y1="3" x2="5" y2="3" stroke={INK} strokeWidth="4.5" />
          </g>
          {renderFrontBangs(false)}
        </g>
      </g>
    );
  }

  // --- POSES 3-5: FRONT / JUMP-SPIN / FALL-SPIN ---
  const isFall = mode === "fall-spin";
  const isJump = mode === "jump-spin";
  const showCrossed = armsCrossed > 0.35;

  return (
    <g transform={`rotate(${leanDeg}) scale(${scaleX}, ${scaleY})`}>
      {/* Legs & Sneakers (bouncy shuffle OR tapping toe OR bicycling fall!) */}
      <g transform="translate(0, 66)">
        {isFall ? (
          <>
            <g transform={`rotate(${Math.sin(timeSec * 28) * 32}, -18, 0)`}>
              <rect x="-32" y="0" width="28" height="44" rx="13" fill={PANTS} stroke={INK} strokeWidth="5.2" />
              <ellipse cx="-20" cy="48" rx="19" ry="12" fill={SHOE} stroke={INK} strokeWidth="5" />
            </g>
            <g transform={`rotate(${-Math.sin(timeSec * 28) * 32}, 18, 0)`}>
              <rect x="4" y="0" width="28" height="44" rx="13" fill={PANTS_SH} stroke={INK} strokeWidth="5.2" />
              <ellipse cx="20" cy="48" rx="19" ry="12" fill={SHOE} stroke={INK} strokeWidth="5" />
            </g>
          </>
        ) : (
          <>
            <g transform={`translate(${stepL * 0.4}, ${Math.min(0, -Math.abs(stepL) * 0.4)})`}>
              <rect x="-34" y="0" width="29" height={isJump ? 34 : 44} rx="13" fill={PANTS} stroke={INK} strokeWidth="5.2" />
              <ellipse cx="-22" cy={isJump ? 36 : 48} rx="21" ry="12.5" fill={SHOE} stroke={INK} strokeWidth="5" />
              <path d={`M -30,${isJump ? 32 : 44} L -14,${isJump ? 32 : 44}`} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <g transform={`translate(${stepR * 0.4}, ${Math.min(0, -Math.abs(stepR) * 0.4) - tapFoot * 0.55})`}>
              <rect x="5" y="0" width="29" height={isJump ? 34 : 44} rx="13" fill={PANTS} stroke={INK} strokeWidth="5.2" />
              <ellipse cx="22" cy={isJump ? 36 : 48} rx="21" ry="12.5" fill={SHOE} stroke={INK} strokeWidth="5" />
              <path d={`M 14,${isJump ? 32 : 44} L 30,${isJump ? 32 : 44}`} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
            </g>
          </>
        )}
      </g>

      {/* Olive Hoodie Torso */}
      <g transform={`translate(0, ${breathe})`}>
        {/* Back/Side Arms (behind/beside body unless crossed!) */}
        {!showCrossed && (
          <>
            {/* Left arm */}
            {isFall || isJump ? (
              <g transform={`rotate(${Math.sin(timeSec * 24) * 28}, -46, 12)`}>
                <path d="M -46,12 C -74,-8 -82,-28 -72,-44" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
                <path d="M -46,12 C -74,-8 -82,-28 -72,-44" fill="none" stroke={HOODIE} strokeWidth="17" strokeLinecap="round" />
                <circle cx="-72" cy="-46" r="12" fill={SKIN} stroke={INK} strokeWidth="4.6" />
              </g>
            ) : (
              <>
                <path d={`M -44,12 C -64,${28 + breathe} -60,${52} -44,${58}`} fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
                <path d={`M -44,12 C -64,${28 + breathe} -60,${52} -44,${58}`} fill="none" stroke={HOODIE} strokeWidth="17" strokeLinecap="round" />
                <circle cx="-44" cy="60" r="11.5" fill={SKIN} stroke={INK} strokeWidth="4.6" />
              </>
            )}

            {/* Right arm — raises smoothly to snap fingers! */}
            {snapProgress > 0.05 ? (
              <g transform={`translate(0, ${-snapProgress * 6})`}>
                <path
                  d={`M 44,12 C ${68 + snapProgress * 8},${14 - snapProgress * 22} ${74 + snapProgress * 6},${-12 - snapProgress * 28} ${66},${-28 - snapProgress * 18}`}
                  fill="none"
                  stroke={INK}
                  strokeWidth="26"
                  strokeLinecap="round"
                />
                <path
                  d={`M 44,12 C ${68 + snapProgress * 8},${14 - snapProgress * 22} ${74 + snapProgress * 6},${-12 - snapProgress * 28} ${66},${-28 - snapProgress * 18}`}
                  fill="none"
                  stroke={HOODIE}
                  strokeWidth="17"
                  strokeLinecap="round"
                />
                <circle cx="65" cy={-30 - snapProgress * 18} r="12.5" fill={SKIN} stroke={INK} strokeWidth="4.6" />
                {/* Crisp 3-line comic SNAP burst right at the fingertips! */}
                {snapProgress > 0.52 && snapProgress < 0.96 && (
                  <g transform={`translate(66, ${-46 - snapProgress * 14})`} opacity={1 - (snapProgress - 0.52) / 0.44}>
                    <line x1="0" y1="-8" x2="0" y2="-32" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
                    <line x1="12" y1="-4" x2="32" y2="-20" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
                    <line x1="14" y1="10" x2="36" y2="10" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
                  </g>
                )}
              </g>
            ) : isFall || isJump ? (
              <g transform={`rotate(${-Math.sin(timeSec * 24) * 28}, 46, 12)`}>
                <path d="M 46,12 C 74,-8 82,-28 72,-44" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
                <path d="M 46,12 C 74,-8 82,-28 72,-44" fill="none" stroke={HOODIE_SH} strokeWidth="17" strokeLinecap="round" />
                <circle cx="72" cy="-46" r="12" fill={SKIN} stroke={INK} strokeWidth="4.6" />
              </g>
            ) : (
              <>
                <path d={`M 44,12 C 64,${28 - breathe * 0.5} 60,52 44,58`} fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
                <path d={`M 44,12 C 64,${28 - breathe * 0.5} 60,52 44,58`} fill="none" stroke={HOODIE} strokeWidth="17" strokeLinecap="round" />
                <circle cx="44" cy="60" r="11.5" fill={SKIN} stroke={INK} strokeWidth="4.6" />
              </>
            )}
          </>
        )}

        {/* Torso body */}
        <path
          d="M -44,-4 L 44,-4 C 56,16 56,60 46,74 L -46,74 C -56,60 -54,16 -44,-4 Z"
          fill={HOODIE}
          stroke={INK}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        {/* Cozy hood collar + shadow + kangaroo pocket */}
        <path d="M -38,-4 C -24,14 24,14 38,-4" fill={HOODIE_SH} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
        <path d="M -28,48 L 28,48 L 32,72 L -32,72 Z" fill={HOODIE_SH} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        {/* Swaying white drawstrings */}
        <path
          d={`M -13,8 Q ${-14 + stringSway * 0.4},24 ${-13 + stringSway},40`}
          fill="none"
          stroke={STRING}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d={`M 13,8 Q ${14 + stringSway * 0.4},22 ${13 + stringSway},36`}
          fill="none"
          stroke={STRING}
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Confident crossed arms resting on chest (while leaning on 'S'!) */}
        {showCrossed && (
          <g transform={`translate(0, ${breathe * 0.35})`}>
            <path d="M -44,14 C -52,32 -12,42 32,30" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
            <path d="M -44,14 C -52,32 -12,42 32,30" fill="none" stroke={HOODIE} strokeWidth="17" strokeLinecap="round" />
            <path d="M 44,16 C 48,34 8,46 -32,34" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
            <path d="M 44,16 C 48,34 8,46 -32,34" fill="none" stroke={HOODIE_SH} strokeWidth="17" strokeLinecap="round" />
            <circle cx="-34" cy="34" r="10.5" fill={SKIN} stroke={INK} strokeWidth="4.5" />
          </g>
        )}
      </g>

      {/* Rounded Chibi Head */}
      <g transform={`translate(0, ${-48 + breathe * 1.15}) rotate(${Math.sin(timeSec * 3.1) * 2.2})`}>
        {renderBackHair()}
        {/* Soft neck shadow */}
        <path d="M -16,42 Q 0,50 16,42 L 16,52 L -16,52 Z" fill={SKIN_SH} />
        {/* Ears */}
        <circle cx="-55" cy="4" r="14" fill={SKIN} stroke={INK} strokeWidth="5" />
        <circle cx="55" cy="4" r="14" fill={SKIN} stroke={INK} strokeWidth="5" />
        {/* Face */}
        <ellipse cx="0" cy="-2" rx="58" ry="51" fill={SKIN} stroke={INK} strokeWidth="5.5" />
        {/* Cozy blush ovals (Image 1!) */}
        <ellipse cx="-34" cy="18" rx="11.5" ry="6.2" fill={BLUSH} opacity="0.78" />
        <ellipse cx="34" cy="18" rx="11.5" ry="6.2" fill={BLUSH} opacity="0.78" />

        {/* Expressive Dot Eyes */}
        {mood === "fall" || mood === "startled" ? (
          <>
            <circle cx="-20" cy="4" r="8.5" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
            <circle cx="-20" cy="4" r="3.5" fill={INK} />
            <circle cx="20" cy="4" r="8.5" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
            <circle cx="20" cy="4" r="3.5" fill={INK} />
          </>
        ) : (
          <>
            <ellipse cx="-20" cy="4" rx="5.6" ry={8.2 * eyeScaleY} fill={INK} />
            <ellipse cx="20" cy="4" rx="5.6" ry={8.2 * eyeScaleY} fill={INK} />
          </>
        )}

        {/* Tiny cute eyebrows */}
        <path
          d={mood === "cool" || mood === "smirk" ? "M -31,-14 Q -20,-18 -11,-13" : "M -30,-16 Q -20,-22 -12,-16"}
          fill="none"
          stroke={INK}
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d={mood === "cool" || mood === "smirk" ? "M 11,-15 Q 20,-20 31,-13" : "M 12,-16 Q 20,-22 30,-16"}
          fill="none"
          stroke={INK}
          strokeWidth="3.8"
          strokeLinecap="round"
        />

        {/* Mouth */}
        {mood === "fall" || mood === "startled" ? (
          <ellipse cx="0" cy="24" rx="9" ry="11" fill="#4B1B18" stroke={INK} strokeWidth="4" />
        ) : mood === "cool" ? (
          <path d="M -8,23 Q 4,29 14,19" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
        ) : (
          <path d="M -10,21 Q 0,31 10,21" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
        )}

        {/* Round Black-Frame Glasses + Diagonal Lens Glint */}
        {glassesOn > 0.02 && (
          <g
            transform={`translate(0, ${(1 - glassesOn) * -44}) rotate(${glassesTilt})`}
            opacity={Math.min(1, glassesOn * 1.4)}
          >
            <circle cx="-21" cy="4" r="17" fill="rgba(255,255,255,0.22)" stroke={INK} strokeWidth="4.6" />
            <circle cx="21" cy="4" r="17" fill="rgba(255,255,255,0.22)" stroke={INK} strokeWidth="4.6" />
            <line x1="-4" y1="3" x2="4" y2="3" stroke={INK} strokeWidth="4.6" />
            <line x1="-38" y1="2" x2="-55" y2="-1" stroke={INK} strokeWidth="4" />
            <line x1="38" y1="2" x2="55" y2="-1" stroke={INK} strokeWidth="4" />
            {glintProgress > 0.02 && glintProgress < 0.98 && (
              <line
                x1={-32 + glintProgress * 22}
                y1={-10}
                x2={-22 + glintProgress * 22}
                y2={18}
                stroke="#FFFFFF"
                strokeWidth="6"
                strokeLinecap="round"
                opacity={Math.sin(glintProgress * Math.PI)}
              />
            )}
          </g>
        )}

        {renderFrontBangs(false)}
      </g>
    </g>
  );
};
