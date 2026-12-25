import { createTimeline, spring } from "animejs";
import { SAMI_RIG_SPEC, type RigMood, type RigView, type SolvedSamiFrame, type Vec2 } from "./animeRigTypes";
import { clamp, lerp, lerpVec, torsoLocalToWorld } from "./ikSolver";
import { bakeMatterFall, bakeSecondaryPhysics } from "./matterPhysicsBake";

export const SCENE_WIDTH = 1920;
export const SCENE_HEIGHT = 1080;
export const SCENE_CX = SCENE_WIDTH / 2; // 960
export const GROUND_Y = 785; // Single sacred floor plane for ALL rigs, physics & shadows!
export const WALL_S_X = 876; // Exact world-X coordinate of the solid left edge of 'S'
export const FALL_START_FRAME = 186;
export const TOTAL_FRAMES = 270;
export const FPS = 30;

interface TimelineState {
  hipX: number;
  hipY: number;
  torsoAngle: number;
  headAngle: number;
  squashX: number;
  squashY: number;
  footLX: number;
  footLY: number;
  footRX: number;
  footRY: number;
  handLX: number;
  handLY: number;
  handRX: number;
  handRY: number;
  armsCrossed: number;
  surprise: number;
  glassesOn: number;
  glassesDropY: number;
  glassesTilt: number;
  glintProgress: number;
  snapProgress: number;
  snapGesture: number;
  lyingBlend: number;
  // Scene-level prop physics
  samiScale: number;
  samiLeftX: number;
  samiRot: number;
  sPushX: number;
  collapsePop: number;
  titlePop: number;
  camScale: number;
}

export interface BakedSamiSequence {
  frames: SolvedSamiFrame[];
  samiLeftX: number[];
  samiScale: number[];
  samiRot: number[];
  sPushX: number[];
  collapsePop: number[];
  titlePop: number[];
  camScale: number[];
}

const fToMs = (frame: number) => (frame / FPS) * 1000;

/** Subtle deterministic eye blink curve (0 = open, 1 = closed) */
function computeBlink(tSec: number, period = 2.6): number {
  const m = (tSec + 0.55) % period;
  if (m < 0.06) return m / 0.06;
  if (m < 0.14) return 1 - (m - 0.06) / 0.08;
  return 0;
}

/**
 * Builds the full 270-frame animation deterministically using:
 * 1. **Anime.js v4** seekable timeline (`autoplay: false` + `spring()`) for smooth acting & arcs
 * 2. **Matter.js 0.20** fixed-timestep 120 Hz rigid-body simulation for the fall, bounce & floor contact
 * 3. **Verlet particle rope chains** + hair spring oscillator for real gravity-obeying drawstrings & hair
 */
