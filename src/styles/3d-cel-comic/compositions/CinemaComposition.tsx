import React, { useEffect } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { CinemaCompositionProps, ShotSfx } from "../schema/cinemaManifest";
import { CafeEnvironment3D } from "../environments/CafeEnvironment3D";
import { CafeCharacter3D } from "../characters/CafeCharacter3D";
import { getCameraPoseForShot, lerpCameraPose, type CameraPose } from "../cameras/CinemaCameraRig";
import { clamp01, easeOutBack, lerp, sampleLipSync } from "../../../shared/easing";

const SFX_MAP: Record<Exclude<ShotSfx, "none">, { file: string; sec: number; vol: number }> = {
  "phone-buzz": { file: "audio/cafe/sfx-phone-buzz.wav", sec: 1.0, vol: 0.65 },
  "phone-buzz-fast": { file: "audio/cafe/sfx-phone-buzz-fast.wav", sec: 1.75, vol: 0.72 },
  "notif-pop": { file: "audio/cafe/sfx-notif-pop.wav", sec: 0.3, vol: 0.55 },
  "site-ding": { file: "audio/cafe/sfx-site-ding.wav", sec: 0.95, vol: 0.65 },
  "whoosh-pan": { file: "audio/cafe/sfx-whoosh-pan.wav", sec: 0.4, vol: 0.42 },
  sigh: { file: "audio/cafe/sfx-whoosh-pan.wav", sec: 0.4, vol: 0.25 },
  "final-beat": { file: "audio/cafe/sfx-final-beat.wav", sec: 1.2, vol: 0.75 },
};

const CameraController: React.FC<{ pose: CameraPose }> = ({ pose }) => {
  const { camera } = useThree();
  camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
  camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.fov = pose.fov;
  }
  useEffect(() => {
    camera.updateProjectionMatrix();
  }, [camera, pose.fov]);
  return null;
};

/**
 * Continuous multi-camera 3D Reel composition.
 * - SINGLE persistent <ThreeCanvas> (NO fade-to-black clip stitching!)
 * - ZERO slide counters, timestamps, language pills, or progress bars!
 * - Mixes A-roll + B-roll + 1st/3rd-person + top-eagle + top-RPG shots seamlessly.
 * - Keeps spoken dialogue natural and puts slogans/CTAs strictly as visual overlays.
 */
