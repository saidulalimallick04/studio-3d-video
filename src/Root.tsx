import React from "react";
import { Composition } from "remotion";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "@fontsource/noto-sans-devanagari/800.css";
import "@fontsource/noto-sans-bengali/700.css";
import "@fontsource/noto-sans-bengali/800.css";
import "@fontsource/luckiest-guy/400.css";

import { VideoComposition } from "./VideoComposition";
import { CinemaComposition } from "./CinemaComposition";
import { PathvexComposition } from "./PathvexComposition";
import { SamiIntroComposition } from "./SamiIntroComposition";
import type { VideoCompositionProps } from "./schema/videoManifest";
import { VideoManifestSchema } from "./schema/videoManifest";
import type { CinemaCompositionProps } from "./schema/cinemaManifest";
import { CinemaManifestSchema } from "./schema/cinemaManifest";
import type { PathvexCompositionProps } from "./schema/pathvexManifest";
import { PathvexManifestSchema } from "./schema/pathvexManifest";
import defaultManifestRaw from "../projects/demo-comic-3d.json";
import defaultCinemaRaw from "../projects/bakery-promo-reel.json";
import defaultPathvexRaw from "../projects/pathvex-promo-reel.json";

const defaultManifest = VideoManifestSchema.parse(defaultManifestRaw);
const defaultCinema = CinemaManifestSchema.parse(defaultCinemaRaw);
const defaultPathvex = PathvexManifestSchema.parse(defaultPathvexRaw);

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

const defaultCinemaProps: CinemaCompositionProps = {
  manifest: defaultCinema,
  timeline: {
    projectId: defaultCinema.projectId,
    fps: defaultCinema.fps,
    totalFrames: 90,
    totalDurationMs: 3000,
    beats: defaultCinema.beats.map((b, idx) => ({
      id: b.id,
      startFrame: idx * 30,
      durationFrames: 30,
      startMs: idx * 1000,
      durationMs: 1000,
      leadInMs: 50,
      audioDurationMs: 0,
      words: [],
      lipSync: [],
    })),
  },
};

const defaultPathvexProps: PathvexCompositionProps = {
  manifest: defaultPathvex,
  timeline: {
    projectId: defaultPathvex.projectId,
    fps: defaultPathvex.fps,
    totalFrames: 90,
    totalDurationMs: 3000,
    beats: defaultPathvex.beats.map((b, idx) => ({
      id: b.id,
      startFrame: idx * 30,
      durationFrames: 30,
      startMs: idx * 1000,
      durationMs: 1000,
      leadInMs: 50,
      audioDurationMs: 0,
      words: [],
      lipSync: [],
    })),
  },
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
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
      <Composition
        id="CinemaReel"
        component={CinemaComposition}
        durationInFrames={defaultCinemaProps.timeline.totalFrames}
        fps={defaultCinema.fps}
        width={1080}
        height={1920}
        defaultProps={defaultCinemaProps}
        calculateMetadata={({ props }) => {
          const p = props as CinemaCompositionProps;
          const isVertical = p.manifest.aspect === "9:16";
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
      <Composition
        id="PathvexReel"
        component={PathvexComposition}
        durationInFrames={defaultPathvexProps.timeline.totalFrames}
        fps={defaultPathvex.fps}
        width={1080}
        height={1920}
        defaultProps={defaultPathvexProps}
        calculateMetadata={({ props }) => {
          const p = props as PathvexCompositionProps;
          const isVertical = p.manifest.aspect === "9:16";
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
      <Composition
        id="SamiIntro"
        component={SamiIntroComposition}
        durationInFrames={270}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
