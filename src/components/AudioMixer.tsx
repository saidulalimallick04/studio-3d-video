import React from "react";
import { Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import type { VideoManifest, VideoTimeline } from "../schema/videoManifest";

interface AudioMixerProps {
  manifest: VideoManifest;
  timeline: VideoTimeline;
}

/**
 * Mixes per-scene edge-tts voiceovers, looped ambient BGM with smooth
 * frame-driven auto-ducking during active speech, and comic transition SFX.
 */
export const AudioMixer: React.FC<AudioMixerProps> = ({ manifest, timeline }) => {
  const { fps } = useVideoConfig();
  const { bgmEnabled, bgmVolume, duckVolume, sfxEnabled, sfxVolume } = manifest.audio;

  // Build active speech frame intervals for auto-ducking BGM
  const speechRanges = timeline.scenes.map((s) => ({
    start: s.startFrame + Math.round((s.leadInMs / 1000) * fps),
    end: s.startFrame + Math.round(((s.leadInMs + s.audioDurationMs) / 1000) * fps),
  }));

  const getBgmVolume = (f: number): number => {
    const fadeIn = Math.min(1, f / (fps * 0.6));
    const fadeOut = Math.min(1, Math.max(0, (timeline.totalFrames - f) / (fps * 0.9)));
    let speaking = 0;
    const ramp = fps * 0.25;
    for (const r of speechRanges) {
      if (f >= r.start - ramp && f <= r.end + ramp) {
        const up = Math.min(1, Math.max(0, (f - (r.start - ramp)) / ramp));
        const down = Math.min(1, Math.max(0, (r.end + ramp - f) / ramp));
        speaking = Math.max(speaking, Math.min(up, down));
      }
    }
    const baseVol = bgmVolume + (duckVolume - bgmVolume) * speaking;
    return baseVol * fadeIn * fadeOut;
  };

  return (
    <>
      {bgmEnabled && (
        <Audio
          src={staticFile("audio/ambient-bgm.wav")}
          loop
          volume={getBgmVolume}
        />
      )}

      {timeline.scenes.map((scene, idx) => {
        const leadInFrames = Math.round((scene.leadInMs / 1000) * fps);
        return (
          <React.Fragment key={scene.id}>
            {/* Scene voiceover MP3 */}
            <Sequence
              from={scene.startFrame + leadInFrames}
              durationInFrames={Math.max(1, scene.durationFrames - leadInFrames)}
            >
              <Audio src={staticFile(scene.audioFile)} volume={1.0} />
            </Sequence>

            {/* Opening chime or transition whoosh + prop pop */}
            {sfxEnabled && idx === 0 && (
              <Sequence from={0} durationInFrames={Math.round(fps * 1.1)}>
                <Audio src={staticFile("audio/sfx-chime.wav")} volume={sfxVolume * 0.85} />
              </Sequence>
            )}
            {sfxEnabled && idx > 0 && (
              <Sequence from={Math.max(0, scene.startFrame - 2)} durationInFrames={Math.round(fps * 0.6)}>
                <Audio src={staticFile("audio/sfx-whoosh.wav")} volume={sfxVolume * 0.75} />
              </Sequence>
            )}
            {sfxEnabled && manifest.scenes[idx]?.propType !== "none" && (
              <Sequence from={scene.startFrame + Math.round(fps * 0.22)} durationInFrames={Math.round(fps * 0.3)}>
                <Audio src={staticFile("audio/sfx-pop.wav")} volume={sfxVolume * 0.6} />
              </Sequence>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
};
