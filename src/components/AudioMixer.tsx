import React from "react";
import { Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import type { SfxCue, VideoManifest, VideoTimeline } from "../schema/videoManifest";

interface AudioMixerProps {
  manifest: VideoManifest;
  timeline: VideoTimeline;
}

const SFX_FILE_MAP: Record<Exclude<SfxCue, "none">, { file: string; sec: number; vol: number }> = {
  chime: { file: "audio/sfx-chime.wav", sec: 1.1, vol: 0.85 },
  whoosh: { file: "audio/sfx-whoosh.wav", sec: 0.6, vol: 0.75 },
  pop: { file: "audio/sfx-pop.wav", sec: 0.3, vol: 0.6 },
  "loader-ticks": { file: "audio/sfx-loader-ticks.wav", sec: 1.2, vol: 0.95 },
  "cup-clink": { file: "audio/sfx-cup-clink.wav", sec: 0.65, vol: 0.9 },
  "record-scratch": { file: "audio/sfx-record-scratch.wav", sec: 0.6, vol: 0.88 },
  "laptop-thud": { file: "audio/sfx-laptop-thud.wav", sec: 0.5, vol: 0.95 },
  "fast-whoosh": { file: "audio/sfx-fast-whoosh.wav", sec: 0.65, vol: 0.92 },
};

/**
 * Mixes per-scene edge-tts voiceovers, looped ambient BGM with smooth
 * frame-driven auto-ducking during active speech, and scene-specific SFX cues.
 */
export const AudioMixer: React.FC<AudioMixerProps> = ({ manifest, timeline }) => {
  const { fps } = useVideoConfig();
  const { bgmEnabled, bgmVolume, duckVolume, sfxEnabled, sfxVolume } = manifest.audio;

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
        const cfg = manifest.scenes[idx];
        const cue: SfxCue | undefined = cfg?.sfxCue;
        const cueSpec = cue && cue !== "none" ? SFX_FILE_MAP[cue] : undefined;

        return (
          <React.Fragment key={scene.id}>
            <Sequence
              from={scene.startFrame + leadInFrames}
              durationInFrames={Math.max(1, scene.durationFrames - leadInFrames)}
            >
              <Audio src={staticFile(scene.audioFile)} volume={1.0} />
            </Sequence>

            {sfxEnabled && cueSpec ? (
              <Sequence from={scene.startFrame} durationInFrames={Math.round(fps * cueSpec.sec)}>
                <Audio src={staticFile(cueSpec.file)} volume={sfxVolume * cueSpec.vol} />
              </Sequence>
            ) : (
              <>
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
              </>
            )}

            {sfxEnabled && !cueSpec && cfg?.propType !== "none" && (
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
