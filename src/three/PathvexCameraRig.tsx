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
      return {
        position: lerp3([-3.8 * zv, 4.6, 5.2 * zv], [-2.1 * zv, 3.2, 4.1 * zv], ease),
        target: lerp3([0.0, 1.15, -0.1], [0.0, 1.25, -0.2], ease),
        fov: isVertical ? 44 : 38,
      };
    case "over-shoulder-arjun":
      return {
        position: lerp3([-0.9, 2.05, 2.65], [-0.65, 1.98, 2.4], ease),
        target: [0.05, 1.48, -0.45],
        fov: isVertical ? 42 : 36,
      };
    case "broll-phone-macro":
      return {
        position: lerp3([0.85, 2.0, 2.48], [0.76, 1.88, 2.2], ease),
        target: [0.72, 1.46, 0.28],
        fov: isVertical ? 42 : 36,
      };
    case "first-person-pov":
      return {
        position: lerp3([-0.05, 2.38, 0.85], [0.22, 2.18, 0.72], ease),
        target: lerp3([-0.28, 1.12, -0.05], [0.42, 1.12, 0.15], ease),
        fov: isVertical ? 54 : 46,
      };
    case "top-eagle":
      return {
        position: lerp3([0.0, 4.35, 1.1], [0.1, 3.8, 0.85], ease),
        target: [0.0, 1.15, -0.1],
        fov: isVertical ? 48 : 42,
      };
    case "closeup-arjun":
      return {
        position: lerp3([0.28, 2.12, 2.6], [0.12, 2.08, 2.32], ease),
        target: [0.0, 1.92, -0.55],
        fov: isVertical ? 38 : 34,
      };
    case "medium-arjun-phone":
      return {
        position: lerp3([1.25, 2.18, 3.1], [0.85, 2.12, 2.8], ease),
        target: [0.0, 1.72, -0.45],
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
      return {
        position: lerp3([-0.12, 1.78, 1.86], [0.0, 1.66, 1.52], ease),
        target: [0.0, 1.44, 0.08],
        fov: isVertical ? 42 : 36,
      };
    case "establishing-clean-desk":
      return {
        position: lerp3([0.1, 2.05, 2.45], [0.0, 2.12, 3.35], ease),
        target: [0.0, 1.62, -0.25],
        fov: isVertical ? 44 : 38,
      };
    case "hero-to-camera":
      return {
        position: lerp3([0.0, 2.26, 3.12], [0.0, 2.22, 3.35], ease),
        target: [0.0, 1.72, -0.25],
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
