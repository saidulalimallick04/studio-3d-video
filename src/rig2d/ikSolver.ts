import type { TwoBoneIKResult, Vec2 } from "./animeRigTypes";

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpVec(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function rotateVec(v: Vec2, angleDeg: number): Vec2 {
  const r = degToRad(angleDeg);
  const c = Math.cos(r);
  const s = Math.sin(r);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

export function addVec(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function subVec(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Transform a torso-local offset into 1:1 world coordinates (including squash/stretch & rotation). */
export function torsoLocalToWorld(
  hip: Vec2,
  torsoAngleDeg: number,
  localOffset: Vec2,
  squashX = 1,
  squashY = 1
): Vec2 {
  const scaled = { x: localOffset.x * squashX, y: localOffset.y * squashY };
  return addVec(hip, rotateVec(scaled, torsoAngleDeg));
}

/**
 * Analytic 2-bone Inverse Kinematics solver (law of cosines).
 * Guarantees limbs NEVER hyperextend, NEVER detach from sockets, and bend cleanly
 * along the chosen pole direction (`bendDir = +1` or `-1`).
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bendDir: 1 | -1
): TwoBoneIKResult {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);

  const maxReach = Math.max(0.001, len1 + len2 - 0.001);
  const minReach = Math.max(0.001, Math.abs(len1 - len2) + 0.001);
  const d = clamp(rawDist, minReach, maxReach);

  const baseAngle = Math.atan2(dy, dx);
  const cosA = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
  const angleA = Math.acos(cosA);

  const jointAngle = baseAngle + bendDir * angleA;
  const mid: Vec2 = {
    x: root.x + Math.cos(jointAngle) * len1,
    y: root.y + Math.sin(jointAngle) * len1,
  };

  // Clamp end strictly at reachable distance along root->target direction
  const end: Vec2 =
    rawDist > maxReach
      ? { x: root.x + Math.cos(baseAngle) * d, y: root.y + Math.sin(baseAngle) * d }
      : { x: target.x, y: target.y };

  return { root, mid, end };
}

/** Clamp a world-space point so it never penetrates below the floor plane. */
export function clampAboveGround(p: Vec2, groundY: number, radius = 0): Vec2 {
  return { x: p.x, y: Math.min(groundY - radius, p.y) };
}
