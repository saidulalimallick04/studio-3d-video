import type { HerPovCameraShot } from "../schema/herPovManifest";

export interface HerPovCameraPose {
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
 * Cinematic multi-angle camera choreography for Day 1 ("The Blue Tick"):
 * - Meera is seated at [0, 0, -1.02] facing +Z (sunrise balcony ahead).
 * - ALL working/scrolling/phone-reading shots stay behind Meera's shoulders or POV (-Z looking +Z)
 *   so the phone, blue-tick screen, and climbing notifications always face HER naturally!
 * - Emotional front close-ups use clean 180-degree reverse angles against the sunlit balcony wall.
 */
export function getHerPovCameraPose(
  shot: HerPovCameraShot,
  t: number,
  isVertical: boolean
): HerPovCameraPose {
  const ease = t * t * (3 - 2 * t);
  const zv = isVertical ? 1.0 : 0.8;

  switch (shot) {
    case "top-rpg":
      // Elevated back-left 3/4 isometric balcony shot: Meera enjoying morning chai facing the sunrise skyline
      return {
        position: lerp3([2.15 * zv, 3.35, -2.65 * zv], [1.65 * zv, 2.85, -2.35 * zv], ease),
        target: [0.0, 1.25, 0.2],
        fov: isVertical ? 48 : 40,
      };
    case "broll-phone-macro":
      // Behind-shoulder macro framing buzzing phone + full first Riya alert card with clean margins
      return {
        position: lerp3([-0.92, 1.98, -1.24], [-0.82, 1.84, -1.04], ease),
        target: [-0.38, 1.12, -0.06],
        fov: isVertical ? 52 : 40,
      };
    case "over-shoulder-meera":
      // Classic OTS pulled back & slightly right so Meera frames left-bottom AND all 4 notification cards read cleanly!
      return {
        position: lerp3([-1.42, 2.48, -2.55], [-1.25, 2.38, -2.35], ease),
        target: [-0.26, 1.38, -0.02],
        fov: isVertical ? 54 : 42,
      };
    case "first-person-pov":
      // True Meera eye-level POV safely ahead of her forehead, looking cleanly down at the blue-tick chat!
      return {
        position: lerp3([-0.26, 2.02, -0.52], [-0.36, 1.76, -0.38], ease),
        target: [-0.40, 0.93, -0.07],
        fov: isVertical ? 50 : 42,
      };
    case "broll-mug-steam":
      // Quiet sunlit B-roll insert on the steaming terracotta chai mug against golden sunrise skyline
      return {
        position: lerp3([0.85, 1.54, -0.82], [0.76, 1.48, -0.68], ease),
        target: [0.38, 1.14, -0.12],
        fov: isVertical ? 42 : 34,
      };
    case "closeup-meera-front":
      // Warm shoulders-up portrait showing sliding glass door, curtain & full hair clip with clean caption space
      return {
        position: lerp3([0.28, 2.02, 2.08], [0.16, 1.98, 1.84], ease),
        target: [0.0, 1.66, -0.98],
        fov: isVertical ? 40 : 34,
      };
    case "medium-balcony-side":
      // Balanced sunlit 3/4 side-profile framing Meera, steaming chai, flipped phone & balcony backdrop!
      return {
        position: lerp3([-2.38, 2.08, 1.08], [-2.18, 2.02, 0.88], ease),
        target: [0.08, 1.32, -0.52],
        fov: isVertical ? 46 : 38,
      };
    case "top-eagle":
      // Unobstructed serene bird's-eye pullback revealing the whole calm balcony (flipped phone + steaming mug + journal)
      return {
        position: lerp3([0.08, 3.85, -0.95], [0.0, 5.05, -1.42], ease),
        target: [0.0, 0.92, -0.04],
        fov: isVertical ? 52 : 44,
      };
    // --- DAY 2: BORROWED MIRROR (Bedroom Vanity & Mirror Alcove) ---
    case "vanity-top-rpg":
      // Warm back-right isometric diorama framing Meera, vanity table, candle+phone, trinkets & mirror reflection!
      return {
        position: lerp3([1.85 * zv, 2.75, -2.18 * zv], [1.45 * zv, 2.42, -1.92 * zv], ease),
        target: [0.0, 1.48, 0.25],
        fov: isVertical ? 50 : 40,
      };
    case "vanity-ots-mirror":
      // Pull right & back so real Meera anchors right third while her full reflection + room shine clearly!
      return {
        position: lerp3([1.58, 2.22, -2.08], [1.40, 2.16, -1.92], ease),
        target: [-0.10, 1.66, 0.52],
        fov: isVertical ? 54 : 42,
      };
    case "vanity-phone-macro":
      // Macro behind Meera's right shoulder framing entire upright phone bezel + flickering candle jar behind
      return {
        position: lerp3([-0.80, 1.48, -0.96], [-0.74, 1.42, -0.82], ease),
        target: [-0.52, 1.15, -0.04],
        fov: isVertical ? 46 : 36,
      };
    case "vanity-mirror-haze":
      // Wide back-right angle keeping real Meera clear of center so ALL 4 stickers & foggy glass shine!
      return {
        position: lerp3([1.68, 2.20, -2.28], [1.50, 2.12, -2.10], ease),
        target: [-0.10, 1.72, 0.60],
        fov: isVertical ? 56 : 42,
      };
    case "vanity-mirror-pov":
      // Inside mirror alcove pulled back enough to fit all 4 comparison stickers & full shoulders-up Meera!
      return {
        position: lerp3([0.0, 1.88, 1.98], [0.0, 1.86, 1.82], ease),
        target: [0.0, 1.72, -0.78],
        fov: isVertical ? 56 : 42,
      };
    case "vanity-wipe-action":
      // Dynamic OTS framing the radiant diagonal fog wipe clearing the 4 comparison stickers off the mirror!
      return {
        position: lerp3([1.64, 2.18, -2.20], [1.42, 2.10, -2.00], ease),
        target: [-0.08, 1.72, 0.60],
        fov: isVertical ? 56 : 42,
      };
    case "vanity-side-smile":
      // Balanced sunlit 3/4 side-profile cleanly in front of the mirror wall (zero edge clipping!)
      return {
        position: lerp3([-1.58, 2.02, 0.14], [-1.44, 1.98, 0.02], ease),
        target: [0.02, 1.56, -0.68],
        fov: isVertical ? 52 : 40,
      };
    case "vanity-top-eagle":
      // Serene overhead pullback revealing Mirrored Meera's smile, locked phone, candle & tidy vanity!
      return {
        position: lerp3([0.04, 3.65, -0.82], [0.0, 4.55, -1.18], ease),
        target: [0.0, 0.96, 0.24],
        fov: isVertical ? 54 : 44,
      };
  }
}

export function blendHerPovCamera(
  a: HerPovCameraPose,
  b: HerPovCameraPose,
  t: number
): HerPovCameraPose {
  const e = t * t * (3 - 2 * t);
  return {
    position: lerp3(a.position, b.position, e),
    target: lerp3(a.target, b.target, e),
    fov: lerp(a.fov, b.fov, e),
  };
}
