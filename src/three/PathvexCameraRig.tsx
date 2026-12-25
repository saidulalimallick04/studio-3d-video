import type { PathvexCameraShot } from "../schema/pathvexManifest";

export interface PathvexCameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/**
 * Multi-perspective camera choreography for the Pathvex Promo Film:
 * - top-rpg isometric diorama
 * - top-eagle unobstructed bird's-eye chaos view
 * - first-person-pov looking down at notebook/Excel/phone
 * - B-roll macros (buzzing phone stack, blender glass drop, unified Pathvex portal)
 * - dramatic low-angle Kabir blend reveal & clean hero-to-camera end card
 */
export function getPathvexCameraPose(
  shot: PathvexCameraShot,
  t: number,
  isVertical: boolean
): PathvexCameraPose {
  const ease = t * t * (3 - 2 * t);
  const zv = isVertical ? 1.0 : 0.78;

  switch (shot) {
    case "top-rpg":
      // Back-right 3/4 isometric diorama: clearly shows Arjun WORKING at his desk with laptop, notebook & phone facing HIM!
      return {
        position: lerp3([3.1 * zv, 4.05, -3.65 * zv], [2.25 * zv, 3.1, -2.95 * zv], ease),
        target: lerp3([0.0, 1.25, 0.15], [0.0, 1.32, 0.2], ease),
        fov: isVertical ? 45 : 38,
      };
    case "over-shoulder-arjun":
      // Back-right corner OTS: Arjun's shoulder/head foreground left, messy Excel + notebook + phone facing HIM!
      return {
        position: lerp3([1.22, 2.34, -2.05], [0.95, 2.2, -1.82], ease),
        target: [-0.08, 1.38, 0.18],
        fov: isVertical ? 45 : 38,
      };
    case "broll-phone-macro":
      // Clean wide side-behind angle framing smartphone + all 5 climbing cards w/ full left/right margins
      return {
        position: lerp3([-1.42, 2.18, -1.68], [-1.3, 2.08, -1.48], ease),
        target: [-0.74, 1.56, 0.22],
        fov: isVertical ? 54 : 42,
      };
    case "first-person-pov":
      // True Arjun eye-level POV looking straight down/forward across his own Excel screen, notebook & buzzing phone!
      return {
        position: lerp3([0.12, 2.26, -0.58], [-0.14, 2.12, -0.48], ease),
        target: lerp3([0.28, 1.18, 0.22], [-0.45, 1.18, 0.22], ease),
        fov: isVertical ? 56 : 46,
      };
    case "top-eagle":
      // High bird's-eye slightly behind Arjun: surrounded by chaos oriented cleanly toward HIM
      return {
        position: lerp3([-0.05, 4.35, -1.55], [0.05, 3.85, -1.2], ease),
        target: [0.0, 1.15, 0.08],
        fov: isVertical ? 50 : 42,
      };
    case "closeup-arjun":
      // Authentic front 180-degree reverse angle for emotional exhaustion / call delivery
      return {
        position: lerp3([0.32, 2.28, 2.55], [0.16, 2.24, 2.3], ease),
        target: [0.0, 1.96, -0.58],
        fov: isVertical ? 38 : 34,
      };
    case "medium-arjun-phone":
      // Front reverse angle over the back of his sleek laptop lid while he calls Kabir
      return {
        position: lerp3([1.22, 2.34, 3.05], [0.85, 2.28, 2.75], ease),
        target: [0.0, 1.82, -0.48],
        fov: isVertical ? 40 : 35,
      };
    case "over-shoulder-kabir":
      return {
        position: lerp3([-1.15, 2.12, 2.9], [-0.92, 2.05, 2.6], ease),
        target: [0.2, 1.7, -0.3],
        fov: isVertical ? 40 : 35,
      };
    case "closeup-kabir":
      return {
        position: lerp3([-0.25, 2.14, 2.62], [-0.08, 2.08, 2.32], ease),
        target: [0.0, 1.94, -0.45],
        fov: isVertical ? 37 : 33,
      };
    case "broll-blender-macro":
      return {
        position: lerp3([1.15, 2.04, 3.0], [0.96, 1.92, 2.65], ease),
        target: [0.68, 1.72, 0.24],
        fov: isVertical ? 44 : 36,
      };
    case "dramatic-low-kabir":
      return {
        position: lerp3([1.22, 1.56, 3.2], [0.85, 1.72, 2.8], ease),
        target: [0.35, 1.82, -0.05],
        fov: isVertical ? 46 : 38,
      };
    case "first-person-blender-surge":
      return {
        position: lerp3([0.68, 2.15, 1.52], [0.68, 1.92, 0.92], ease),
        target: [0.68, 1.5, 0.24],
        fov: lerp(46, 68, ease),
      };
    case "broll-portal-laptop":
      // Clean wide back-left 3/4 reveal mirroring establishing-clean-desk so ALL 4 Pathvex portal cards fit cleanly!
      return {
        position: lerp3([-1.75, 2.32, -2.55], [-2.05, 2.45, -2.85], ease),
        target: [0.08, 1.46, 0.2],
        fov: isVertical ? 46 : 38,
      };
    case "establishing-clean-desk":
      // Wide back-right 3/4 corner: Arjun sits relaxed on the right third while ALL 4 Pathvex portal cards shine clearly!
      return {
        position: lerp3([1.65, 2.38, -2.45], [2.12, 2.52, -2.85], ease),
        target: [-0.08, 1.46, 0.2],
        fov: isVertical ? 46 : 38,
      };
    case "hero-to-camera":
      // Warm front reverse shot of Arjun smiling over the sleek Pathvex-emblem back lid of his laptop
      return {
        position: lerp3([0.28, 2.38, 3.12], [0.0, 2.32, 3.35], ease),
        target: [0.0, 1.78, -0.35],
        fov: isVertical ? 40 : 35,
      };
  }
}

export function blendPathvexCamera(
  a: PathvexCameraPose,
  b: PathvexCameraPose,
  t: number
): PathvexCameraPose {
  const e = t * t * (3 - 2 * t);
  return {
    position: lerp3(a.position, b.position, e),
    target: lerp3(a.target, b.target, e),
    fov: lerp(a.fov, b.fov, e),
  };
}
