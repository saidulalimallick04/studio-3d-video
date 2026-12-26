export interface Vec2 {
  x: number;
  y: number;
}

export type RigView = "back-left" | "side-front" | "front" | "side-lying";

export type RigMood = "busy" | "startled" | "cool" | "smirk" | "fall" | "dizzy";

/** Anatomical bone lengths & offsets for a cozy 2D chibi rig (1:1 world px). */
export interface ChibiRigSpec {
  hipToNeck: number;
  hipToShoulderY: number;
  shoulderHalfW: number;
  hipHalfW: number;
  upperArmLen: number;
  forearmLen: number;
  thighLen: number;
  shinLen: number;
  footSoleOffset: number; // ankle center to flat bottom of sneaker
  headRx: number;
  headRy: number;
  drawstringSegments: number;
  drawstringSegLen: number;
}

export const SAMI_RIG_SPEC: ChibiRigSpec = {
  hipToNeck: 82,
  hipToShoulderY: 66,
  shoulderHalfW: 44,
  hipHalfW: 22,
  upperArmLen: 38,
  forearmLen: 36,
  thighLen: 36,
  shinLen: 34,
  footSoleOffset: 14,
  headRx: 66,
  headRy: 58,
  drawstringSegments: 5,
  drawstringSegLen: 9.5,
};

/** Full world-space solved state for one video frame. */
export interface SolvedSamiFrame {
  view: RigView;
  mood: RigMood;
  hip: Vec2;
  torsoAngleDeg: number; // 0 = upright, + = leaning right (+X), - = leaning left
  headAngleDeg: number; // world-space head tilt (0 = upright level!)
  squashX: number;
  squashY: number;
  // IK targets in world space (always resolved strictly above groundY!)
  footL: Vec2;
  footR: Vec2;
  footAngleLDeg: number; // 0 = flat on floor, negative = toe lifted up
  footAngleRDeg: number;
  handL: Vec2;
  handR: Vec2;
  armBendL: 1 | -1;
  armBendR: 1 | -1;
  legBendL: 1 | -1;
  legBendR: 1 | -1;
  // Expressive & prop overlays
  armsCrossed: number; // 0..1 cleanly layered crossed-arm state
  surprise: number; // 0..1 exclamation pop
  glassesOn: number; // 0..1
  glassesDropY: number; // offset above eyes while sliding down
  glassesTiltDeg: number;
  glintProgress: number; // 0..1
  snapProgress: number; // 0..1
  snapGesture: number; // 0..1 open snap fingers
  blink: number; // 0..1
  // Physics-driven secondary motion (from Matter.js + Verlet chains!)
  drawstringL: Vec2[];
  drawstringR: Vec2[];
  hairOffset: Vec2;
  hairTiltDeg: number;
  // Contact shadow bounds calculated directly from actual foot/body contact!
  shadowX: number;
  shadowRx: number;
  shadowRy: number;
  shadowAlpha: number;
  // Debug / contact telemetry
  isRagdoll: boolean;
  lyingBlend: number; // 0 = standing/falling, 1 = relaxed side-lying on groundY
}

export interface TwoBoneIKResult {
  root: Vec2;
  mid: Vec2;
  end: Vec2;
}
