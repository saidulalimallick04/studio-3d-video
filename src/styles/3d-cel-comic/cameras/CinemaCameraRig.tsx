import type { CinemaCameraShot } from "../schema/cinemaManifest";
import { easeInOutCubic, lerp } from "../../../shared/easing";

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

/**
 * Multi-perspective camera shot definitions for the cozy 3D cafe world.
 * Supports 1st-person POV, 2nd/3rd-person OTS, wide establishing, top-eagle,
 * isometric top-RPG diorama, tight B-roll macro inserts, and A-roll hero shots.
 */
export function getCameraPoseForShot(
  shot: CinemaCameraShot,
  progress: number,
  timeSec: number,
  isVertical: boolean
): CameraPose {
  const p = easeInOutCubic(Math.min(1, Math.max(0, progress)));
  const fovScale = isVertical ? 1.15 : 1.0;
  // Subtle living handheld breath
  const breathX = Math.sin(timeSec * 1.1) * 0.03;
  const breathY = Math.cos(timeSec * 0.9) * 0.025;

  const addBreath = (pos: [number, number, number]): [number, number, number] => [
    pos[0] + breathX,
    pos[1] + breathY,
    pos[2],
  ];

  switch (shot) {
    case "top-rpg":
      // Classic isometric top-down RPG game diorama camera showing all 3 characters & both tables
      return {
        position: addBreath([lerp(5.2, 4.4, p), lerp(5.6, 5.0, p), lerp(6.2, 5.4, p)]),
        target: [0.45, 0.78, -0.35],
        fov: 40 * fovScale,
      };
    case "top-eagle":
      // Direct bird's-eye eagle view cleanly below ceiling lamps over table, coffees & phone
      return {
        position: addBreath([lerp(-0.18, 0.18, p), lerp(3.85, 3.45, p), lerp(0.95, 0.72, p)]),
        target: [0, 0.9, 0.0],
        fov: 50 * fovScale,
      };
    case "establishing-wide":
      return {
        position: addBreath([lerp(-0.35, 0.35, p), lerp(2.25, 2.05, p), lerp(6.2, 5.5, p)]),
        target: [0, 1.38, -0.2],
        fov: 43 * fovScale,
      };
    case "first-person-pov":
      // 1st-person POV looking from Behen's eyes straight down at her buzzing phone & coffee
      return {
        position: addBreath([-0.92, 1.88, 0.06]),
        target: [lerp(-0.38, -0.44, p), 0.92, lerp(0.28, 0.22, p)],
        fov: 44 * fovScale,
      };
    case "over-shoulder-behen":
      return {
        position: addBreath([-2.25, 2.1, 0.95]),
        target: [lerp(0.95, 1.25, p), 1.55, 0.0],
        fov: 38 * fovScale,
      };
    case "over-shoulder-bhai":
      return {
        position: addBreath([2.25, 2.1, 0.95]),
        target: [lerp(-1.1, -1.35, p), 1.55, 0.0],
        fov: 38 * fovScale,
      };
    case "over-shoulder-aap":
      return {
        position: addBreath([2.15, 2.35, 1.55]),
        target: [lerp(-0.2, 0.0, p), 1.25, -0.15],
        fov: 40 * fovScale,
      };
    case "broll-phone-macro":
      // Dramatic tight B-roll framing rounded smartphone + full vertical animated notification stack
      return {
        position: addBreath([lerp(-0.18, -0.45, p), lerp(1.92, 1.82, p), lerp(2.55, 2.28, p)]),
        target: [-0.42, 1.46, 0.22],
        fov: 40 * fovScale,
      };
    case "broll-coffee-cold":
      // Tight B-roll insert on Bhai's untouched cold coffee cup (zero steam)
      return {
        position: addBreath([lerp(0.35, 0.72, p), lerp(1.48, 1.38, p), lerp(1.48, 1.28, p)]),
        target: [0.52, 1.04, 0.16],
        fov: 36 * fovScale,
      };
    case "broll-laptop-site":
      // Gliding B-roll insert cleanly framing the full bakery website UI screen
      return {
        position: addBreath([lerp(0.28, 0.08, p), lerp(1.42, 1.28, p), lerp(1.95, 1.68, p)]),
        target: [0.05, 1.15, -0.25],
        fov: 34 * fovScale,
      };
    case "closeup-behen":
      return {
        position: addBreath([lerp(-0.55, -0.75, p), 1.92, lerp(1.95, 1.72, p)]),
        target: [-1.35, 1.82, 0.0],
        fov: 34 * fovScale,
      };
    case "closeup-bhai":
      return {
        position: addBreath([lerp(0.55, 0.72, p), 1.92, lerp(2.0, 1.78, p)]),
        target: [1.35, 1.82, 0.0],
        fov: 34 * fovScale,
      };
    case "medium-trio":
      // Balanced 3-shot framing Behen, Bhai, and Aap smiling around the laptop
      return {
        position: addBreath([lerp(-0.2, 0.25, p), lerp(2.15, 2.02, p), lerp(4.75, 4.35, p)]),
        target: [0, 1.55, -0.2],
        fov: 40 * fovScale,
      };
    case "hero-to-camera":
      // Aap directly to camera in foreground, laptop ORDER NOW clearly visible above captions
      return {
        position: addBreath([0.08, 1.98, lerp(3.15, 2.82, p)]),
        target: [0.0, 1.62, -0.45],
        fov: 38 * fovScale,
      };
  }
}

export function lerpCameraPose(a: CameraPose, b: CameraPose, t: number): CameraPose {
  const k = easeInOutCubic(Math.min(1, Math.max(0, t)));
  return {
    position: [
      lerp(a.position[0], b.position[0], k),
      lerp(a.position[1], b.position[1], k),
      lerp(a.position[2], b.position[2], k),
    ],
    target: [
      lerp(a.target[0], b.target[0], k),
      lerp(a.target[1], b.target[1], k),
      lerp(a.target[2], b.target[2], k),
    ],
    fov: lerp(a.fov, b.fov, k),
  };
}
