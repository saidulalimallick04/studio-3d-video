import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import type { VideoCompositionProps } from "../schema/videoManifest";
import { ComicSceneRenderer } from "../scenes/ComicSceneRenderer";
import { CaptionOverlay } from "../components/CaptionOverlay";
import { HudBadge } from "../components/HudBadge";
import { AudioMixer } from "../components/AudioMixer";

const SceneWrapper: React.FC<{
  durationFrames: number;
  isFirst: boolean;
  isLast: boolean;
  children: React.ReactNode;
}> = ({ durationFrames, isFirst, isLast, children }) => {
  const frame = useCurrentFrame();
  const fadeFrames = 6;
  const inOpacity = isFirst ? 1 : Math.min(1, frame / fadeFrames);
  const outOpacity = isLast ? 1 : Math.min(1, Math.max(0, (durationFrames - frame) / fadeFrames));
  return <AbsoluteFill style={{ opacity: Math.min(inOpacity, outOpacity) }}>{children}</AbsoluteFill>;
};

export const VideoComposition: React.FC<VideoCompositionProps> = ({
  manifest,
  timeline,
  lang,
  aspect,
  showCaptions = true,
}) => {
  const globalFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const overallProgress = globalFrame / Math.max(1, durationInFrames - 1);

  return (
    <AbsoluteFill style={{ backgroundColor: manifest.style.inkColor }}>
      {timeline.scenes.map((scene, idx) => {
        const config = manifest.scenes[idx] ?? manifest.scenes[0];
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationFrames}
            name={`${idx + 1}-${scene.id}`}
          >
            <SceneWrapper
              durationFrames={scene.durationFrames}
              isFirst={idx === 0}
              isLast={idx === timeline.scenes.length - 1}
            >
              <ComicSceneRenderer
                scene={scene}
                config={config}
                style={manifest.style}
                aspect={aspect}
                globalStartFrame={scene.startFrame}
              />
              <HudBadge
                headline={config.headline?.[lang]}
                lang={lang}
                style={manifest.style}
                aspect={aspect}
                sceneIndex={idx}
                totalScenes={timeline.scenes.length}
                overallProgress={overallProgress}
              />
              {showCaptions && (
                <CaptionOverlay
                  scene={scene}
                  lang={lang}
                  style={manifest.style}
                  aspect={aspect}
                />
              )}
            </SceneWrapper>
          </Sequence>
        );
      })}

      <AudioMixer manifest={manifest} timeline={timeline} />
    </AbsoluteFill>
  );
};
