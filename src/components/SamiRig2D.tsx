import React from "react";
import { SAMI_RIG_SPEC, type SolvedSamiFrame, type TwoBoneIKResult, type Vec2 } from "../rig2d/animeRigTypes";
import { solveTwoBoneIK, torsoLocalToWorld } from "../rig2d/ikSolver";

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
const SOLE = "#DCD9CF";
const STRING = "#F4F4F0";

interface SamiRig2DProps {
  pose: SolvedSamiFrame;
}

/** Draws a 2-bone IK capsule limb with crisp ink outline, sleeve fill, and inner elbow crease */
const CapsuleLimb: React.FC<{
  ik: TwoBoneIKResult;
  fill: string;
  width: number;
  inkWidth?: number;
  cuffColor?: string;
}> = ({ ik, fill, width, inkWidth = 5.2, cuffColor }) => {
  const pathD = `M ${ik.root.x.toFixed(1)},${ik.root.y.toFixed(1)} L ${ik.mid.x.toFixed(1)},${ik.mid.y.toFixed(1)} L ${ik.end.x.toFixed(1)},${ik.end.y.toFixed(1)}`;
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={pathD} fill="none" stroke={INK} strokeWidth={width + inkWidth * 1.8} />
      <path d={pathD} fill="none" stroke={fill} strokeWidth={width} />
      {cuffColor && (
        <circle cx={ik.end.x} cy={ik.end.y} r={width * 0.44} fill={cuffColor} stroke={INK} strokeWidth="2.8" />
      )}
    </g>
  );
};

