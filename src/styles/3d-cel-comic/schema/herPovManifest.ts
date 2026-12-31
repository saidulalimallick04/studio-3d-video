import { z } from "zod";
import { ActorMoodSchema, ActorPoseSchema } from "./cinemaManifest";

export const HerPovCameraShotSchema = z.enum([
  "top-rpg",
  "broll-phone-macro",
  "over-shoulder-meera",
  "first-person-pov",
  "broll-mug-steam",
  "closeup-meera-front",
  "medium-balcony-side",
  "top-eagle",
  // Day 2 — Borrowed Mirror (vanity room) shots
  "vanity-top-rpg",
  "vanity-ots-mirror",
  "vanity-phone-macro",
  "vanity-mirror-haze",
  "vanity-mirror-pov",
  "vanity-wipe-action",
  "vanity-side-smile",
  "vanity-top-eagle",
]);
export type HerPovCameraShot = z.infer<typeof HerPovCameraShotSchema>;

export const HerPovSfxSchema = z.enum([
  "none",
  "phone-buzz",
  "phone-buzz-fast",
  "notif-pop",
  "phone-flip-tap",
  "morning-chime",
  "warm-outro",
  // Day 2 — Borrowed Mirror SFX
  "reel-scroll",
  "haze-whisper",
  "phone-lock",
  "mirror-wipe",
]);
export type HerPovSfx = z.infer<typeof HerPovSfxSchema>;

export const SpeechEmotionSchema = z.enum([
  "neutral",
  "warm",
  "intimate",
  "vulnerable",
  "tired",
  "smiling",
  "relieved",
  "confident",
  "hurried",
  "whisper",
  "excited",
]);
export type SpeechEmotion = z.infer<typeof SpeechEmotionSchema>;

export const BreathCueSchema = z.enum(["sigh", "inhale", "exhale"]);
export type BreathCue = z.infer<typeof BreathCueSchema>;

export const HerPovSpeechSegmentSchema = z.object({
  ttsText: z.string().min(1),
  captionText: z.string().optional(),
  emotion: SpeechEmotionSchema.default("warm"),
  breath: BreathCueSchema.optional(),
  rate: z.string().optional(),
  pitch: z.string().optional(),
  gainDb: z.number().min(-6).max(6).optional(),
  pauseAfterSec: z.number().min(0).max(1.5).default(0),
});
export type HerPovSpeechSegment = z.infer<typeof HerPovSpeechSegmentSchema>;

export const HerPovBeatSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  camera: HerPovCameraShotSchema,
  smoothCamera: z.boolean().default(false),
  /** 0 = tense cool/muted lighting, 1 = radiant golden peaceful light */
  lightMood: z.number().min(0).max(1).default(0.2),
  phoneBuzz: z.number().min(0).max(1).default(0),
  notifCount: z.number().int().min(0).max(4).default(0),
  /** 0 = face-up showing blue-tick chat, 1 = flipped face-down cleanly on table */
  phoneFlip: z.number().min(0).max(1).default(0),
  coffeeSteam: z.number().min(0).max(1).default(1),
  /** Day 2 vanity mirror controls */
  mirrorHaze: z.number().min(0).max(1).default(0),
  stickerCount: z.number().int().min(0).max(4).default(0),
  reelScroll: z.number().min(0).max(1).default(0),
  phoneLocked: z.boolean().default(false),
  wipeProgress: z.number().min(0).max(1).default(0),
  speaker: z.enum(["meera"]).optional(),
  ttsText: z.string().optional(),
  captionText: z.string().optional(),
  emotion: SpeechEmotionSchema.optional(),
  breath: BreathCueSchema.optional(),
  /** Multi-clause emotional performance segments (one natural thought/breath each) */
  segments: z.array(HerPovSpeechSegmentSchema).optional(),
  voice: z.string().default("hi-IN-SwaraNeural"),
  rate: z.string().default("+2%"),
  pitch: z.string().default("+0Hz"),
  minDurationSec: z.number().min(0.6).max(8).default(2.0),
  leadInSec: z.number().min(0).max(1.2).default(0.12),
  tailOutSec: z.number().min(0).max(1.5).default(0.22),
  onScreenTitle: z.string().optional(),
  onScreenSub: z.string().optional(),
  sfx: z.array(HerPovSfxSchema).default([]),
  meera: z
    .object({
      mood: ActorMoodSchema,
      pose: ActorPoseSchema,
    })
    .optional(),
});
export type HerPovBeat = z.infer<typeof HerPovBeatSchema>;

export const HerPovManifestSchema = z.object({
  projectId: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  dayLabel: z.string().default("MONDAY"),
  sceneMode: z.enum(["balcony-morning", "vanity-mirror"]).default("balcony-morning"),
  fps: z.number().int().min(12).max(60).default(30),
  aspect: z.enum(["9:16", "16:9"]).default("9:16"),
  quality: z.enum(["draft", "hd"]).default("hd"),
  chaosBeatIds: z.array(z.string()).default([]),
  peaceFromBeatId: z.string().optional(),
  beats: z.array(HerPovBeatSchema).min(1),
});
export type HerPovManifest = z.infer<typeof HerPovManifestSchema>;

export interface HerPovTimelineBeat {
  id: string;
  startFrame: number;
  durationFrames: number;
  startMs: number;
  durationMs: number;
  audioFile?: string;
  speaker?: string;
  leadInMs: number;
  audioDurationMs: number;
  words: Array<{
    text: string;
    relStartMs: number;
    relEndMs: number;
    absStartMs: number;
    absEndMs: number;
  }>;
  lipSync: number[];
}

export interface HerPovTimeline {
  projectId: string;
  fps: number;
  totalFrames: number;
  totalDurationMs: number;
  beats: HerPovTimelineBeat[];
}

export type HerPovCompositionProps = {
  manifest: HerPovManifest;
  timeline: HerPovTimeline;
};
