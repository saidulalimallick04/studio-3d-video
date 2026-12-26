import React, { useEffect } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { PathvexCompositionProps, PathvexSfx } from "../schema/pathvexManifest";
import { PathvexEnvironment3D } from "../environments/PathvexEnvironment3D";
import { CafeCharacter3D } from "../characters/CafeCharacter3D";
import { blendPathvexCamera, getPathvexCameraPose, type PathvexCameraPose } from "../cameras/PathvexCameraRig";
import { LiquidWipeOverlay } from "../components/LiquidWipeOverlay";
import { easeOutBack } from "../../../shared/easing";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const CameraController: React.FC<{ pose: PathvexCameraPose }> = ({ pose }) => {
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

const SFX_MAP: Record<Exclude<PathvexSfx, "none">, { file: string; vol: number; sec: number }> = {
  "pen-scribble": { file: "audio/pathvex/pen-scribble.wav", vol: 0.36, sec: 2.6 },
  "phone-buzz": { file: "audio/cafe/sfx-phone-buzz.wav", vol: 0.45, sec: 0.95 },
  "phone-buzz-fast": { file: "audio/cafe/sfx-phone-buzz-fast.wav", vol: 0.52, sec: 1.65 },
  "notif-pop": { file: "audio/cafe/sfx-notif-pop.wav", vol: 0.35, sec: 0.25 },
  "phone-dial-click": { file: "audio/pathvex/phone-dial-click.wav", vol: 0.48, sec: 0.75 },
  "phone-drop-glass": { file: "audio/pathvex/phone-drop-glass.wav", vol: 0.65, sec: 0.65 },
  "button-click": { file: "audio/pathvex/button-click.wav", vol: 0.72, sec: 0.28 },
  "blender-whirr": { file: "audio/pathvex/blender-whirr.wav", vol: 0.68, sec: 3.2 },
  "liquid-splash": { file: "audio/pathvex/liquid-splash.wav", vol: 0.72, sec: 2.1 },
  "site-ding": { file: "audio/cafe/sfx-site-ding.wav", vol: 0.48, sec: 0.9 },
  "final-beat": { file: "audio/cafe/sfx-final-beat.wav", vol: 0.55, sec: 1.1 },
};

export const PathvexComposition: React.FC<PathvexCompositionProps> = ({ manifest, timeline }) => {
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

  // Smooth camera blend or crisp match-cut on action (ZERO black fades!)
  const targetPose = getPathvexCameraPose(cfg.camera, beatProgress, isVertical);
  const cameraPose =
    cfg.smoothCamera && beatIdx > 0
      ? blendPathvexCamera(
          getPathvexCameraPose(prevCfg.camera, 1, isVertical),
          targetPose,
          clamp01(localFrame / Math.max(1, fps * 0.48))
        )
      : targetPose;

  // Dynamic prop progression across animated B-roll beats
  const phoneDrop =
    cfg.id === "blender-drop"
      ? clamp01(beatProgress * 1.18)
      : cfg.phoneDrop;
  const buttonPressed =
    cfg.id === "blender-drop"
      ? clamp01((beatProgress - 0.72) * 5)
      : cfg.buttonPressed;
  const blenderSpin =
    cfg.id === "blender-spin"
      ? clamp01(0.1 + beatProgress * 0.9)
      : cfg.id === "liquid-cover"
      ? 1
      : cfg.blenderSpin;

  const lightMood = lerp(prevCfg.lightMood, cfg.lightMood, clamp01(localFrame / Math.max(1, fps * 0.5)));
  const bgHex =
    cfg.envMode === "kabir-studio"
      ? "#E6DDD0"
      : cfg.envMode === "office-clean"
      ? "#EAE2D4"
      : "#CBBCA8";

  // Active lip-sync RMS
  const leadInFrames = Math.round((tBeat.leadInMs / 1000) * fps);
  const lipIdx = localFrame - leadInFrames;
  const activeAmp =
    tBeat.audioFile && lipIdx >= 0 && lipIdx < tBeat.lipSync.length ? tBeat.lipSync[lipIdx] : 0;

  const arjunState = cfg.arjun ?? { mood: "worried" as const, pose: "seated-idle" as const };
  const kabirState = cfg.kabir ?? { mood: "confident" as const, pose: "seated-idle" as const };

  // Music crossfade & ducking
  const upbeatIdx = manifest.upbeatFromBeatId
    ? manifest.beats.findIndex((b) => b.id === manifest.upbeatFromBeatId)
    : -1;
  const upbeatStartFrame = upbeatIdx >= 0 ? timeline.beats[upbeatIdx].startFrame : timeline.totalFrames + 100;
  const chaosRanges = timeline.beats
    .filter((b) => manifest.chaosBeatIds.includes(b.id))
    .map((b) => ({ s: b.startFrame, e: b.startFrame + b.durationFrames }));
  const callRanges = timeline.beats
    .filter((b) => manifest.callBeatIds.includes(b.id))
    .map((b) => ({ s: b.startFrame, e: b.startFrame + b.durationFrames }));
  const speechRanges = timeline.beats
    .filter((b) => b.audioFile)
    .map((b) => ({
      s: b.startFrame + Math.round((b.leadInMs / 1000) * fps),
      e: b.startFrame + Math.round(((b.leadInMs + b.audioDurationMs) / 1000) * fps),
    }));
  const inRange = (f: number, list: Array<{ s: number; e: number }>) =>
    list.some((r) => f >= r.s - 6 && f <= r.e + 6);

  const getCozyVol = (f: number) => {
    const fadeOut = clamp01((upbeatStartFrame - f) / (fps * 0.45));
    const fadeIn = clamp01(f / (fps * 0.4));
    const duck = inRange(f, chaosRanges)
      ? 0.04
      : inRange(f, callRanges)
      ? 0.06
      : inRange(f, speechRanges)
      ? 0.09
      : 0.19;
    return duck * fadeIn * fadeOut;
  };
  const getUpbeatVol = (f: number) => {
    const fadeIn = clamp01((f - upbeatStartFrame) / (fps * 0.4));
    const endFade = clamp01((timeline.totalFrames - f) / (fps * 0.55));
    const duck = inRange(f, speechRanges) ? 0.13 : 0.28;
    return duck * fadeIn * endFade;
  };

  // Hinglish captions ONLY during spoken dialogue
  const currentMs = (localFrame / fps) * 1000;
  const words = tBeat.words;
  let activeWordIdx = -1;
  if (words.length > 0 && currentMs >= tBeat.leadInMs - 80 && currentMs <= tBeat.leadInMs + tBeat.audioDurationMs + 240) {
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
  const textPop = easeOutBack(clamp01(localFrame / (fps * 0.35)), 1.35);

  return (
    <AbsoluteFill style={{ backgroundColor: bgHex, overflow: "hidden" }}>
      {/* Single persistent 3D WebGL stage across the entire Reel */}
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: cameraPose.fov, near: 0.2, far: 60, position: cameraPose.position }}
        gl={{ antialias: true, alpha: false, toneMapping: THREE.NoToneMapping }}
      >
        <color attach="background" args={[bgHex]} />
        <CameraController pose={cameraPose} />
        <ambientLight intensity={lerp(0.84, 1.06, lightMood)} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={lerp(1.18, 1.65, lightMood)}
          color={lightMood > 0.45 ? "#FFFDF7" : "#FFE6C5"}
        />

        <PathvexEnvironment3D
          envMode={cfg.envMode}
          timeSec={globalTimeSec}
          beatProgress={beatProgress}
          lightMood={lightMood}
          phoneBuzz={cfg.phoneBuzz}
          notifCount={cfg.notifCount}
          coffeeSteam={cfg.coffeeSteam}
          phoneDrop={phoneDrop}
          blenderSpin={blenderSpin}
          buttonPressed={buttonPressed}
        />

        {/* ARJUN — visible in office-chaos and office-clean */}
        {cfg.envMode !== "kabir-studio" && (
          <CafeCharacter3D
            position={[0.0, 0.14, -0.82]}
            rotationY={0.0}
            hairStyle="spiky"
            skinBase="#E89A5D"
            skinShadow="#C4703C"
            hairColor="#191412"
            shirtColor={cfg.envMode === "office-clean" ? "#2E6A67" : "#4A5A6B"}
            shirtHighlight={cfg.envMode === "office-clean" ? "#1E4A48" : "#333F4C"}
            mood={arjunState.mood}
            pose={arjunState.pose}
            timeSec={globalTimeSec}
            lipSyncAmp={tBeat.speaker === "arjun" ? activeAmp : 0}
            seed={4}
            showSticker
          />
        )}

        {/* KABIR — visible in kabir-studio */}
        {cfg.envMode === "kabir-studio" && (
          <CafeCharacter3D
            position={[-0.18, 0.0, -0.78]}
            rotationY={0.14}
            hairStyle="swept"
            skinBase="#E4975A"
            skinShadow="#BA6938"
            hairColor="#1B1412"
            shirtColor="#1D6E6B"
            shirtHighlight="#124A48"
            glasses
            earring
            mood={kabirState.mood}
            pose={kabirState.pose}
            timeSec={globalTimeSec}
            lipSyncAmp={tBeat.speaker === "kabir" ? activeAmp : 0}
            seed={7}
            showSticker
          />
        )}
      </ThreeCanvas>

      {/* Signature full-screen cel-shaded liquid wipe (replaces any fade-to-black!) */}
      <LiquidWipeOverlay mode={cfg.liquidWipe} progress={beatProgress} />

      {/* Clean Hinglish Captions during spoken dialogue (Reels safe margins, NO slide chrome!) */}
      {pageWords.length > 0 && !cfg.ctaButtonText && (
        <AbsoluteFill
          style={{
            justifyContent: "flex-end",
            alignItems: "center",
            paddingBottom: isVertical ? 220 : 62,
            paddingLeft: isVertical ? 48 : 80,
            paddingRight: isVertical ? 104 : 80,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              fontFamily: '"Inter", sans-serif',
              backgroundColor: "rgba(245, 237, 225, 0.96)",
              border: "4px solid #0B0908",
              boxShadow: "5px 5px 0px #0B0908",
              borderRadius: 18,
              padding: isVertical ? "14px 24px" : "12px 26px",
              maxWidth: isVertical ? "96%" : "78%",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: isVertical ? "6px 11px" : "6px 12px",
            }}
          >
            {pageWords.map((w, i) => {
              const gIdx = pageIdx * chunkSize + i;
              const isAct = gIdx === activeWordIdx;
              return (
                <span
                  key={`${gIdx}-${w.text}`}
                  style={{
                    fontSize: isVertical ? 40 : 35,
                    fontWeight: 800,
                    lineHeight: 1.15,
                    padding: isAct ? "2px 9px" : "2px 3px",
                    borderRadius: 8,
                    color: isAct ? "#0B0908" : gIdx < activeWordIdx ? "#2A221C" : "#5D5146",
                    backgroundColor: isAct ? "#E89A5D" : "transparent",
                    border: isAct ? "2px solid #0B0908" : "2px solid transparent",
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* Clean visual-only End-Card CTA (never spoken aloud!) */}
      {cfg.onScreenText && (
        <AbsoluteFill
          style={{
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: isVertical ? 190 : 54,
            paddingBottom: isVertical ? 220 : 58,
            paddingLeft: 56,
            paddingRight: 56,
            background:
              "linear-gradient(180deg, rgba(16,18,17,0.48) 0%, rgba(16,18,17,0.04) 36%, rgba(16,18,17,0.04) 68%, rgba(16,18,17,0.52) 100%)",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              fontFamily: '"Inter", sans-serif',
              fontWeight: 900,
              fontSize: isVertical ? 60 : 56,
              lineHeight: 1.08,
              textAlign: "center",
              textWrap: "balance",
              color: "#F5EDE1",
              textShadow: "0 6px 0 #0B0908, -2px -2px 0 #0B0908, 2px -2px 0 #0B0908, -2px 2px 0 #0B0908",
              maxWidth: isVertical ? 900 : 1100,
              transform: `scale(${0.88 + 0.12 * textPop})`,
            }}
          >
            {cfg.onScreenText}
          </div>

          {cfg.ctaButtonText && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 18,
                transform: `scale(${0.9 + 0.1 * textPop})`,
              }}
            >
              <div
                style={{
                  fontFamily: '"Inter", sans-serif',
                  fontWeight: 900,
                  fontSize: isVertical ? 40 : 30,
                  color: "#F5EDE1",
                  backgroundColor: "#1D6E6B",
                  border: "5px solid #0B0908",
                  boxShadow: "7px 7px 0px #0B0908",
                  borderRadius: 99,
                  padding: isVertical ? "18px 46px" : "14px 36px",
                }}
              >
                {cfg.ctaButtonText}
              </div>
              <div
                style={{
                  fontFamily: '"Inter", sans-serif',
                  fontWeight: 800,
                  fontSize: isVertical ? 28 : 22,
                  color: "#0B0908",
                  backgroundColor: "#E89A5D",
                  border: "4px solid #0B0908",
                  padding: "8px 26px",
                  borderRadius: 12,
                }}
              >
                {manifest.brandName} · {manifest.brandDomain}
              </div>
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* Continuous soundtrack: low-fi cozy -> blender drop -> bright upbeat relief groove */}
      <Audio src={staticFile("audio/cafe/cafe-cozy-bgm.wav")} loop volume={getCozyVol} />
      <Audio src={staticFile("audio/cafe/cafe-upbeat-bgm.wav")} loop volume={getUpbeatVol} />

      {timeline.beats.map((b, idx) => {
        const bCfg = manifest.beats[idx];
        const leadInF = Math.round((b.leadInMs / 1000) * fps);
        return (
          <React.Fragment key={b.id}>
            {b.audioFile && (
              <Sequence from={b.startFrame + leadInF} durationInFrames={Math.max(1, b.durationFrames - leadInF)}>
                <Audio src={staticFile(b.audioFile)} volume={b.speaker === "office-caller" ? 0.9 : 1.0} />
              </Sequence>
            )}
            {bCfg.sfx.map((sName, sIdx) => {
              if (sName === "none") return null;
              const spec = SFX_MAP[sName];
              const delaySec = bCfg.sfxDelaysSec[sIdx] ?? sIdx * 0.22;
              return (
                <Sequence
                  key={`${b.id}-${sName}-${sIdx}`}
                  from={b.startFrame + Math.round(delaySec * fps)}
                  durationInFrames={Math.round(fps * spec.sec)}
                >
                  <Audio src={staticFile(spec.file)} volume={spec.vol} />
                </Sequence>
              );
            })}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