/** Draws a grounded cozy sneaker strictly flat along the floor when angle = 0 */
const Sneaker: React.FC<{ pos: Vec2; angleDeg: number; facing?: "left" | "front" | "right" }> = ({
  pos,
  angleDeg,
  facing = "front",
}) => {
  const shiftX = facing === "left" ? -6 : facing === "right" ? 6 : 0;
  return (
    <g transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`}>
      {/* Flat rubber sole bottom sits exactly at local y = +14 (= footSoleOffset) */}
      <path
        d={`M ${-22 + shiftX},4 C ${-22 + shiftX},-9 ${18 + shiftX},-9 ${22 + shiftX},4 L ${24 + shiftX},10 C ${24 + shiftX},14 ${20 + shiftX},14 ${14 + shiftX},14 L ${-18 + shiftX},14 C ${-24 + shiftX},14 ${-24 + shiftX},10 ${-22 + shiftX},4 Z`}
        fill={SHOE}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      <path
        d={`M ${-22 + shiftX},9 L ${23 + shiftX},9 L ${22 + shiftX},12.5 C ${18 + shiftX},13.5 ${-18 + shiftX},13.5 ${-21 + shiftX},12 Z`}
        fill={SOLE}
      />
      {/* Cute minimal shoelace ticks */}
      <line x1={-6 + shiftX} y1={-1} x2={6 + shiftX} y2={-1} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <line x1={-5 + shiftX} y1={4} x2={5 + shiftX} y2={4} stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    </g>
  );
};

/** Draws a gravity-simulated Verlet rope drawstring chain as a smooth polyline curve */
const VerletString: React.FC<{ pts: Vec2[] }> = ({ pts }) => {
  if (pts.length < 2) return null;
  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    d += ` Q ${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)},${last.y.toFixed(1)}`;
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth="7.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.22" />
      <path d={d} fill="none" stroke={STRING} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* Tiny plastic aglet tip */}
      <circle cx={last.x} cy={last.y} r="3" fill={SHOE} stroke={INK} strokeWidth="1.8" />
    </g>
  );
};

/** Draws cute rounded chibi hand (or crisp thumb+finger SNAP gesture!) */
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
          {/* Raised snap palm + thumb + index/middle finger */}
          <path
            d={`M ${-8 * dir},8 C ${-14 * dir},-4 ${-6 * dir},-16 ${4 * dir},-14 L ${10 * dir},-26 C ${14 * dir},-28 ${16 * dir},-20 ${10 * dir},-12 L ${18 * dir},-10 C ${22 * dir},-6 ${18 * dir},4 ${8 * dir},10 Z`}
            fill={SKIN}
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          {snapBurst > 0.06 && snapBurst < 0.99 && (
            <g transform={`translate(${14 * dir}, -28) scale(${(0.75 + snapBurst * 0.45).toFixed(2)})`} opacity={Math.sin(Math.min(1, snapBurst) * Math.PI) * 0.95 + 0.15}>
              <line x1="0" y1="-8" x2="0" y2="-36" stroke="#1C1E1B" strokeWidth="11" strokeLinecap="round" />
              <line x1={12 * dir} y1="-4" x2={38 * dir} y2="-24" stroke="#1C1E1B" strokeWidth="11" strokeLinecap="round" />
              <line x1={16 * dir} y1="12" x2={44 * dir} y2="12" stroke="#1C1E1B" strokeWidth="11" strokeLinecap="round" />
              <line x1="0" y1="-8" x2="0" y2="-36" stroke="#FFFFFF" strokeWidth="6.5" strokeLinecap="round" />
              <line x1={12 * dir} y1="-4" x2={38 * dir} y2="-24" stroke="#FFFFFF" strokeWidth="6.5" strokeLinecap="round" />
              <line x1={16 * dir} y1="12" x2={44 * dir} y2="12" stroke="#C7F23B" strokeWidth="6.5" strokeLinecap="round" />
            </g>
          )}
        </>
      ) : (
        <>
          <circle cx="0" cy="0" r="12" fill={SKIN} stroke={INK} strokeWidth="4.4" />
          <ellipse cx={-7 * dir} cy="-3" rx="4.6" ry="3.8" fill={SKIN} stroke={INK} strokeWidth="3.2" />
        </>
      )}
    </g>
  );
};

/**
 * Pure 2D Skeletal Chibi Anime Renderer (1:1 world coordinates!).
 * Driven by true 2-bone IK bones + Matter.js fall physics + Verlet gravity drawstrings.
 * ZERO detached noodles, ZERO floor clipping, ZERO owl-neck twists!
 */
export const SamiRig2D: React.FC<SamiRig2DProps> = ({ pose }) => {
  const spec = SAMI_RIG_SPEC;
  const { hip, torsoAngleDeg, headAngleDeg, squashX, squashY, view, mood } = pose;
  const isBack = view === "back-left";
  const isSideLying = view === "side-lying";

  // 1. Compute anatomical world-space joint sockets from hip root
  const hipL = torsoLocalToWorld(hip, torsoAngleDeg, { x: -spec.hipHalfW, y: 0 }, squashX, squashY);
  const hipR = torsoLocalToWorld(hip, torsoAngleDeg, { x: spec.hipHalfW, y: 0 }, squashX, squashY);
  const shoulderL = torsoLocalToWorld(hip, torsoAngleDeg, { x: -spec.shoulderHalfW, y: -spec.hipToShoulderY }, squashX, squashY);
  const shoulderR = torsoLocalToWorld(hip, torsoAngleDeg, { x: spec.shoulderHalfW, y: -spec.hipToShoulderY }, squashX, squashY);
  const neck = torsoLocalToWorld(hip, torsoAngleDeg, { x: 0, y: -spec.hipToNeck }, squashX, squashY);

  // 2. Solve 2-bone analytic IK for ALL four limbs!
  const legIKL = solveTwoBoneIK(hipL, pose.footL, spec.thighLen, spec.shinLen, pose.legBendL);
  const legIKR = solveTwoBoneIK(hipR, pose.footR, spec.thighLen, spec.shinLen, pose.legBendR);
  const armIKL = solveTwoBoneIK(shoulderL, pose.handL, spec.upperArmLen, spec.forearmLen, pose.armBendL);
  const armIKR = solveTwoBoneIK(shoulderR, pose.handR, spec.upperArmLen, spec.forearmLen, pose.armBendR);

  // Hair bounce follows damped harmonic oscillator driven by real head acceleration!
  const hOff = pose.hairOffset;
  const hTilt = pose.hairTiltDeg;
  const eyeScaleY = Math.max(0.12, 1 - pose.blink);
  const shoeFacing = isBack ? "left" : isSideLying ? "left" : "front";

  // Crossed-arm chest target helpers (in torso local space so they lock cleanly onto hoodie!)
  const crossUpperR = torsoLocalToWorld(hip, torsoAngleDeg, { x: 40, y: -56 }, squashX, squashY);
  const crossElbowR = torsoLocalToWorld(hip, torsoAngleDeg, { x: 44, y: -32 }, squashX, squashY);
  const crossHandR = torsoLocalToWorld(hip, torsoAngleDeg, { x: -24, y: -30 }, squashX, squashY);
  const crossUpperL = torsoLocalToWorld(hip, torsoAngleDeg, { x: -40, y: -58 }, squashX, squashY);
  const crossElbowL = torsoLocalToWorld(hip, torsoAngleDeg, { x: -42, y: -30 }, squashX, squashY);
  const crossHandL = torsoLocalToWorld(hip, torsoAngleDeg, { x: 26, y: -36 }, squashX, squashY);

  const showCrossed = pose.armsCrossed > 0.35;
  const isRightArmFront = pose.snapProgress > 0.08 || (pose.glassesOn > 0.2 && pose.handR.y < pose.hip.y - 105 && !isSideLying);
  const isSnapping = pose.snapProgress > 0.15;

  const renderBackHair = () => (
    <g transform={`translate(${(hOff.x * 0.6).toFixed(1)}, ${(hOff.y * 0.5).toFixed(1)}) rotate(${(hTilt * 0.6).toFixed(1)})`}>
      <path
        d="M -72,14 C -88,-16 -80,-66 -48,-82 C -22,-96 22,-96 48,-80 C 80,-62 88,-14 72,14 C 66,28 54,36 42,34 L -42,34 C -54,36 -66,28 -72,14 Z"
        fill={HAIR}
        stroke={INK}
        strokeWidth="5.4"
        strokeLinejoin="round"
      />
      {/* Sculpted curved chibi tufts (cozy Image 1 silhouette, NOT jagged triangles!) */}
      <path
        d="M -54,-66 C -70,-82 -68,-98 -50,-92 C -42,-88 -36,-82 -30,-80 C -26,-98 -10,-112 0,-96 C 6,-88 10,-86 14,-86 C 24,-104 42,-104 44,-84 C 58,-92 70,-82 58,-60 Z"
        fill={HAIR}
        stroke={INK}
        strokeWidth="5.2"
        strokeLinejoin="round"
      />
    </g>
  );

  const renderFrontBangs = () => (
    <g transform={`translate(${(hOff.x * 0.7).toFixed(1)}, ${(hOff.y * 0.5).toFixed(1)}) rotate(${(hTilt * 0.4).toFixed(1)})`}>
      {!isBack ? (
        <>
          <path
            d="M -60,-18 C -58,-54 -28,-76 0,-74 C 30,-76 58,-54 62,-18 L 50,-16 L 36,-34 L 18,-15 L 0,-36 L -18,-16 L -35,-34 L -50,-16 Z"
            fill={HAIR}
            stroke={INK}
            strokeWidth="4.8"
            strokeLinejoin="round"
          />
          <path d="M -28,-64 Q -2,-76 26,-62" fill="none" stroke={HAIR_HI} strokeWidth="4.8" strokeLinecap="round" opacity="0.65" />
        </>
      ) : (
        <>
          <path
            d="M -70,12 C -84,-14 -78,-62 -48,-80 C -24,-94 24,-94 48,-78 C 78,-60 84,-14 70,12 C 66,26 52,36 42,34 L -42,34 C -54,36 -66,26 -70,12 Z"
            fill={HAIR}
            stroke={INK}
            strokeWidth="5.4"
            strokeLinejoin="round"
          />
          <path d="M -30,-68 Q 0,-80 32,-64" fill="none" stroke={HAIR_HI} strokeWidth="5" strokeLinecap="round" opacity="0.58" />
          <path d="M -42,30 L -32,14 L -16,30 L 0,14 L 16,30 L 32,14 L 44,30" fill={HAIR} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
        </>
      )}
    </g>
  );

  return (
    <g>
      {/* 1. Back Arm (when leaning/lying or behind torso) */}
      {!showCrossed && isSideLying && (
        <g>
          <CapsuleLimb ik={armIKR} fill={HOODIE_SH} width={18} />
          <Hand pos={armIKR.end} mirror />
        </g>
      )}

      {/* 2. Articulated IK Legs + Grounded Sneakers */}
      <g>
        <CapsuleLimb ik={legIKL} fill={isBack ? PANTS_SH : PANTS} width={22} />
        <Sneaker pos={legIKL.end} angleDeg={pose.footAngleLDeg} facing={shoeFacing} />
        <CapsuleLimb ik={legIKR} fill={isSideLying ? PANTS : isBack ? PANTS : PANTS_SH} width={22} />
        <Sneaker pos={legIKR.end} angleDeg={pose.footAngleRDeg} facing={shoeFacing} />
      </g>

      {/* 3. Non-front side arms (when behind/beside body, NOT snapping or crossing!) */}
      {!showCrossed && !isSideLying && (
        <g>
          <CapsuleLimb ik={armIKL} fill={isBack ? HOODIE : HOODIE_SH} width={19} cuffColor={HOODIE_SH} />
          <Hand pos={armIKL.end} />
          {!isRightArmFront && (
            <>
              <CapsuleLimb ik={armIKR} fill={isBack ? HOODIE_SH : HOODIE} width={19} cuffColor={HOODIE_SH} />
              <Hand pos={armIKR.end} mirror />
            </>
          )}
        </g>
      )}

      {/* 4. Olive Hoodie Torso (pivoted cleanly at hip root!) */}
      <g transform={`translate(${hip.x.toFixed(1)}, ${hip.y.toFixed(1)}) rotate(${torsoAngleDeg.toFixed(2)}) scale(${squashX.toFixed(3)}, ${squashY.toFixed(3)})`}>
        {/* Main soft rounded hoodie silhouette */}
        <path
          d="M -44,-78 L 44,-78 C 58,-56 58,-12 46,6 L -46,6 C -58,-12 -58,-56 -44,-78 Z"
          fill={HOODIE}
          stroke={INK}
          strokeWidth="5.4"
          strokeLinejoin="round"
        />
        {isBack ? (
          /* Cozy folded hood resting cleanly on back! */
          <path
            d="M -44,-78 C -36,-38 38,-38 46,-78 C 30,-94 -30,-94 -44,-78 Z"
            fill={HOODIE_SH}
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
        ) : (
          <>
            {/* Front collar recess + kangaroo pocket */}
            <path d="M -38,-78 C -22,-58 22,-58 38,-78" fill={HOODIE_SH} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
            <path d="M -28,-24 L 28,-24 L 32,2 L -32,2 Z" fill={HOODIE_SH} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
            {/* Cozy waist rib */}
            <path d="M -46,0 L 46,0" stroke={INK} strokeWidth="3.2" opacity="0.28" />
          </>
        )}
      </g>

      {/* 5. Physics-Driven Verlet Gravity Drawstrings (ALWAYS hang downward along +Y!) */}
      {!isBack && (
        <g>
          <VerletString pts={pose.drawstringL} />
          <VerletString pts={pose.drawstringR} />
        </g>
      )}

      {/* 6. Clean Two-Layer Crossed Arms (when leaning against 'S'!) */}
      {showCrossed && (
        <g>
          {/* Under-arm (right sleeve tucked across belly) */}
          <path
            d={`M ${crossUpperR.x.toFixed(1)},${crossUpperR.y.toFixed(1)} L ${crossElbowR.x.toFixed(1)},${crossElbowR.y.toFixed(1)} L ${crossHandR.x.toFixed(1)},${crossHandR.y.toFixed(1)}`}
            fill="none"
            stroke={INK}
            strokeWidth="29"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M ${crossUpperR.x.toFixed(1)},${crossUpperR.y.toFixed(1)} L ${crossElbowR.x.toFixed(1)},${crossElbowR.y.toFixed(1)} L ${crossHandR.x.toFixed(1)},${crossHandR.y.toFixed(1)}`}
            fill="none"
            stroke={HOODIE_SH}
            strokeWidth="19"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Hand pos={crossHandR} />

          {/* Over-arm (left sleeve resting confidently over top!) */}
          <path
            d={`M ${crossUpperL.x.toFixed(1)},${crossUpperL.y.toFixed(1)} L ${crossElbowL.x.toFixed(1)},${crossElbowL.y.toFixed(1)} L ${crossHandL.x.toFixed(1)},${crossHandL.y.toFixed(1)}`}
            fill="none"
            stroke={INK}
            strokeWidth="29"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M ${crossUpperL.x.toFixed(1)},${crossUpperL.y.toFixed(1)} L ${crossElbowL.x.toFixed(1)},${crossElbowL.y.toFixed(1)} L ${crossHandL.x.toFixed(1)},${crossHandL.y.toFixed(1)}`}
            fill="none"
            stroke={HOODIE}
            strokeWidth="19"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Hand pos={crossHandL} mirror />
        </g>
      )}

      {/* 7. Front Top Arm when side-lying (drapes casually over waist!) */}
      {!showCrossed && isSideLying && (
        <g>
          <CapsuleLimb ik={armIKL} fill={HOODIE} width={18} />
          <Hand pos={armIKL.end} />
        </g>
      )}

      {/* 8. Head (pivoted smoothly at neck socket with natural independent world angle!) */}
      <g transform={`translate(${neck.x.toFixed(1)}, ${(neck.y - 36).toFixed(1)}) rotate(${headAngleDeg.toFixed(2)})`}>
        {renderBackHair()}
        {/* Neck shadow ONLY on front/side views so it never bleeds over the back hood! */}
        {!isBack && <path d="M -16,42 Q 0,50 16,42 L 16,56 L -16,56 Z" fill={SKIN_SH} />}

        {isBack ? (
          <>
            {/* Cute left ear & cheek peeking while looking back-left! */}
            <circle cx="-54" cy="4" r="14" fill={SKIN} stroke={INK} strokeWidth="5" />
            <ellipse cx="-16" cy="-4" rx="52" ry="48" fill={SKIN} stroke={INK} strokeWidth="5.4" />
            {renderFrontBangs()}
            {pose.surprise > 0.15 && (
              <g transform={`translate(-84, -56) scale(${pose.surprise.toFixed(2)}) rotate(-14)`}>
                <path d="M -9,-32 L 9,-32 L 4,-4 L -4,-4 Z" fill="#FFFFFF" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
                <circle cx="0" cy="11" r="6.5" fill="#FFFFFF" stroke={INK} strokeWidth="4.4" />
              </g>
            )}
          </>
        ) : (
          <>
            {/* Ears */}
            <circle cx="-56" cy="4" r="14.5" fill={SKIN} stroke={INK} strokeWidth="5" />
            <circle cx="56" cy="4" r="14.5" fill={SKIN} stroke={INK} strokeWidth="5" />
            {/* Face */}
            <ellipse cx="0" cy="-2" rx="58" ry="51" fill={SKIN} stroke={INK} strokeWidth="5.5" />
            {/* Cozy blush ovals */}
            <ellipse cx="-34" cy="18" rx="11.5" ry="6.2" fill={BLUSH} opacity="0.78" />
            <ellipse cx="34" cy="18" rx="11.5" ry="6.2" fill={BLUSH} opacity="0.78" />

            {/* Expressive eyes */}
            {mood === "fall" || mood === "startled" ? (
              <>
                <circle cx="-20" cy="4" r="8.8" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
                <circle cx="-20" cy="4" r="3.6" fill={INK} />
                <circle cx="20" cy="4" r="8.8" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
                <circle cx="20" cy="4" r="3.6" fill={INK} />
              </>
            ) : (
              <>
                <ellipse cx="-20" cy="4" rx="5.6" ry={8.2 * eyeScaleY} fill={INK} />
                <ellipse cx="20" cy="4" rx="5.6" ry={8.2 * eyeScaleY} fill={INK} />
              </>
            )}

            {/* Eyebrows */}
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
            ) : mood === "cool" || mood === "smirk" ? (
              <path d="M -8,23 Q 4,30 14,19" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
            ) : (
              <path d="M -10,21 Q 0,31 10,21" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
            )}

            {/* Round Black-Frame Glasses + Diagonal Lens Glint */}
            {pose.glassesOn > 0.02 && (
              <g
                transform={`translate(0, ${pose.glassesDropY.toFixed(1)}) rotate(${pose.glassesTiltDeg.toFixed(1)})`}
                opacity={Math.min(1, pose.glassesOn * 1.4)}
              >
                <circle cx="-21" cy="4" r="17.5" fill="rgba(255,255,255,0.22)" stroke={INK} strokeWidth="4.6" />
                <circle cx="21" cy="4" r="17.5" fill="rgba(255,255,255,0.22)" stroke={INK} strokeWidth="4.6" />
                <line x1="-3.5" y1="3" x2="3.5" y2="3" stroke={INK} strokeWidth="4.6" />
                <line x1="-38.5" y1="2" x2="-55" y2="-1" stroke={INK} strokeWidth="4" />
                <line x1="38.5" y1="2" x2="55" y2="-1" stroke={INK} strokeWidth="4" />
                {pose.glintProgress > 0.02 && pose.glintProgress < 0.98 && (
                  <line
                    x1={-33 + pose.glintProgress * 22}
                    y1={-10}
                    x2={-23 + pose.glintProgress * 22}
                    y2={18}
                    stroke="#FFFFFF"
                    strokeWidth="6"
                    strokeLinecap="round"
                    opacity={Math.sin(pose.glintProgress * Math.PI)}
                  />
                )}
              </g>
            )}

            {renderFrontBangs()}
          </>
        )}
      </g>

      {/* 9. Foreground Right Arm (drawn IN FRONT of hair/head for glasses adjust & crisp SNAP!) */}
      {!showCrossed && !isSideLying && isRightArmFront && (
        <g>
          <CapsuleLimb ik={armIKR} fill={HOODIE} width={19} cuffColor={HOODIE_SH} />
          <Hand pos={armIKR.end} isSnap={isSnapping} snapBurst={pose.snapGesture} />
        </g>
      )}
    </g>
  );
};
