import React from "react";
import { Composition, Folder } from "remotion";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "@fontsource/noto-sans-devanagari/800.css";
import "@fontsource/noto-sans-bengali/700.css";
import "@fontsource/noto-sans-bengali/800.css";
import "@fontsource/luckiest-guy/400.css";

// Style 1: 3D Cel-Shaded Comic/Anime (Three.js + React Three Fiber + @remotion/three)
import { VideoComposition } from "./styles/3d-cel-comic/compositions/VideoComposition";
import { CinemaComposition } from "./styles/3d-cel-comic/compositions/CinemaComposition";
import { PathvexComposition } from "./styles/3d-cel-comic/compositions/PathvexComposition";
import { HerPovComposition } from "./styles/3d-cel-comic/compositions/HerPovComposition";
import type { VideoCompositionProps } from "./styles/3d-cel-comic/schema/videoManifest";
import { VideoManifestSchema } from "./styles/3d-cel-comic/schema/videoManifest";
import type { CinemaCompositionProps } from "./styles/3d-cel-comic/schema/cinemaManifest";
import { CinemaManifestSchema } from "./styles/3d-cel-comic/schema/cinemaManifest";
import type { PathvexCompositionProps } from "./styles/3d-cel-comic/schema/pathvexManifest";
import { PathvexManifestSchema } from "./styles/3d-cel-comic/schema/pathvexManifest";
import type { HerPovCompositionProps } from "./styles/3d-cel-comic/schema/herPovManifest";
import { HerPovManifestSchema } from "./styles/3d-cel-comic/schema/herPovManifest";
import defaultManifestRaw from "../projects/3d-cel-comic/demo-comic-3d.json";
import defaultCinemaRaw from "../projects/3d-cel-comic/bakery-promo-reel.json";
import defaultPathvexRaw from "../projects/3d-cel-comic/pathvex-promo-reel.json";
import defaultHerPovRaw from "../projects/3d-cel-comic/her-pov-mon-blue-tick.json";

// Style 2: 2D Cozy Chibi Anime (Anime.js v4 + Matter.js + 2-Bone IK + Verlet Physics)
import { SamiIntroComposition } from "./styles/2d-chibi-anime/compositions/SamiIntroComposition";
import { CTRLZ_EP01_FRAMES, CtrlZEp01Composition } from "./styles/2d-chibi-anime/compositions/CtrlZEp01Composition";
import { CTRLZ_EP02_FRAMES, CtrlZEp02Composition } from "./styles/2d-chibi-anime/compositions/CtrlZEp02Composition";
import { CTRLZ_EP03_FRAMES, CtrlZEp03Composition } from "./styles/2d-chibi-anime/compositions/CtrlZEp03Composition";

const defaultManifest = VideoManifestSchema.parse(defaultManifestRaw);
const defaultCinema = CinemaManifestSchema.parse(defaultCinemaRaw);
const defaultPathvex = PathvexManifestSchema.parse(defaultPathvexRaw);
const defaultHerPov = HerPovManifestSchema.parse(defaultHerPovRaw);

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

const defaultHerPovProps: HerPovCompositionProps = {
  manifest: defaultHerPov,
  timeline: {
    projectId: defaultHerPov.projectId,
    fps: defaultHerPov.fps,
    totalFrames: 90,
    totalDurationMs: 3000,
    beats: defaultHerPov.beats.map((b, idx) => ({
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
      <Folder name="3D-Cel-Comic">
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
          id="HerPovReel"
          component={HerPovComposition}
          durationInFrames={defaultHerPovProps.timeline.totalFrames}
          fps={defaultHerPov.fps}
          width={1080}
          height={1920}
          defaultProps={defaultHerPovProps}
          calculateMetadata={({ props }) => {
            const p = props as HerPovCompositionProps;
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
      </Folder>

      <Folder name="2D-Chibi-Anime">
        <Composition
          id="SamiIntro"
          component={SamiIntroComposition}
          durationInFrames={270}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="CtrlZEp01"
          component={CtrlZEp01Composition}
          durationInFrames={CTRLZ_EP01_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="CtrlZEp02"
          component={CtrlZEp02Composition}
          durationInFrames={CTRLZ_EP02_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="CtrlZEp03"
          component={CtrlZEp03Composition}
          durationInFrames={CTRLZ_EP03_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
    </>
  );
};
