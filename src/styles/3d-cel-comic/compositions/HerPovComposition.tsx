import React, { useEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { HerPovCompositionProps, HerPovSfx } from "../schema/herPovManifest";
import { BalconyMorning3D } from "../environments/BalconyMorning3D";
import { CafeCharacter3D } from "../characters/CafeCharacter3D";
import { blendHerPovCamera, getHerPovCameraPose, type HerPovCameraPose } from "../cameras/HerPovCameraRig";
import { clamp01, easeOutBack, lerp } from "../../../shared/easing";

const CameraController: React.FC<{ pose: HerPovCameraPose }> = ({ pose }) => {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
  }, [camera, pose]);
  return null;
};

const SFX_MAP: Record<Exclude<HerPovSfx, "none">, { file: string; vol: number; sec: number }> = {
  "phone-buzz": { file: "audio/cafe/sfx-phone-buzz.wav", vol: 0.44, sec: 0.95 },
  "phone-buzz-fast": { file: "audio/cafe/sfx-phone-buzz-fast.wav", vol: 0.50, sec: 1.65 },
  "notif-pop": { file: "audio/cafe/sfx-notif-pop.wav", vol: 0.34, sec: 0.28 },
  "phone-flip-tap": { file: "audio/her-pov/sfx-phone-flip-tap.wav", vol: 0.72, sec: 0.48 },
  "morning-chime": { file: "audio/her-pov/sfx-morning-chime.wav", vol: 0.36, sec: 1.6 },
  "warm-outro": { file: "audio/her-pov/sfx-warm-outro.wav", vol: 0.52, sec: 3.2 },
};

/**
 * Continuous cel-shaded 3D Reel composition for Her POV — Day 1 ("The Blue Tick").
 * - Single persistent ThreeCanvas (zero fade-to-black, zero slide-deck chrome!)
 * - Soft morning acoustic BGM ducked cleanly under chaotic notifications and speech
 * - Dynamic 180-degree phone flip during `the-flip` beat
 * - Reels-safe Romanized Hinglish captions during spoken lines only
 */
