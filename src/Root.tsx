import React from "react";
import { Composition } from "remotion";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "@fontsource/noto-sans-devanagari/800.css";
import "@fontsource/noto-sans-bengali/700.css";
import "@fontsource/noto-sans-bengali/800.css";

import { VideoComposition } from "./VideoComposition";
import type { VideoCompositionProps } from "./schema/videoManifest";
import { VideoManifestSchema } from "./schema/videoManifest";
import defaultManifestRaw from "../projects/demo-comic-3d.json";

const defaultManifest = VideoManifestSchema.parse(defaultManifestRaw);

const defaultProps: VideoCompositionProps = {
  manifest: defaultManifest,
  timeline: {
    projectId: defaultManifest.projectId,
    lang: "en",
    voice: "en-IN-PrabhatNeural",
    fps: defaultManifest.fps,
    totalFrames: 180,
    totalDurationMs: 6000,
    scenes: defaultManifest.scenes.map((s, idx) => ({
      id: s.id,
      audioFile: `generated/${defaultManifest.projectId}/en/${s.id}.mp3`,
      voice: "en-IN-PrabhatNeural",
      startFrame: idx * 45,
      durationFrames: 45,
      startMs: idx * 1500,
      durationMs: 1500,
      leadInMs: 250,
      audioDurationMs: 1000,
      tailOutMs: 250,
      narrationText: s.narration.en,
      words: [],
      lipSync: [],
    })),
  },
  lang: "en",
  aspect: defaultManifest.aspect,
  showCaptions: true,
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Comic3DVideo"
      component={VideoComposition}
      durationInFrames={defaultProps.timeline.totalFrames}
      fps={defaultManifest.fps}
      width={1920}
      height={1080}
      defaultProps={defaultProps}
      calculateMetadata={({ props }) => {
        const p = props as VideoCompositionProps;
        const isVertical = p.aspect === "9:16";
        const isDraft = p.manifest.quality === "draft";
        const width = isVertical ? (isDraft ? 720 : 1080) : isDraft ? 1280 : 1920;
        const height = isVertical ? (isDraft ? 1280 : 1920) : isDraft ? 720 : 1080;
        return {
          durationInFrames: Math.max(30, p.timeline.totalFrames),
          fps: p.manifest.fps,
          width,
          height,
        };
      }}
    />
  );
};
