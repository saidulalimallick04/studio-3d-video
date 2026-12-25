import { z } from "zod";

export const CinemaCameraShotSchema = z.enum([
  "establishing-wide",
  "top-rpg",
  "top-eagle",
  "first-person-pov",
  "over-shoulder-behen",
  "over-shoulder-bhai",
  "over-shoulder-aap",
  "broll-phone-macro",
  "broll-coffee-cold",
  "broll-laptop-site",
  "closeup-behen",
  "closeup-bhai",
  "medium-trio",
  "hero-to-camera",
]);
export type CinemaCameraShot = z.infer<typeof CinemaCameraShotSchema>;

export const ActorIdSchema = z.enum(["behen", "bhai", "aap", "customer-phone"]);
export type ActorId = z.infer<typeof ActorIdSchema>;

export const ActorMoodSchema = z.enum([
  "neutral",
  "worried",
  "casual",
  "tired",
  "surprised",
  "happy",
  "confident",
]);
export type ActorMood = z.infer<typeof ActorMoodSchema>;

export const ActorPoseSchema = z.enum([
  "seated-phone",
  "seated-sip",
  "seated-idle",
  "head-grab",
  "walk-in",
  "present-laptop",
  "face-camera",
]);
export type ActorPose = z.infer<typeof ActorPoseSchema>;

export const ShotSfxSchema = z.enum([
  "none",
  "phone-buzz",
  "phone-buzz-fast",
  "notif-pop",
  "site-ding",
  "whoosh-pan",
  "sigh",
  "final-beat",
]);
export type ShotSfx = z.infer<typeof ShotSfxSchema>;

export const CinemaBeatSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  camera: CinemaCameraShotSchema,
  /** Optional subtle lighting phase (0 = warm cozy amber, 1 = bright cheerful relief) */
  lightMood: z.number().min(0).max(1).default(0),
  /** Optional visual B-roll focus / prop state */
  phoneBuzz: z.number().min(0).max(1).default(0),
  notifCount: z.number().int().min(0).max(6).default(0),
  coffeeSteam: z.number().min(0).max(1).default(1),
  laptopOpen: z.number().min(0).max(1).default(0),
  aapProgress: z.number().min(0).max(1).default(0),
  /** If true, cut directly to this camera; if false, smoothly pan/dolly from previous */
  smoothCamera: z.boolean().default(false),
  /** Dialogue spoken in this beat (omit for pure silent B-roll / reaction / end card) */
  speaker: ActorIdSchema.optional(),
  ttsText: z.string().optional(),
  captionText: z.string().optional(),
  voice: z.string().optional(),
  rate: z.string().default("+6%"),
  pitch: z.string().default("+0Hz"),
  /** Exact duration override in seconds for silent B-roll or end-card beats */
  minDurationSec: z.number().min(0.4).max(8).default(1.2),
  leadInSec: z.number().min(0).max(1).default(0.05),
  tailOutSec: z.number().min(0).max(1).default(0.08),
  /** Optional kinetic visual-only overlay text (never spoken aloud!) */
  onScreenText: z.string().optional(),
  ctaButtonText: z.string().optional(),
  sfx: z.array(ShotSfxSchema).default([]),
  /** Character moods/poses active during this shot */
  actors: z
    .object({
      behen: z.object({ mood: ActorMoodSchema, pose: ActorPoseSchema }).optional(),
      bhai: z.object({ mood: ActorMoodSchema, pose: ActorPoseSchema }).optional(),
      aap: z.object({ mood: ActorMoodSchema, pose: ActorPoseSchema }).optional(),
    })
    .optional(),
});
export type CinemaBeat = z.infer<typeof CinemaBeatSchema>;

export const CinemaManifestSchema = z.object({
  projectId: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  fps: z.number().int().min(12).max(60).default(30),
  aspect: z.enum(["9:16", "16:9"]).default("9:16"),
  quality: z.enum(["draft", "hd"]).default("hd"),
  brandName: z.string().default("Your Studio"),
  brandHandle: z.string().default("@yourstudio"),
  /** Beat index where music transitions from warm cozy cafe lo-fi to bright upbeat drop */
  upbeatFromBeatId: z.string().optional(),
  /** Beat index where music dips low for chaotic phone buzz / speakerphone */
  chaosBeatIds: z.array(z.string()).default([]),
  beats: z.array(CinemaBeatSchema).min(1),
});
export type CinemaManifest = z.infer<typeof CinemaManifestSchema>;

export interface CinemaTimelineWord {
  text: string;
  relStartMs: number;
  relEndMs: number;
  absStartMs: number;
  absEndMs: number;
}

export interface CinemaTimelineBeat {
  id: string;
  startFrame: number;
  durationFrames: number;
  startMs: number;
  durationMs: number;
  audioFile?: string;
  speaker?: ActorId;
  leadInMs: number;
  audioDurationMs: number;
  words: CinemaTimelineWord[];
  lipSync: number[];
}

export interface CinemaTimeline {
  projectId: string;
  fps: number;
  totalFrames: number;
  totalDurationMs: number;
  beats: CinemaTimelineBeat[];
}

export type CinemaCompositionProps = {
  manifest: CinemaManifest;
  timeline: CinemaTimeline;
};
