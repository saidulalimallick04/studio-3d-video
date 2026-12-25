import { z } from "zod";

export const LanguageSchema = z.enum(["en", "hi", "bn"]);
export type Language = z.infer<typeof LanguageSchema>;

export const AspectSchema = z.enum(["16:9", "9:16"]);
export type AspectRatio = z.infer<typeof AspectSchema>;

export const LocalizedTextSchema = z.object({
  en: z.string().min(1),
  hi: z.string().min(1),
  bn: z.string().min(1),
});

export const VoiceOverrideSchema = z.object({
  voice: z.string().min(1).optional(),
  rate: z.string().optional(),
  pitch: z.string().optional(),
});

export const SceneEmotionSchema = z.enum([
  "neutral",
  "curious",
  "happy",
  "serious",
  "surprised",
]);
export type SceneEmotion = z.infer<typeof SceneEmotionSchema>;

export const ScenePoseSchema = z.enum([
  "idle",
  "pointing",
  "presenting",
  "thinking",
  "wave",
]);
export type ScenePose = z.infer<typeof ScenePoseSchema>;

export const CameraPresetSchema = z.enum([
  "close-up",
  "three-quarter",
  "orbit-reveal",
  "dramatic-low",
  "pull-back",
]);
export type CameraPreset = z.infer<typeof CameraPresetSchema>;

export const PropTypeSchema = z.enum([
  "none",
  "3d-cube",
  "3d-globe",
  "3d-code-nodes",
  "3d-spark",
  "3d-chai-cup",
  "3d-loader",
  "3d-laptop",
  "3d-fast-site",
]);
export type PropType = z.infer<typeof PropTypeSchema>;

export const SfxCueSchema = z.enum([
  "none",
  "chime",
  "whoosh",
  "pop",
  "loader-ticks",
  "cup-clink",
  "record-scratch",
  "laptop-thud",
  "fast-whoosh",
]);
export type SfxCue = z.infer<typeof SfxCueSchema>;

export const SpeakerStyleSchema = z.object({
  name: z.string().min(1),
  shirtColor: z.string().optional(),
  shirtHighlight: z.string().optional(),
  hairColor: z.string().optional(),
  skinBase: z.string().optional(),
  skinShadow: z.string().optional(),
  earring: z.boolean().optional(),
});
export type SpeakerStyle = z.infer<typeof SpeakerStyleSchema>;

export const SceneTypeSchema = z.enum([
  "character-intro",
  "character-explainer",
  "split-prop-showcase",
  "character-outro",
]);
export type SceneType = z.infer<typeof SceneTypeSchema>;

export const SceneConfigSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  type: SceneTypeSchema.default("character-explainer"),
  emotion: SceneEmotionSchema.default("neutral"),
  pose: ScenePoseSchema.default("idle"),
  cameraPreset: CameraPresetSchema.default("three-quarter"),
  accentBg: z.string().optional(),
  propType: PropTypeSchema.default("none"),
  sfxCue: SfxCueSchema.optional(),
  speaker: SpeakerStyleSchema.optional(),
  cardImage: z.string().optional(),
  cardLabel: LocalizedTextSchema.optional(),
  headline: LocalizedTextSchema.optional(),
  narration: LocalizedTextSchema,
  captionText: LocalizedTextSchema.optional(),
  durationPadSec: z
    .object({
      leadIn: z.number().min(0).max(3).default(0.35),
      tailOut: z.number().min(0).max(3).default(0.55),
    })
    .optional(),
  voiceOverride: z
    .object({
      en: z.string().optional(),
      hi: z.string().optional(),
      bn: z.string().optional(),
    })
    .optional(),
  voicePitchOverride: z
    .object({
      en: z.string().optional(),
      hi: z.string().optional(),
      bn: z.string().optional(),
    })
    .optional(),
});
export type SceneConfig = z.infer<typeof SceneConfigSchema>;

export const StyleConfigSchema = z.object({
  bgColor: z.string().default("#9B9184"),
  bgAccent: z.string().default("#B0A597"),
  inkColor: z.string().default("#0B0908"),
  stickerColor: z.string().default("#F3ECE1"),
  skinBase: z.string().default("#E89A5D"),
  skinShadow: z.string().default("#C9703E"),
  hairColor: z.string().default("#171210"),
  hairHighlight: z.string().default("#332520"),
  shirtColor: z.string().default("#141312"),
  shirtHighlight: z.string().default("#282522"),
  accentColor: z.string().default("#E89A5D"),
  halftoneOpacity: z.number().min(0).max(1).default(0.16),
});
export type StyleConfig = z.infer<typeof StyleConfigSchema>;

export const AudioConfigSchema = z.object({
  bgmEnabled: z.boolean().default(true),
  bgmVolume: z.number().min(0).max(1).default(0.22),
  duckVolume: z.number().min(0).max(1).default(0.08),
  sfxEnabled: z.boolean().default(true),
  sfxVolume: z.number().min(0).max(1).default(0.35),
});

export const VideoManifestSchema = z.object({
  projectId: z.string().regex(/^[a-z0-9-]+$/),
  title: LocalizedTextSchema,
  fps: z.number().int().min(12).max(60).default(30),
  aspect: AspectSchema.default("16:9"),
  quality: z.enum(["draft", "hd"]).default("hd"),
  style: StyleConfigSchema.default({}),
  voices: z
    .object({
      en: VoiceOverrideSchema.optional(),
      hi: VoiceOverrideSchema.optional(),
      bn: VoiceOverrideSchema.optional(),
    })
    .optional(),
  audio: AudioConfigSchema.default({}),
  scenes: z.array(SceneConfigSchema).min(1),
});
export type VideoManifest = z.infer<typeof VideoManifestSchema>;

export interface TimelineWord {
  text: string;
  relStartMs: number;
  relEndMs: number;
  absStartMs: number;
  absEndMs: number;
}

export interface TimelineScene {
  id: string;
  audioFile: string;
  voice: string;
  startFrame: number;
  durationFrames: number;
  startMs: number;
  durationMs: number;
  leadInMs: number;
  audioDurationMs: number;
  tailOutMs: number;
  narrationText: string;
  words: TimelineWord[];
  lipSync: number[];
}

export interface VideoTimeline {
  projectId: string;
  lang: Language;
  voice: string;
  fps: number;
  totalFrames: number;
  totalDurationMs: number;
  scenes: TimelineScene[];
}

export type VideoCompositionProps = {
  manifest: VideoManifest;
  timeline: VideoTimeline;
  lang: Language;
  aspect: AspectRatio;
  showCaptions?: boolean;
};