export const CinemaComposition: React.FC<CinemaCompositionProps> = ({ manifest, timeline }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isVertical = height > width;
  const globalTimeSec = frame / fps;

  // Locate active beat index
  let beatIdx = timeline.beats.findIndex(
    (b) => frame >= b.startFrame && frame < b.startFrame + b.durationFrames
  );
  if (beatIdx === -1) beatIdx = timeline.beats.length - 1;

  const tBeat = timeline.beats[beatIdx];
  const cfg = manifest.beats[beatIdx];
  const prevCfg = beatIdx > 0 ? manifest.beats[beatIdx - 1] : cfg;
  const prevTBeat = beatIdx > 0 ? timeline.beats[beatIdx - 1] : tBeat;

  const localFrame = frame - tBeat.startFrame;
  const beatProgress = clamp01(localFrame / Math.max(1, tBeat.durationFrames - 1));

  // Smooth camera pan/dolly if requested, else crisp cinematic cut on action
  const targetPose = getCameraPoseForShot(cfg.camera, beatProgress, globalTimeSec, isVertical);
  const cameraPose: CameraPose =
    cfg.smoothCamera && beatIdx > 0 && localFrame < Math.round(fps * 0.48)
      ? lerpCameraPose(
          getCameraPoseForShot(prevCfg.camera, 1, globalTimeSec, isVertical),
          targetPose,
          localFrame / (fps * 0.48)
        )
      : targetPose;

  // Smoothly interpolate world props/lighting from previous beat so nothing teleports!
  const transT = clamp01(localFrame / Math.max(1, fps * 0.45));
  const lightMood = lerp(prevCfg.lightMood, cfg.lightMood, transT);
  const coffeeSteam = lerp(prevCfg.coffeeSteam, cfg.coffeeSteam, transT);
  const laptopOpen = lerp(prevCfg.laptopOpen, cfg.laptopOpen, transT);
  const aapProgress = lerp(prevCfg.aapProgress, cfg.aapProgress, clamp01(localFrame / Math.max(1, tBeat.durationFrames * 0.8)));

  // Active lip-sync driven ONLY for the currently speaking actor
  const activeAmp = tBeat.audioFile
    ? sampleLipSync(tBeat.lipSync, localFrame, fps, tBeat.leadInMs)
    : 0;

  const behenState = cfg.actors?.behen ?? { mood: "worried", pose: "seated-phone" };
  const bhaiState = cfg.actors?.bhai ?? { mood: "casual", pose: "seated-sip" };
  const aapState = cfg.actors?.aap ?? { mood: "confident", pose: "present-laptop" };

  // Aap physically walks across the cafe from neighboring table (2.85, -0.95) to main table (0, -1.02)
  const aapX = lerp(2.85, 0.0, aapProgress);
  const aapZ = lerp(-1.85, -0.98, aapProgress);
  const aapRotY = aapState.pose === "face-camera" ? 0 : lerp(-0.85, 0.0, aapProgress);

  // Subtle background shift warm cozy amber -> bright cheerful daylight in Scene 3/4
  const bgHex = new THREE.Color("#C9A882").lerp(new THREE.Color("#E8DEC9"), lightMood).getStyle();

  // Dynamic music crossfade: cozy cafe lo-fi -> bright upbeat drop at upbeatFromBeatId
  const upbeatIdx = manifest.upbeatFromBeatId
    ? manifest.beats.findIndex((b) => b.id === manifest.upbeatFromBeatId)
    : -1;
  const upbeatStartFrame = upbeatIdx >= 0 ? timeline.beats[upbeatIdx].startFrame : timeline.totalFrames + 100;
  const chaosRanges = timeline.beats
    .filter((b) => manifest.chaosBeatIds.includes(b.id))
    .map((b) => ({ s: b.startFrame, e: b.startFrame + b.durationFrames }));
  const speechRanges = timeline.beats
    .filter((b) => b.audioFile)
    .map((b) => ({
      s: b.startFrame + Math.round((b.leadInMs / 1000) * fps),
      e: b.startFrame + Math.round(((b.leadInMs + b.audioDurationMs) / 1000) * fps),
    }));

  const isInRange = (f: number, list: Array<{ s: number; e: number }>) =>
    list.some((r) => f >= r.s - 6 && f <= r.e + 6);

  const getCozyVol = (f: number) => {
    const fadeOut = clamp01((upbeatStartFrame - f) / (fps * 0.6));
    const fadeIn = clamp01(f / (fps * 0.4));
    const duck = isInRange(f, chaosRanges) ? 0.04 : isInRange(f, speechRanges) ? 0.09 : 0.22;
    return duck * fadeIn * fadeOut;
  };

  const getUpbeatVol = (f: number) => {
    const fadeIn = clamp01((f - upbeatStartFrame) / (fps * 0.45));
    const endFade = clamp01((timeline.totalFrames - f) / (fps * 0.5));
    const duck = isInRange(f, speechRanges) ? 0.12 : 0.28;
    return duck * fadeIn * endFade;
  };

  // Active Hinglish caption words (ONLY during actual dialogue beats!)
  const currentMs = (localFrame / fps) * 1000;
  const words = tBeat.words;
  let activeWordIdx = -1;
  if (words.length > 0 && currentMs >= tBeat.leadInMs - 80 && currentMs <= tBeat.leadInMs + tBeat.audioDurationMs + 220) {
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
      {/* SINGLE PERSISTENT 3D WORLD ACROSS THE ENTIRE VIDEO (NO BLACK FADE CUTS!) */}
      <ThreeCanvas
        width={width}
        height={height}
        camera={{
          fov: cameraPose.fov,
          near: 0.2,
          far: 60,
          position: cameraPose.position,
        }}
        gl={{
          antialias: true,
          alpha: false,
          toneMapping: THREE.NoToneMapping,
        }}
      >
        <color attach="background" args={[bgHex]} />
        <CameraController pose={cameraPose} />
        <ambientLight intensity={lerp(0.85, 1.05, lightMood)} />
        <directionalLight position={[4, 7, 5]} intensity={lerp(1.2, 1.65, lightMood)} color={lightMood > 0.5 ? "#FFFDF6" : "#FFE6C2"} />

        <CafeEnvironment3D
          timeSec={globalTimeSec}
          beatProgress={beatProgress}
          lightMood={lightMood}
          phoneBuzz={cfg.phoneBuzz}
          notifCount={cfg.notifCount}
          coffeeSteam={coffeeSteam}
          laptopOpen={laptopOpen}
          aapProgress={aapProgress}
        />

        {/* BEHEN (Home Baker) — left side of main table */}
        <CafeCharacter3D
          position={[-1.38, 0.0, 0.0]}
          rotationY={cfg.ctaButtonText ? Math.PI * 0.3 : Math.PI * 0.48}
          hairStyle="bob"
          skinBase="#E8A26D"
          skinShadow="#C47442"
          hairColor="#1B1310"
          shirtColor="#C87563"
          shirtHighlight="#A45747"
          apronColor="#F5ECE0"
          mood={behenState.mood}
          pose={behenState.pose}
          timeSec={globalTimeSec}
          lipSyncAmp={tBeat.speaker === "behen" ? activeAmp : 0}
          seed={1}
          showSticker
        />

        {/* BHAI (Brother — matches user's spiky-haired hero reference!) */}
        <CafeCharacter3D
          position={[1.38, 0.0, 0.0]}
          rotationY={cfg.ctaButtonText ? -Math.PI * 0.3 : -Math.PI * 0.48}
          hairStyle="spiky"
          skinBase="#E89A5D"
          skinShadow="#C9703E"
          hairColor="#171210"
          shirtColor="#171615"
          shirtHighlight="#2B2825"
          earring
          mood={bhaiState.mood}
          pose={bhaiState.pose}
          timeSec={globalTimeSec}
          lipSyncAmp={tBeat.speaker === "bhai" ? activeAmp : 0}
          seed={2}
          showSticker
        />

        {/* AAP (Web Designer — walks over from next table with laptop & glasses!) */}
        <CafeCharacter3D
          position={[aapX, 0.0, aapZ]}
          rotationY={aapRotY}
          hairStyle="swept"
          skinBase="#E5985B"
          skinShadow="#BE6B38"
          hairColor="#1C1512"
          shirtColor="#3C5E58"
          shirtHighlight="#2A443F"
          glasses
          mood={aapState.mood}
          pose={aapState.pose}
          timeSec={globalTimeSec}
          lipSyncAmp={tBeat.speaker === "aap" ? activeAmp : 0}
          seed={3}
          showSticker
        />
      </ThreeCanvas>

      {/* Clean Hinglish Captions ONLY during spoken dialogue (Reels safe area, NO slide HUD!) */}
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
              maxWidth: isVertical ? "96%" : "76%",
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
                    fontSize: isVertical ? 42 : 36,
                    fontWeight: 800,
                    lineHeight: 1.15,
                    padding: isAct ? "2px 9px" : "2px 3px",
                    borderRadius: 8,
                    color: isAct ? "#0B0908" : gIdx < activeWordIdx ? "#2A221C" : "#5D5146",
                    backgroundColor: isAct ? "#D97E3E" : "transparent",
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

      {/* Visual-only Kinetic Punchline & End-Card CTA (keeps cast visible in center, NEVER spoken by TTS!) */}
      {cfg.onScreenText && (
        <AbsoluteFill
          style={{
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: isVertical ? 190 : 54,
            paddingBottom: isVertical ? 220 : 58,
            paddingLeft: 56,
            paddingRight: 56,
            background: cfg.ctaButtonText
              ? "linear-gradient(180deg, rgba(18,14,11,0.52) 0%, rgba(18,14,11,0.06) 36%, rgba(18,14,11,0.06) 66%, rgba(18,14,11,0.58) 100%)"
              : "transparent",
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
                gap: 20,
                transform: `scale(${0.9 + 0.1 * textPop})`,
              }}
            >
              <div
                style={{
                  fontFamily: '"Inter", sans-serif',
                  fontWeight: 900,
                  fontSize: isVertical ? 38 : 30,
                  color: "#0B0908",
                  backgroundColor: "#E89A5D",
                  border: "5px solid #0B0908",
                  boxShadow: "7px 7px 0px #0B0908",
                  borderRadius: 99,
                  padding: isVertical ? "18px 42px" : "14px 34px",
                }}
              >
                {cfg.ctaButtonText}
              </div>
              <div
                style={{
                  fontFamily: '"Inter", sans-serif',
                  fontWeight: 800,
                  fontSize: isVertical ? 28 : 22,
                  color: "#F5EDE1",
                  backgroundColor: "#0B0908",
                  padding: "9px 24px",
                  borderRadius: 12,
                }}
              >
                {manifest.brandName} · {manifest.brandHandle}
              </div>
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* Subtle audio tracks: cozy cafe lo-fi -> upbeat relief drop + beat SFX + tight dialogue */}
      <Audio src={staticFile("audio/cafe/cafe-cozy-bgm.wav")} loop volume={getCozyVol} />
      <Audio src={staticFile("audio/cafe/cafe-upbeat-bgm.wav")} loop volume={getUpbeatVol} />

      {timeline.beats.map((b, idx) => {
        const bCfg = manifest.beats[idx];
        const leadInF = Math.round((b.leadInMs / 1000) * fps);
        return (
          <React.Fragment key={b.id}>
            {b.audioFile && (
              <Sequence from={b.startFrame + leadInF} durationInFrames={Math.max(1, b.durationFrames - leadInF)}>
                <Audio src={staticFile(b.audioFile)} volume={b.speaker === "customer-phone" ? 0.92 : 1.0} />
              </Sequence>
            )}
            {bCfg.sfx.map((sName, sIdx) => {
              if (sName === "none") return null;
              const spec = SFX_MAP[sName];
              return (
                <Sequence
                  key={`${b.id}-${sName}-${sIdx}`}
                  from={b.startFrame + sIdx * 6}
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
