/**
 * Frame-deterministic easing & anime-style timing helpers.
 * Mirrors anime.js curves mapped cleanly onto Remotion's useCurrentFrame()/fps.
 */

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const easeOutExpo = (t: number): number => {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
};

export const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const easeInOutQuart = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
};

export const easeOutBack = (t: number, overshoot = 1.70158): number => {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
};

export const easeOutElasticSoft = (t: number): number => {
  const x = clamp01(t);
  if (x === 0 || x === 1) return x;
  return 1 - Math.pow(2, -8 * x) * Math.cos(x * Math.PI * 2.5);
};

/**
 * Progress helper for a sub-window [startSec, startSec + durSec].
 */
export const windowProgress = (
  timeSec: number,
  startSec: number,
  durSec: number
): number => clamp01((timeSec - startSec) / Math.max(0.0001, durSec));

/**
 * Deterministic natural eye blink (0 = open, 1 = fully closed).
 */
export const getBlinkAmount = (globalTimeSec: number, periodSec = 3.4): number => {
  const phase = (globalTimeSec + 0.9) % periodSec;
  if (phase < 0.14) {
    // Crisp anime blink close->open
    const p = phase / 0.14;
    return p < 0.45 ? p / 0.45 : (1 - p) / 0.55;
  }
  return 0;
};

/**
 * Lookup normalized 0..1 lip-sync amplitude for a scene-relative frame.
 */
export const sampleLipSync = (
  lipSync: number[] | undefined,
  sceneFrame: number,
  fps: number,
  leadInMs: number
): number => {
  if (!lipSync || lipSync.length === 0) return 0;
  const leadInFrames = Math.round((leadInMs / 1000) * fps);
  const idx = sceneFrame - leadInFrames;
  if (idx < 0 || idx >= lipSync.length) return 0;
  return clamp01(lipSync[idx]);
};

/**
 * Map a 0..1 RMS amplitude into subtle discrete comic mouth openness 0..1.
 */
export const quantizeMouthOpen = (amp: number): number => {
  if (amp < 0.08) return 0;
  if (amp < 0.25) return 0.3;
  if (amp < 0.52) return 0.62;
  return 1.0;
};