export const HerPovComposition: React.FC<HerPovCompositionProps> = ({ manifest, timeline }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const globalTimeSec = frame / fps;

  // Locate active beat
  let beatIdx = timeline.beats.length - 1;
  for (let i = 0; i < timeline.beats.length; i++) {
    const b = timeline.beats[i];
    if (frame < b.startFrame + b.durationFrames) {
      beatIdx = i;
      break;
    }
  }
  const tBeat = timeline.beats[beatIdx];
  const cfg = manifest.beats[beatIdx];
  const prevCfg = beatIdx > 0 ? manifest.beats[beatIdx - 1] : cfg;
  const localFrame = Math.max(0, frame - tBeat.startFrame);
  const beatProgress = clamp01(localFrame / Math.max(1, tBeat.durationFrames - 1));

  // Smooth camera glide or crisp match-cut
  const targetPose = getHerPovCameraPose(cfg.camera, beatProgress, isVertical);
  const cameraPose =
    cfg.smoothCamera && beatIdx > 0
      ? blendHerPovCamera(
          getHerPovCameraPose(prevCfg.camera, 1, isVertical),
          targetPose,
          clamp01(localFrame / Math.max(1, fps * 0.55))
        )
      : targetPose;

  // Interpolated lighting mood (cool-amber tension -> golden sunrise peace)
  const lightMood = lerp(prevCfg.lightMood, cfg.lightMood, clamp01(localFrame / Math.max(1, fps * 0.8)));

  // Animated 180-degree phone flip timed cleanly inside `the-flip` beat
  const phoneFlip =
    cfg.id === "the-flip"
      ? clamp01((beatProgress - 0.16) / 0.42)
      : cfg.phoneFlip;

  // Gentle sky/bg color harmony matching BalconyMorning3D
  const bgColor = new THREE.Color("#C9BFA9").lerp(new THREE.Color("#F6DFBE"), lightMood);
  const bgHex = `#${bgColor.getHexString()}`;

  // Active lip-sync amplitude for Meera
  const leadInFrames = Math.round((tBeat.leadInMs / 1000) * fps);
  const lipIdx = localFrame - leadInFrames;
  const activeAmp =
    tBeat.audioFile && lipIdx >= 0 && lipIdx < tBeat.lipSync.length ? tBeat.lipSync[lipIdx] : 0;
  const meeraState = cfg.meera ?? { mood: "casual" as const, pose: "seated-idle" as const };

  // Music volume ducking during notification chaos & spoken dialogue
  const chaosRanges = timeline.beats
    .filter((b) => manifest.chaosBeatIds.includes(b.id))
    .map((b) => ({ s: b.startFrame, e: b.startFrame + b.durationFrames }));
  const speechRanges = timeline.beats
    .filter((b) => b.audioFile)
    .map((b) => ({
      s: b.startFrame + Math.round((b.leadInMs / 1000) * fps),
      e: b.startFrame + Math.round(((b.leadInMs + b.audioDurationMs) / 1000) * fps),
    }));
  const inRange = (f: number, list: Array<{ s: number; e: number }>) =>
    list.some((r) => f >= r.s - 6 && f <= r.e + 8);

  const getBgmVol = (f: number) => {
    const fadeIn = clamp01(f / (fps * 0.55));
    const fadeOut = clamp01((timeline.totalFrames - f) / (fps * 0.9));
    const duck = inRange(f, speechRanges) ? 0.11 : inRange(f, chaosRanges) ? 0.08 : 0.24;
    return duck * fadeIn * fadeOut;
  };

  // Word-synced Hinglish captions ONLY during spoken dialogue
  const currentMs = (localFrame / fps) * 1000;
  const words = tBeat.words;
  let activeWordIdx = -1;
  if (
    words.length > 0 &&
    currentMs >= tBeat.leadInMs - 80 &&
    currentMs <= tBeat.leadInMs + tBeat.audioDurationMs + 280
  ) {
    activeWordIdx = words.findIndex((w) => currentMs >= w.relStartMs && currentMs <= w.relEndMs);
    if (activeWordIdx === -1) {
      for (let i = words.length - 1; i >= 0; i--) {
        if (currentMs >= words[i].relStartMs) {
          activeWordIdx = i;
          break;
        }
      }
      if (activeWordIdx === -1) activeWordIdx = 0;
    }
  }
  const chunkSize = isVertical ? 5 : 7;
  const pageIdx = activeWordIdx >= 0 ? Math.floor(activeWordIdx / chunkSize) : -1;
  const pageWords = pageIdx >= 0 ? words.slice(pageIdx * chunkSize, (pageIdx + 1) * chunkSize) : [];

  const titlePop = easeOutBack(clamp01((beatProgress - 0.08) / 0.3), 1.25);

  return (
    <AbsoluteFill style={{ backgroundColor: bgHex, overflow: "hidden" }}>
      {/* Single persistent WebGL 3D stage */}
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: cameraPose.fov, near: 0.2, far: 45, position: cameraPose.position }}
        gl={{ antialias: true, alpha: false, toneMapping: THREE.NoToneMapping }}
      >
        <color attach="background" args={[bgHex]} />
        <CameraController pose={cameraPose} />
        <ambientLight intensity={lerp(0.76, 1.08, lightMood)} />
        <directionalLight
          position={[3.5, 5.8, 5.2]}
          intensity={lerp(1.05, 1.72, lightMood)}
          color={lightMood > 0.5 ? "#FFF1D4" : "#DFD8CE"}
        />
        <directionalLight
          position={[-3.0, 2.8, -3.5]}
          intensity={lerp(0.32, 0.52, lightMood)}
          color="#FFDCC0"
        />

        <BalconyMorning3D
          timeSec={globalTimeSec}
          beatProgress={beatProgress}
          lightMood={lightMood}
          phoneBuzz={cfg.phoneBuzz}
          notifCount={cfg.notifCount}
          phoneFlip={phoneFlip}
          coffeeSteam={cfg.coffeeSteam}
        />

        {/* Meera — seated facing +Z (sunrise balcony & table props face her at -Z) */}
        <CafeCharacter3D
          position={[0.0, 0.0, -1.02]}
          rotationY={0.0}
          hairStyle="bob"
          skinBase="#EAA46F"
          skinShadow="#C87D4E"
          hairColor="#1E1716"
          shirtColor="#C97A6B"
          shirtHighlight="#E39A8A"
          mood={meeraState.mood}
          pose={meeraState.pose}
          timeSec={globalTimeSec}
          lipSyncAmp={tBeat.speaker === "meera" ? activeAmp : 0}
          seed={3}
          showSticker
        />
      </ThreeCanvas>

      {/* Subtle warm golden sunrise screen wash bloom on flip/peace */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 68% 22%, rgba(255, 224, 152, 0.28) 0%, rgba(255, 200, 128, 0.0) 58%)",
          opacity: clamp01((lightMood - 0.55) / 0.45),
        }}
      />

      {/* Gentle Romanized Hinglish captions inside Reels safe margins */}
      {pageWords.length > 0 && !cfg.onScreenTitle && (
        <AbsoluteFill
          style={{
            justifyContent: "flex-end",
            alignItems: "center",
            paddingBottom: isVertical ? 235 : 64,
            paddingLeft: isVertical ? 52 : 90,
            paddingRight: isVertical ? 112 : 90,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              fontFamily: '"Inter", sans-serif',
              backgroundColor: "rgba(255, 249, 239, 0.95)",
              color: "#1B1614",
              border: "5px solid #14100E",
              borderRadius: 24,
              padding: isVertical ? "18px 30px" : "14px 26px",
              boxShadow: "0 10px 0 rgba(20, 16, 14, 0.88)",
              maxWidth: isVertical ? 880 : 1200,
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              alignItems: "center",
              columnGap: 14,
              rowGap: 6,
              lineHeight: 1.28,
              fontSize: isVertical ? 42 : 34,
              fontWeight: 800,
              letterSpacing: "-0.012em",
            }}
          >
            {pageWords.map((w, idx) => {
              const globalWordIdx = pageIdx * chunkSize + idx;
              const isActive = globalWordIdx === activeWordIdx;
              return (
                <span
                  key={idx}
                  style={{
                    color: isActive ? "#B84C3D" : "#1B1614",
                    display: "inline-block",
                    transform: isActive ? "scale(1.05)" : "scale(1)",
                    padding: "0 2px",
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* Quiet minimal short-film ending title over the peaceful eagle-view balcony */}
      {cfg.onScreenTitle && (
        <AbsoluteFill
          style={{
            justifyContent: "flex-end",
            alignItems: "center",
            paddingBottom: isVertical ? 260 : 84,
            paddingLeft: isVertical ? 60 : 80,
            paddingRight: isVertical ? 60 : 80,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              textAlign: "center",
              transform: `translateY(${lerp(24, 0, Math.min(1, titlePop))}px) scale(${lerp(0.92, 1, Math.min(1.04, titlePop))})`,
              opacity: clamp01((beatProgress - 0.04) / 0.2),
              backgroundColor: "rgba(255, 248, 236, 0.9)",
              border: "6px solid #14100E",
              borderRadius: 30,
              padding: isVertical ? "30px 48px" : "24px 44px",
              boxShadow: "0 12px 0 rgba(20, 16, 14, 0.85)",
            }}
          >
            <div
              style={{
                fontFamily: '"Inter", sans-serif',
                fontWeight: 900,
                fontSize: isVertical ? 76 : 62,
                color: "#1B1614",
                letterSpacing: "-0.03em",
                lineHeight: 1.05,
              }}
            >
              {cfg.onScreenTitle}
            </div>
            {cfg.onScreenSub && (
              <div
                style={{
                  fontFamily: '"Inter", sans-serif',
                  fontWeight: 700,
                  fontSize: isVertical ? 36 : 30,
                  color: "#B84C3D",
                  marginTop: 14,
                  letterSpacing: "-0.01em",
                }}
              >
                {cfg.onScreenSub}
              </div>
            )}
          </div>
        </AbsoluteFill>
      )}

      {/* --- AUDIO MIX: Acoustic morning BGM + neural Hinglish voice + SFX --- */}
      <Audio src={staticFile("audio/her-pov/herpov-morning-bgm.wav")} volume={getBgmVol} />

      {timeline.beats.map((b, idx) => {
        const beatCfg = manifest.beats[idx];
        const leadFrames = Math.round((b.leadInMs / 1000) * fps);
        return (
          <React.Fragment key={b.id}>
            {b.audioFile && (
              <Sequence from={b.startFrame + leadFrames} durationInFrames={Math.max(10, b.durationFrames - leadFrames)}>
                <Audio src={staticFile(b.audioFile)} volume={0.96} />
              </Sequence>
            )}
            {(beatCfg.sfx ?? []).map((sName, sIdx) => {
              if (sName === "none") return null;
              const entry = SFX_MAP[sName];
              // Offset flip tap precisely to land as the phone finishes rolling face-down!
              const sfxOffset =
                beatCfg.id === "the-flip" && sName === "phone-flip-tap"
                  ? Math.round(b.durationFrames * 0.56)
                  : sIdx * 8;
              return (
                <Sequence
                  key={`${b.id}-${sName}-${sIdx}`}
                  from={b.startFrame + sfxOffset}
                  durationInFrames={Math.ceil(entry.sec * fps)}
                >
                  <Audio src={staticFile(entry.file)} volume={entry.vol} />
                </Sequence>
              );
            })}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