export function bakeSamiSequence(): BakedSamiSequence {
  const spec = SAMI_RIG_SPEC;
  const ankleFloorY = GROUND_Y - spec.footSoleOffset; // 771 — sneaker bottom rests EXACTLY at 785!

  // --- 1. Build Anime.js v4 seek-driven choreography state ---
  const st: TimelineState = {
    hipX: SCENE_CX,
    hipY: GROUND_Y - 22,
    torsoAngle: -6,
    headAngle: -8,
    squashX: 1,
    squashY: 1,
    footLX: SCENE_CX - 54,
    footLY: ankleFloorY,
    footRX: SCENE_CX + 6,
    footRY: ankleFloorY,
    handLX: SCENE_CX - 66,
    handLY: GROUND_Y - 122,
    handRX: SCENE_CX + 46,
    handRY: GROUND_Y - 54,
    armsCrossed: 0,
    surprise: 0,
    glassesOn: 0,
    glassesDropY: -36,
    glassesTilt: -15,
    glintProgress: 0,
    snapProgress: 0,
    snapGesture: 0,
    lyingBlend: 0,
    samiScale: 0.001,
    samiLeftX: SCENE_CX - 120,
    samiRot: 0,
    sPushX: 0,
    collapsePop: 0,
    titlePop: 0,
    camScale: 1,
  };

  const tl = createTimeline({ autoplay: false, defaults: { ease: "inOutQuad" } });

  // Beat 1: Startled reaction right after crew calls out ("Arre bhai, camera kab ka chalu hai!")
  tl.add(st, { surprise: 1, duration: fToMs(6), ease: spring({ stiffness: 320, damping: 14, mass: 0.8 }) }, fToMs(34));
  tl.add(st, { hipY: GROUND_Y - 30, torsoAngle: -10, headAngle: -14, duration: fToMs(5), ease: "outBack" }, fToMs(34));
  tl.add(st, { hipY: GROUND_Y - 22, torsoAngle: -6, headAngle: -8, duration: fToMs(6) }, fToMs(39));

  // Beat 2a: Anticipation squash (FEET LOCKED AT ankleFloorY = 771!)
  tl.add(
    st,
    {
      hipY: GROUND_Y - 14,
      squashX: 1.18,
      squashY: 0.82,
      torsoAngle: -4,
      handLX: SCENE_CX - 64,
      handLY: GROUND_Y - 46,
      handRX: SCENE_CX + 62,
      handRY: GROUND_Y - 46,
      duration: fToMs(7),
      ease: "outQuad",
    },
    fToMs(45)
  );
  tl.add(st, { camScale: 1.1, duration: fToMs(48), ease: "inOutSine" }, fToMs(45));

  // Beat 2b: Parabolic jump & turn to front (exact ballistic arc added cleanly in per-frame pass!)
  tl.add(
    st,
    {
      torsoAngle: 0,
      headAngle: 0,
      squashX: 0.92,
      squashY: 1.12,
      handLX: SCENE_CX - 66,
      handLY: GROUND_Y - 148,
      handRX: SCENE_CX + 66,
      handRY: GROUND_Y - 148,
      footLX: SCENE_CX - 28,
      footRX: SCENE_CX + 28,
      surprise: 0,
      duration: fToMs(10),
      ease: "outQuad",
    },
    fToMs(52)
  );

  // Beat 2c: Landing impact squash pivoted at grounded feet (f 71..80)
  tl.add(
    st,
    {
      hipY: GROUND_Y - 62,
      squashX: 1.16,
      squashY: 0.85,
      footLX: SCENE_CX - 26,
      footLY: ankleFloorY,
      footRX: SCENE_CX + 26,
      footRY: ankleFloorY,
      handLX: SCENE_CX - 60,
      handLY: GROUND_Y - 62,
      handRX: SCENE_CX + 60,
      handRY: GROUND_Y - 62,
      duration: fToMs(4),
      ease: "outQuad",
    },
    fToMs(71)
  );
  tl.add(
    st,
    {
      hipY: GROUND_Y - 78,
      squashX: 1,
      squashY: 1,
      handLX: SCENE_CX - 54,
      handLY: GROUND_Y - 76,
      handRX: SCENE_CX + 56,
      handRY: GROUND_Y - 76,
      duration: fToMs(7),
      ease: spring({ stiffness: 280, damping: 16, mass: 0.9 }),
    },
    fToMs(75)
  );

  // Beat 3: Glasses drop crooked -> Right hand reaches UP in front of face to straighten -> Glint -> SNAP!
  tl.add(st, { glassesOn: 1, glassesDropY: 0, duration: fToMs(8), ease: "outCubic" }, fToMs(81));
  // Right hand reaches cleanly to right glasses rim (in front of cheek, NOT behind hair!)
  tl.add(
    st,
    {
      handRX: SCENE_CX + 46,
      handRY: GROUND_Y - 196,
      headAngle: -3,
      duration: fToMs(7),
      ease: "outCubic",
    },
    fToMs(84)
  );
  // Straighten crooked glasses!
  tl.add(
    st,
    {
      glassesTilt: 0,
      headAngle: 2,
      duration: fToMs(5),
      ease: spring({ stiffness: 360, damping: 15, mass: 0.7 }),
    },
    fToMs(91)
  );
  // Diagonal white lens glint sweep
  tl.add(st, { glintProgress: 1, duration: fToMs(10), ease: "linear" }, fToMs(94));

  // Right arm sweeps clearly OUT to the right-front side for an unmistakable SNAP!
  tl.add(
    st,
    {
      handRX: SCENE_CX + 124,
      handRY: GROUND_Y - 168,
      handLX: SCENE_CX - 56,
      handLY: GROUND_Y - 82,
      headAngle: -2,
      snapProgress: 1,
      duration: fToMs(10),
      ease: "outBack",
    },
    fToMs(99)
  );
  // Finger pinch -> snap open burst at f 109..118!
  tl.add(st, { snapGesture: 1, duration: fToMs(6), ease: "outQuad" }, fToMs(109));

  // Beat 4: Giant bulky "SAMI" bursts from behind & slides right so 'S' left edge stops at WALL_S_X!
  tl.add(
    st,
    {
      samiScale: 1,
      samiLeftX: WALL_S_X,
      duration: fToMs(26),
      ease: spring({ stiffness: 190, damping: 16, mass: 1.0 }),
    },
    fToMs(119)
  );
  tl.add(st, { camScale: 1.0, duration: fToMs(28), ease: "inOutSine" }, fToMs(120));
  tl.add(st, { snapProgress: 0, snapGesture: 0, duration: fToMs(10) }, fToMs(120));

  // Sami walks smoothly LEFT with proper foot-planted IK cycle (f 120..149)
  const leanHipX = WALL_S_X - 88; // 788 (outer right shoulder kisses WALL_S_X, head stays clear!)
  const leanFootLX = WALL_S_X - 134; // 742 (ahead left, flat on floor carrying forward balance)
  const leanFootRX = WALL_S_X - 84; // 792 (relaxed right foot, toe-tap hinged!)
  tl.add(st, { hipX: leanHipX - 8, duration: fToMs(29), ease: "inOutSine" }, fToMs(120));

  // Beat 5: Lean BACK/RIGHT solidly onto 'S' (feet stay 100% locked flat on GROUND_Y!)
  tl.add(
    st,
    {
      hipX: leanHipX,
      hipY: GROUND_Y - 78, // natural effortless lean height — slight relaxed knee bend!
      torsoAngle: 15, // upper back/right shoulder presses flush against WALL_S_X!
      headAngle: -2, // head stays casually level looking at viewer!
      footLX: leanFootLX,
      footLY: ankleFloorY,
      footRX: leanFootRX,
      footRY: ankleFloorY,
      armsCrossed: 1,
      duration: fToMs(11),
      ease: spring({ stiffness: 220, damping: 15, mass: 1.0 }),
    },
    fToMs(149)
  );
  // Subtle 'S' recoil push right when Sami's shoulder contacts it!
  tl.add(st, { sPushX: 12, duration: fToMs(4), ease: "outQuad" }, fToMs(152));
  tl.add(st, { sPushX: 0, duration: fToMs(10), ease: spring({ stiffness: 260, damping: 12, mass: 0.8 }) }, fToMs(156));

  // Beat 6: 'S' collapses inward to a single center point (f 186..198)!
  tl.add(
    st,
    {
      samiLeftX: SCENE_CX,
      samiScale: 0.01,
      samiRot: 18,
      duration: fToMs(12),
      ease: "inQuad",
    },
    fToMs(186)
  );
  tl.add(st, { collapsePop: 1, duration: fToMs(9), ease: "outQuad" }, fToMs(195));

  // Beat 7: Bulky BANG PIAN episode title pops above resting character!
  tl.add(
    st,
    {
      titlePop: 1,
      duration: fToMs(15),
      ease: spring({ stiffness: 210, damping: 12, mass: 0.9 }),
    },
    fToMs(224)
  );
  tl.add(st, { camScale: 1.03, duration: fToMs(20), ease: "outQuad" }, fToMs(224));

  // --- 2. Bake real Matter.js ragdoll fall starting EXACTLY from frame 186 lean pose! ---
  const fallBake = bakeMatterFall({
    startFrame: FALL_START_FRAME,
    durationFrames: 40, // f 186..225
    fps: FPS,
    groundY: GROUND_Y,
    initialHip: { x: leanHipX, y: GROUND_Y - 78 },
    initialTorsoAngleDeg: 15,
    targetCenterX: SCENE_CX,
  });

  // --- 3. Sample every frame (0..269) + collect anchors for Verlet drawstring/hair physics ---
  const baseFrames: Array<{
    view: RigView;
    mood: RigMood;
    hip: Vec2;
    torsoAngleDeg: number;
    headAngleDeg: number;
    squashX: number;
    squashY: number;
    footL: Vec2;
    footR: Vec2;
    footAngleLDeg: number;
    footAngleRDeg: number;
    handL: Vec2;
    handR: Vec2;
    armBendL: 1 | -1;
    armBendR: 1 | -1;
    legBendL: 1 | -1;
    legBendR: 1 | -1;
    armsCrossed: number;
    surprise: number;
    glassesOn: number;
    glassesDropY: number;
    glassesTiltDeg: number;
    glintProgress: number;
    snapProgress: number;
    snapGesture: number;
    blink: number;
    shadowX: number;
    shadowRx: number;
    shadowRy: number;
    shadowAlpha: number;
    isRagdoll: boolean;
    lyingBlend: number;
  }> = [];

  const samiLeftXArr: number[] = [];
  const samiScaleArr: number[] = [];
  const samiRotArr: number[] = [];
  const sPushXArr: number[] = [];
  const collapsePopArr: number[] = [];
  const titlePopArr: number[] = [];
  const camScaleArr: number[] = [];

  const anchors: Array<{ strL: Vec2; strR: Vec2; head: Vec2; torsoAngleDeg: number }> = [];

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const tSec = f / FPS;
    tl.seek(tSec * 1000);

    let view: RigView = "front";
    let mood: RigMood = "cool";
    let hip: Vec2 = { x: st.hipX, y: st.hipY };
    let torsoAngleDeg = st.torsoAngle;
    let headAngleDeg = st.headAngle;
    let squashX = st.squashX;
    let squashY = st.squashY;
    let footL: Vec2 = { x: st.footLX, y: st.footLY };
    let footR: Vec2 = { x: st.footRX, y: st.footRY };
    let footAngleLDeg = 0;
    let footAngleRDeg = 0;
    let handL: Vec2 = { x: st.handLX, y: st.handLY };
    let handR: Vec2 = { x: st.handRX, y: st.handRY };
    let armBendL: 1 | -1 = 1;
    let armBendR: 1 | -1 = -1;
    let legBendL: 1 | -1 = 1;
    let legBendR: 1 | -1 = -1;
    let armsCrossed = st.armsCrossed;
    let glassesTiltDeg = st.glassesTilt;
    let isRagdoll = false;
    let lyingBlend = 0;

    // Gentle living breathing curve (NEVER frozen!)
    const breath = Math.sin(tSec * 4.4) * 2.4;

    if (f < 45) {
      // Beat 1: Seated cozy back-left fidgeting continuously on GROUND_Y!
      view = "back-left";
      mood = f >= 34 ? "startled" : "busy";
      const scratch = Math.sin(tSec * 15.5) * 7;
      const tap = Math.abs(Math.sin(tSec * 8.2)) * 9;
      hip = { x: SCENE_CX + 8, y: GROUND_Y - 22 + breath * 0.45 - (f >= 34 ? Math.sin(clamp((f - 34) / 6, 0, 1) * Math.PI) * 14 : 0) };
      torsoAngleDeg = st.torsoAngle + Math.sin(tSec * 5.2) * 3.0;
      headAngleDeg = st.headAngle + Math.sin(tSec * 7.8) * 4.5;
      // Both knees bent forward-left, sneakers resting flat ON GROUND_Y!
      footL = { x: SCENE_CX - 62, y: ankleFloorY };
      footR = { x: SCENE_CX - 18, y: ankleFloorY };
      footAngleLDeg = -tap; // nervous little toe-tap on left foot!
      // Left hand fidgets near hair; right hand taps thigh nervously!
      handL = { x: SCENE_CX - 54 + scratch * 0.5, y: GROUND_Y - 122 + scratch * 0.8 };
      handR = { x: SCENE_CX + 40, y: GROUND_Y - 52 + Math.sin(tSec * 12) * 5 };
      armBendL = 1;
      armBendR = -1;
      legBendL = 1;
      legBendR = 1;
    } else if (f < 52) {
      // Beat 2a: Anticipation squash (feet locked flat on GROUND_Y!)
      view = "back-left";
      mood = "startled";
      footL = { x: SCENE_CX - 56, y: ankleFloorY };
      footR = { x: SCENE_CX - 6, y: ankleFloorY };
    } else if (f < 71) {
      // Beat 2b: TRUE Parabolic Ballistic Jump & Smooth Turn!
      const jt = (f - 52) / 19; // 0..1
      const arc = 4 * jt * (1 - jt); // exact parabola peaking at 1.0 at jt=0.5!
      const jumpLift = arc * 148;
      hip = { x: SCENE_CX, y: GROUND_Y - 76 - jumpLift };
      // Smooth back-left -> side-front -> front transition across apex (NO flat 2D card crush!)
      view = jt < 0.34 ? "back-left" : jt < 0.54 ? "side-front" : "front";
      mood = "startled";
      torsoAngleDeg = lerp(-12, 0, jt) + Math.sin(jt * Math.PI) * 8;
      headAngleDeg = Math.sin(jt * Math.PI) * -6;
      // Tuck knees naturally in mid-air!
      const tuck = arc * 24;
      footL = { x: hip.x - 28, y: hip.y + 68 - tuck };
      footR = { x: hip.x + 28, y: hip.y + 64 - tuck * 0.8 };
      footAngleLDeg = arc * 18;
      footAngleRDeg = arc * 14;
      handL = { x: hip.x - 84, y: hip.y - 98 + Math.cos(jt * Math.PI) * 16 };
      handR = { x: hip.x + 84, y: hip.y - 98 - Math.cos(jt * Math.PI) * 16 };
      armBendL = 1;
      armBendR = -1;
    } else if (f < 120) {
      // Beat 2c + Beat 3: Standing solid on GROUND_Y -> Glasses -> Glint -> Crisp SNAP!
      view = "front";
      mood = f < 93 ? "startled" : "cool";
      hip.y = (f < 75 ? st.hipY : GROUND_Y - 82) + breath * 0.85;
      footL = { x: SCENE_CX - 25, y: ankleFloorY };
      footR = { x: SCENE_CX + 25, y: ankleFloorY };
      // Slight relaxed toe-tap after cool smirk locks in!
      if (f >= 96) {
        footAngleRDeg = -Math.abs(Math.sin(tSec * 6.5)) * 10;
      }
      if (f >= 109 && f < 118) {
        // Subtle head nod & crisp recoil on the SNAP!
        headAngleDeg += Math.sin(((f - 109) / 9) * Math.PI) * 5;
      }
      armBendL = 1;
      armBendR = 1;
      legBendL = 1;
      legBendR = -1;
    } else if (f < 149) {
      // Beat 4: Bouncy 3-step IK walk cycle LEFT (stance foot LOCKED ON GROUND_Y!)
      view = "front";
      mood = "cool";
      const wt = (f - 120) / 29;
      const cycle = wt * Math.PI * 3; // 3 crisp steps!
      const sL = Math.sin(cycle);
      const sR = Math.sin(cycle + Math.PI);
      const hipBob = Math.abs(Math.cos(cycle)) * 10;
      hip = { x: st.hipX, y: GROUND_Y - 78 - hipBob };
      torsoAngleDeg = Math.sin(cycle) * 4.5 - 4; // slight forward lean walking left
      headAngleDeg = Math.sin(cycle * 0.5) * 2.5;
      // Planted foot stays at ankleFloorY; swinging foot lifts in clean arc!
      footL = {
        x: hip.x - 24 + sL * 22,
        y: ankleFloorY - Math.max(0, sL) * 20,
      };
      footR = {
        x: hip.x + 24 + sR * 22,
        y: ankleFloorY - Math.max(0, sR) * 20,
      };
      // Counter-swinging arms with subtle elbow bend
      handL = { x: hip.x - 54 - sL * 16, y: hip.y - 16 - Math.max(0, -sL) * 14 };
      handR = { x: hip.x + 54 - sR * 16, y: hip.y - 16 - Math.max(0, -sR) * 14 };
    } else if (f < FALL_START_FRAME) {
      // Beat 5: Back/right-shoulder leaned squarely against WALL_S_X ('S')!
      // BOTH sneaker soles locked 100% flat on GROUND_Y; toe-tap hinged on right sole!
      view = "front";
      mood = "smirk";
      const sway = Math.sin(tSec * 4.6) * 1.4;
      hip = { x: st.hipX, y: st.hipY + breath * 0.55 };
      torsoAngleDeg = st.torsoAngle + sway * 0.35;
      headAngleDeg = st.headAngle + Math.sin(tSec * 3.8) * 2.5;
      footL = { x: leanFootLX, y: ankleFloorY };
      footR = { x: leanFootRX, y: ankleFloorY };
      footAngleRDeg = -Math.abs(Math.sin(tSec * 7.2)) * 14; // confident heel-planted toe tap!
      legBendL = 1; // effortless natural wall-lean knee angle (both knees slightly forward-left!)
      legBendR = 1;
      armsCrossed = st.armsCrossed;
    } else if (f < 224) {
      // Beat 6: REAL Matter.js rigid-body ragdoll tumble & floor impact bounce!
      isRagdoll = true;
      view = "front";
      mood = "fall";
      armsCrossed = 0;
      const idx = clamp(f - FALL_START_FRAME, 0, fallBake.samples.length - 1);
      const r = fallBake.samples[idx];
      // Blend smoothly over last 10 frames (f 214..223) into the anatomically cozy side-recline pose!
      const settleT = clamp((f - 213) / 11, 0, 1);
      const settleE = settleT * settleT * (3 - 2 * settleT);
      lyingBlend = settleE;
      if (settleE > 0.25) view = "side-lying";
      if (settleE > 0.45) mood = "dizzy";

      // Cozy resting pose targets (strictly ON GROUND_Y = 785!)
      const restHip: Vec2 = { x: SCENE_CX - 28, y: GROUND_Y - 30 };
      const restFootL: Vec2 = { x: SCENE_CX - 122, y: ankleFloorY }; // bottom leg extended flat ON floor!
      const restFootR: Vec2 = { x: SCENE_CX - 94, y: ankleFloorY - 28 }; // top leg bent happily!
      const restHandR: Vec2 = { x: SCENE_CX + 86, y: GROUND_Y - 28 }; // bottom forearm rests ON ground!
      const restHandL: Vec2 = { x: SCENE_CX + 16, y: GROUND_Y - 46 }; // top hand rests casually on waist!

      hip = lerpVec(r.hip, restHip, settleE);
      torsoAngleDeg = lerp(r.torsoAngleDeg, 72, settleE);
      headAngleDeg = lerp(r.headAngleDeg, 18, settleE);
      footL = lerpVec(r.footL, restFootL, settleE);
      footR = lerpVec(r.footR, restFootR, settleE);
      handL = lerpVec(r.handL, restHandL, settleE);
      handR = lerpVec(r.handR, restHandR, settleE);
      armBendR = 1;
      armBendL = 1;
      legBendL = -1;
      legBendR = 1;
      glassesTiltDeg = lerp(0, 14, clamp((f - 190) / 18, 0, 1));
    } else {
      // Beat 7: Alive, anatomically real relaxed side-reclining pose FLUSH on GROUND_Y!
      view = "side-lying";
      mood = "dizzy";
      lyingBlend = 1;
      armsCrossed = 0;
      const happyKick = Math.sin(tSec * 6.2) * 14;
      const headBob = Math.sin(tSec * 3.4) * 3.2;

      hip = { x: SCENE_CX - 28, y: GROUND_Y - 30 + breath * 0.35 };
      torsoAngleDeg = 72 + Math.sin(tSec * 4.1) * 1.4;
      headAngleDeg = 16 + headBob;
      // Bottom leg & shoe rest flush ON GROUND_Y; top leg bends casually upward kicking gently!
      footL = { x: SCENE_CX - 122, y: ankleFloorY };
      footR = { x: SCENE_CX - 94 + Math.sin(tSec * 6.2) * 6, y: ankleFloorY - 28 - Math.abs(Math.sin(tSec * 6.2)) * 12 };
      footAngleLDeg = -6;
      footAngleRDeg = -18 + happyKick;
      // Supporting arm rests flat ON GROUND_Y propping him comfortably; top arm rests casually on hip!
      handR = { x: SCENE_CX + 86, y: GROUND_Y - 28 };
      handL = { x: SCENE_CX + 16, y: GROUND_Y - 46 + breath * 0.6 };
      armBendR = 1;
      armBendL = 1;
      legBendL = -1;
      legBendR = 1;
      glassesTiltDeg = 14 + Math.sin(tSec * 3.8) * 1.6;
    }

    // Contact shadow derived directly from real foot/body height above GROUND_Y!
    const clearance = Math.max(0, Math.min(footL.y, footR.y) < ankleFloorY ? ankleFloorY - Math.min(footL.y, footR.y) : 0);
    const airborneRatio = clamp(clearance / 180, 0, 1);
    const shadowX = lyingBlend > 0.2 ? SCENE_CX - 16 : (footL.x + footR.x) * 0.5;
    const shadowRx = lyingBlend > 0.2 ? lerp(78, 168, lyingBlend) : lerp(92, 46, airborneRatio);
    const shadowRy = lyingBlend > 0.2 ? 19 : lerp(21, 10, airborneRatio);
    const shadowAlpha = lerp(0.36, 0.14, airborneRatio);

    // Compute world-space anchors for Verlet hoodie drawstrings + hair spring!
    const strL = torsoLocalToWorld(hip, torsoAngleDeg, { x: -14, y: -72 }, squashX, squashY);
    const strR = torsoLocalToWorld(hip, torsoAngleDeg, { x: 14, y: -72 }, squashX, squashY);
    const headAnchor = torsoLocalToWorld(hip, torsoAngleDeg, { x: 0, y: -spec.hipToNeck }, squashX, squashY);
    anchors.push({ strL, strR, head: headAnchor, torsoAngleDeg });

    baseFrames.push({
      view,
      mood,
      hip,
      torsoAngleDeg,
      headAngleDeg,
      squashX,
      squashY,
      footL,
      footR,
      footAngleLDeg,
      footAngleRDeg,
      handL,
      handR,
      armBendL,
      armBendR,
      legBendL,
      legBendR,
      armsCrossed,
      surprise: st.surprise,
      glassesOn: st.glassesOn,
      glassesDropY: st.glassesDropY,
      glassesTiltDeg,
      glintProgress: st.glintProgress,
      snapProgress: st.snapProgress,
      snapGesture: st.snapGesture,
      blink: computeBlink(tSec),
      shadowX,
      shadowRx,
      shadowRy,
      shadowAlpha,
      isRagdoll,
      lyingBlend,
    });

    samiLeftXArr.push(st.samiLeftX);
    samiScaleArr.push(st.samiScale);
    samiRotArr.push(st.samiRot);
    sPushXArr.push(st.sPushX);
    collapsePopArr.push(st.collapsePop);
    titlePopArr.push(st.titlePop);
    camScaleArr.push(st.camScale);
  }

  // --- 4. Run Verlet gravity rope chain bake for drawstrings + hair bounce! ---
  const secondary = bakeSecondaryPhysics(
    TOTAL_FRAMES,
    FPS,
    GROUND_Y,
    anchors,
    spec.drawstringSegments,
    spec.drawstringSegLen
  );

  const frames: SolvedSamiFrame[] = baseFrames.map((bf, i) => ({
    ...bf,
    drawstringL: secondary.drawstringL[i],
    drawstringR: secondary.drawstringR[i],
    hairOffset: secondary.hairOffset[i],
    hairTiltDeg: secondary.hairTiltDeg[i],
  }));

  return {
    frames,
    samiLeftX: samiLeftXArr,
    samiScale: samiScaleArr,
    samiRot: samiRotArr,
    sPushX: sPushXArr,
    collapsePop: collapsePopArr,
    titlePop: titlePopArr,
    camScale: camScaleArr,
  };
}
