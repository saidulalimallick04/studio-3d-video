import React from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { AspectRatio, SceneConfig, StyleConfig, TimelineScene } from "../schema/videoManifest";
import { ComicCharacter3D } from "../characters/ComicCharacter3D";
import { ComicSideProp3D, DieCutImageCard3D } from "../environments/ComicStage";
import { easeInOutCubic, easeOutBack, easeOutExpo, lerp, sampleLipSync, windowProgress } from "../../../shared/easing";

interface ComicSceneRendererProps {
  scene: TimelineScene;
  config: SceneConfig;
  style: StyleConfig;
  aspect: AspectRatio;
  globalStartFrame: number;
}

/**
 * Renders a single cel-shaded 3D comic scene inside Remotion's deterministic
 * <ThreeCanvas>. All transforms & camera moves derive strictly from
 * useCurrentFrame() / fps (zero useFrame mutations).
 */
export const ComicSceneRenderer: React.FC<ComicSceneRendererProps> = ({
  scene,
  config,
  style,
  aspect,
  globalStartFrame,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const timeSec = frame / fps;
  const globalTimeSec = (globalStartFrame + frame) / fps;
  const durationSec = scene.durationFrames / fps;
  const progress = Math.min(1, Math.max(0, timeSec / Math.max(0.01, durationSec)));

  const lipSyncAmp = sampleLipSync(scene.lipSync, frame, fps, scene.leadInMs);
  const isVertical = aspect === "9:16";

  // Smooth die-cut sticker character entrance
  const enterPop = easeOutBack(windowProgress(timeSec, 0, 0.55), 1.35);
  const hasSideProp = config.propType !== "none" || Boolean(config.cardImage);

  // Camera framing presets tuned for both 16:9 and 9:16
  const baseZ = isVertical ? 9.4 : 7.8;
  const camP = easeInOutCubic(progress);
  let camPos: [number, number, number] = [0, 0.15, baseZ];
  let camLook: [number, number, number] = [0, -0.1, 0];

  switch (config.cameraPreset) {
    case "close-up":
      camPos = [lerp(-0.5, 0.4, camP), lerp(0.2, 0.28, camP), lerp(baseZ * 0.88, baseZ * 0.78, camP)];
      camLook = [0, 0.08, 0];
      break;
    case "three-quarter":
      camPos = [lerp(-1.1, -0.4, camP), lerp(0.22, 0.12, camP), lerp(baseZ * 1.04, baseZ * 0.96, camP)];
      camLook = [hasSideProp && !isVertical ? 0.35 : 0, -0.08, 0];
      break;
    case "orbit-reveal": {
      const angle = lerp(-0.28, 0.28, camP);
      const radius = baseZ * 0.98;
      camPos = [Math.sin(angle) * radius, lerp(0.1, 0.34, camP), Math.cos(angle) * radius];
      camLook = [0, -0.08, 0];
      break;
    }
    case "dramatic-low":
      camPos = [lerp(0.95, 0.3, camP), lerp(-0.65, -0.28, camP), lerp(baseZ * 0.96, baseZ * 0.9, camP)];
      camLook = [0, 0.14, 0];
      break;
    case "pull-back":
      camPos = [lerp(0.45, 0.0, camP), lerp(0.2, 0.08, camP), lerp(baseZ * 0.88, baseZ * 1.08, camP)];
      camLook = [0, -0.12, 0];
      break;
  }

  // Character & prop layout adapts cleanly between landscape 16:9 and vertical 9:16
  const charPos: [number, number, number] = isVertical
    ? [0, hasSideProp ? -0.62 : -0.35, 0]
    : [hasSideProp ? -1.35 : 0, 0.08, 0];
  const charScale = (isVertical ? 0.98 : 1.02) * lerp(0.86, 1.0, Math.min(1.06, enterPop));

  const propPos: [number, number, number] = isVertical
    ? [0.0, 2.05, -0.2]
    : [2.05, 0.25, -0.15];
  const propScale = isVertical ? 0.9 : 1.15;

  const sceneBg = config.accentBg ?? style.bgColor;
  const halftoneDotColor = "#241E1A";

  // Subtle comic entrance flash/wipe scale on scene start
  const bgScale = lerp(1.05, 1.0, easeOutExpo(windowProgress(timeSec, 0, 0.6)));

  const effectiveStyle: StyleConfig = config.speaker
    ? {
        ...style,
        shirtColor: config.speaker.shirtColor ?? style.shirtColor,
        shirtHighlight: config.speaker.shirtHighlight ?? style.shirtHighlight,
        hairColor: config.speaker.hairColor ?? style.hairColor,
        skinBase: config.speaker.skinBase ?? style.skinBase,
        skinShadow: config.speaker.skinShadow ?? style.skinShadow,
      }
    : style;

  return (
    <AbsoluteFill style={{ backgroundColor: sceneBg, overflow: "hidden" }}>
      {/* Layered muted taupe comic backdrop + subtle radial vignette + halftone dots */}
      <AbsoluteFill
        style={{
          transform: `scale(${bgScale})`,
          background: `radial-gradient(circle at ${isVertical ? "50% 38%" : "42% 45%"}, ${style.bgAccent} 0%, ${sceneBg} 62%, #6E655B 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: style.halftoneOpacity,
          backgroundImage: `radial-gradient(${halftoneDotColor} 1.6px, transparent 1.7px)`,
          backgroundSize: isVertical ? "22px 22px" : "26px 26px",
          maskImage: "radial-gradient(circle at 50% 45%, transparent 34%, black 96%)",
          WebkitMaskImage: "radial-gradient(circle at 50% 45%, transparent 34%, black 96%)",
        }}
      />

      {/* Subtle comic sunburst ring accent behind character */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: isVertical ? 760 : 690,
            height: isVertical ? 760 : 690,
            borderRadius: "50%",
            border: `4px solid ${style.inkColor}`,
            opacity: 0.11,
            transform: `translate(${isVertical ? 0 : hasSideProp ? -190 : 0}px, ${isVertical ? -90 : -10}px) scale(${0.92 + enterPop * 0.08})`,
            boxShadow: `0 0 0 28px rgba(243, 236, 225, 0.10)`,
          }}
        />
      </AbsoluteFill>

      {/* True 3D Cel-Shaded Scene */}
      <ThreeCanvas
        width={width}
        height={height}
        camera={{
          fov: isVertical ? 42 : 36,
          near: 1.0,
          far: 45,
          position: camPos,
        }}
        gl={{
          antialias: true,
          alpha: true,
          toneMapping: THREE.NoToneMapping,
        }}
        onCreated={({ camera }) => {
          camera.lookAt(camLook[0], camLook[1], camLook[2]);
        }}
      >
        <CameraLookAt target={camLook} position={camPos} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 6, 7]} intensity={1.4} />

        <ComicCharacter3D
          style={effectiveStyle}
          emotion={config.emotion}
          pose={config.pose}
          timeSec={timeSec}
          globalTimeSec={globalTimeSec}
          lipSyncAmp={lipSyncAmp}
          position={charPos}
          scale={charScale}
          showEarring={config.speaker?.earring ?? true}
        />

        {config.cardImage ? (
          <DieCutImageCard3D
            imagePath={config.cardImage}
            style={style}
            position={propPos}
            timeSec={timeSec}
            globalTimeSec={globalTimeSec}
          />
        ) : (
          <ComicSideProp3D
            propType={config.propType}
            style={style}
            timeSec={timeSec}
            globalTimeSec={globalTimeSec}
            position={propPos}
            scale={propScale}
          />
        )}
      </ThreeCanvas>

      {/* Crisp inner comic panel border */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          border: `${isVertical ? 14 : 16}px solid ${style.inkColor}`,
          boxShadow: `inset 0 0 0 4px ${style.stickerColor}`,
        }}
      />
    </AbsoluteFill>
  );
};

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

const CameraLookAt: React.FC<{
  position: [number, number, number];
  target: [number, number, number];
}> = ({ position, target }) => {
  const { camera } = useThree();
  camera.position.set(position[0], position[1], position[2]);
  camera.lookAt(target[0], target[1], target[2]);
  useEffect(() => {
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
};
