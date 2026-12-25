import { z } from "zod";
import type { ActorMoodSchema, ActorPoseSchema } from "./cinemaManifest";

export const PathvexCameraShotSchema = z.enum([
  "top-rpg",
  "over-shoulder-arjun",
  "broll-phone-macro",
  "first-person-pov",
  "top-eagle",
  "closeup-arjun",
  "medium-arjun-phone",
  "over-shoulder-kabir",
  "closeup-kabir",
  "broll-blender-macro",
  "dramatic-low-kabir",
  "first-person-blender-surge",
  "broll-portal-laptop",
  "establishing-clean-desk",
  "hero-to-camera",
]);
export type PathvexCameraShot = z.infer<typeof PathvexCameraShotSchema>;

export const PathvexEnvModeSchema = z.enum(["office-chaos", "kabir-studio", "office-clean"]);
export type PathvexEnvMode = z.infer<typeof PathvexEnvModeSchema>;

export const PathvexActorIdSchema = z.enum(["arjun", "kabir", "office-caller"]);
export type PathvexActorId = z.infer<typeof PathvexActorIdSchema>;

export const PathvexSfxSchema = z.enum([
  "none",
  "pen-scribble",
  "phone-buzz",
  "phone-buzz-fast",
  "notif-pop",
  "phone-dial-click",
  "phone-drop-glass",
  "button-click",
  "blender-whirr",
  "liquid-splash",
  "site-ding",
  "final-beat",
]);
export type PathvexSfx = z.infer<typeof PathvexSfxSchema>;

const MoodSchema = z.enum([
  "neutral",
  "worried",
  "casual",
  "tired",
  "surprised",
  "happy",
  "confident",
]);
const PoseSchema = z.enum([
  "seated-phone",
  "seated-sip",
  "seated-idle",
  "head-grab",
  "walk-in",
  "present-laptop",
  "face-camera",
]);

export const PathvexBeatSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  envMode: PathvexEnvModeSchema,
  camera: PathvexCameraShotSchema,
  lightMood: z.number().min(0).max(1).default(0),
  phoneBuzz: z.number().min(0).max(1).default(0),
  notifCount: z.number().int().min(0).max(5).default(0),
  coffeeSteam: z.number().min(0).max(1).default(0),
  /** Blender state: phone dropping in (0..1) and blade/liquid spin (0..1) */
  phoneDrop: z.number().min(0).max(1).default(0),
  blenderSpin: z.number().min(0).max(1).default(0),
  buttonPressed: z.number().min(0).max(1).default(0),
  /** Full-screen cel-shaded liquid wipe mode: none | cover (0->1) | reveal (0->1) */
  liquidWipe: z.enum(["none", "cover", "reveal"]).default("none"),
  smoothCamera: z.boolean().default(false),
  speaker: PathvexActorIdSchema.optional(),
  ttsText: z.string().optional(),
  captionText: z.string().optional(),
  voice: z.string().optional(),
  rate: z.string().default("+6%"),
  pitch: z.string().default("+0Hz"),
  minDurationSec: z.number().min(0.4).max(8).default(1.2),
  leadInSec: z.number().min(0).max(1).default(0.05),
  tailOutSec: z.number().min(0).max(1).default(0.08),
  onScreenText: z.string().optional(),
  ctaButtonText: z.string().optional(),
  sfx: z.array(PathvexSfxSchema).default([]),
  sfxDelaysSec: z.array(z.number().min(0)).default([]),
  arjun: z.object({ mood: MoodSchema, pose: PoseSchema }).optional(),
  kabir: z.object({ mood: MoodSchema, pose: PoseSchema }).optional(),
});
export type PathvexBeat = z.infer<typeof PathvexBeatSchema>;

export const PathvexManifestSchema = z.object({
  projectId: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  fps: z.number().int().min(12).max(60).default(30),
  aspect: z.enum(["9:16", "16:9"]).default("9:16"),
  quality: z.enum(["draft", "hd"]).default("hd"),
  brandName: z.string().default("Pathvex"),
  brandDomain: z.string().default("pathvex.in"),
  upbeatFromBeatId: z.string().optional(),
  chaosBeatIds: z.array(z.string()).default([]),
  callBeatIds: z.array(z.string()).default([]),
  beats: z.array(PathvexBeatSchema).min(1),
});
export type PathvexManifest = z.infer<typeof PathvexManifestSchema>;

export interface PathvexTimelineWord {
  text: string;
  relStartMs: number;
  relEndMs: number;
  absStartMs: number;
  absEndMs: number;
}

export interface PathvexTimelineBeat {
  id: string;
  audioFile?: string;
  speaker?: PathvexActorId;
  voice?: string;
  startFrame: number;
  durationFrames: number;
  startMs: number;
  durationMs: number;
  leadInMs: number;
  audioDurationMs: number;
  words: PathvexTimelineWord[];
  lipSync: number[];
}

export interface PathvexTimeline {
  projectId: string;
  fps: number;
  totalFrames: number;
  totalDurationMs: number;
  beats: PathvexTimelineBeat[];
}

export type PathvexCompositionProps = {
  manifest: PathvexManifest;
  timeline: PathvexTimeline;
};

export type _UnusedCheck = z.infer<typeof ActorMoodSchema> | z.infer<typeof ActorPoseSchema>;
