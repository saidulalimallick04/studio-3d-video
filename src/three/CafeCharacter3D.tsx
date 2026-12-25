import React, { useMemo } from "react";
import * as THREE from "three";
import type { ActorMood, ActorPose } from "../schema/cinemaManifest";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "./toonMaterials";
import { getBlinkAmount, quantizeMouthOpen } from "./easing";

export interface CafeActorProps {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  hairStyle: "spiky" | "bob" | "swept";
  skinBase: string;
  skinShadow: string;
  hairColor: string;
  shirtColor: string;
  shirtHighlight: string;
  apronColor?: string;
  earring?: boolean;
  mood: ActorMood;
  pose: ActorPose;
  timeSec: number;
  lipSyncAmp: number;
  isTalking?: boolean;
  /** Subtle seed offset so characters don't blink in sync */
  seed?: number;
  inkColor?: string;
  stickerColor?: string;
  showSticker?: boolean;
}

const ToonPart: React.FC<{
  geometry: THREE.BufferGeometry;
  mat: THREE.Material;
  inkMat: THREE.Material;
  stickerMat?: THREE.Material;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  sticker?: boolean;
}> = ({ geometry, mat, inkMat, stickerMat, position, rotation, scale, sticker = false }) => (
  <group position={position} rotation={rotation} scale={scale}>
    {sticker && stickerMat && <mesh geometry={geometry} material={stickerMat} renderOrder={-6} />}
    <mesh geometry={geometry} material={inkMat} renderOrder={0} />
    <mesh geometry={geometry} material={mat} renderOrder={2} />
  </group>
);

/**
 * 360-degree cel-shaded 3D character for continuous multi-camera cafe scenes.
 * Looks crisp from establishing-wide, top-eagle, top-RPG, OTS, and close-ups!
 */
export const CafeCharacter3D: React.FC<CafeActorProps> = ({
  position,
  rotationY = 0,
  scale = 1,
  hairStyle,
  skinBase,
  skinShadow,
  hairColor,
  shirtColor,
  shirtHighlight,
  apronColor,
  earring = false,
  mood,
  pose,
  timeSec,
  lipSyncAmp,
  seed = 0,
  inkColor = "#0B0908",
  stickerColor = "#F5EDE1",
  showSticker = false,
}) => {
  const res = useMemo(() => {
    // Head sculpted cleanly for 360° camera angles
    const headGeo = new THREE.SphereGeometry(0.42, 24, 20);
    const hp = headGeo.getAttribute("position");
    for (let i = 0; i < hp.count; i++) {
      let x = hp.getX(i);
      let y = hp.getY(i);
      let z = hp.getZ(i);
      if (y < 0) {
        const t = Math.min(1, -y / 0.42);
        x *= 1 - t * 0.34;
        z *= 1 - t * 0.14;
        if (z > 0) z += t * 0.05;
        y -= t * 0.06;
      }
      hp.setXYZ(i, x, y, z);
    }
    headGeo.computeVertexNormals();
    ensureSmoothNormals(headGeo);

    const neckGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.13, 0.16, 0.3, 14));
    const torsoGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.38, 0.42, 0.88, 18));
    torsoGeo.scale(1.12, 1, 0.65);
    const apronGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.62, 0.72, 0.1));
    const apronStrapGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.08, 0.36, 0.06));
    const thighGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.14, 0.48, 6, 10));
    const armGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.1, 0.48, 6, 10));
    const handGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.095, 12, 10));
    const shoulderGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.145, 12, 10));
    const earGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.1, 10, 10));
    const earringGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.032, 8, 8));

    // Hair caps & styles
    const hairTopGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.455, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.5));
    const hairBackGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.445, 20, 14, Math.PI * 0.55, Math.PI * 1.9, 0.12, Math.PI * 0.58));
    const bobSideGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.14, 0.48, 6, 12));
    const bunGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.19, 14, 12));
    const spikeGeo = ensureSmoothNormals(new THREE.ConeGeometry(0.14, 0.38, 6));
    const sweptBangGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.11, 0.42, 6, 12));
    sweptBangGeo.rotateZ(Math.PI * 0.5);

    // Face features (crisp flat planes just off head front surface)
    const eyeBgGeo = new THREE.PlaneGeometry(0.17, 0.125);
    const eyeWhiteGeo = new THREE.PlaneGeometry(0.135, 0.095);
    const pupilGeo = new THREE.PlaneGeometry(0.072, 0.088);
    const glintGeo = new THREE.CircleGeometry(0.015, 8);
    const browGeo = new THREE.BoxGeometry(0.19, 0.048, 0.02);
    const noseGeo = new THREE.BoxGeometry(0.04, 0.085, 0.03);
    const mouthClosedGeo = new THREE.PlaneGeometry(0.16, 0.025);
    const mouthOpenGeo = new THREE.PlaneGeometry(0.14, 0.085);
    const teethGeo = new THREE.PlaneGeometry(0.105, 0.022);
    const smileArcGeo = new THREE.TorusGeometry(0.068, 0.014, 6, 14, Math.PI);

    const skinMat = createComicToonMaterial({
      color: skinBase,
      shadowColor: skinShadow,
      deepShadowColor: "#8A4322",
      lightDir: [0.5, 0.8, 0.65],
      shadowThreshold: 0.12,
    });
    const hairMat = createComicToonMaterial({
      color: hairColor,
      shadowColor: "#0F0C0B",
      deepShadowColor: "#080606",
      rimColor: "#3F3029",
      rimStrength: 0.8,
      rimThreshold: 0.58,
    });
    const shirtMat = createComicToonMaterial({
      color: shirtColor,
      shadowColor: shirtHighlight,
      deepShadowColor: "#0F0E0E",
      lightDir: [0.45, 0.8, 0.6],
      shadowThreshold: -0.08,
    });
    const apronMat = createComicToonMaterial({
      color: apronColor ?? "#F4EBDD",
      shadowColor: "#D6C8B4",
      deepShadowColor: "#AE9F8A",
    });
    const pantsMat = createComicToonMaterial({
      color: "#2B3038",
      shadowColor: "#1B1E24",
      deepShadowColor: "#111318",
    });
    const inkMat = createInkOutlineMaterial(inkColor, 0.018, 0);
    const stickerMat = createInkOutlineMaterial(stickerColor, 0.048, 0.002, THREE.BackSide);
    const blackMat = new THREE.MeshBasicMaterial({ color: inkColor });
    const whiteMat = new THREE.MeshBasicMaterial({ color: "#F7F1E7" });
    const mouthInMat = new THREE.MeshBasicMaterial({ color: "#4A1614" });

    return {
      headGeo,
      neckGeo,
      torsoGeo,
      apronGeo,
      apronStrapGeo,
      thighGeo,
      armGeo,
      handGeo,
      shoulderGeo,
      earGeo,
      earringGeo,
      hairTopGeo,
      hairBackGeo,
      bobSideGeo,
      bunGeo,
      spikeGeo,
      sweptBangGeo,
      eyeBgGeo,
      eyeWhiteGeo,
      pupilGeo,
      glintGeo,
      browGeo,
      noseGeo,
      mouthClosedGeo,
      mouthOpenGeo,
      teethGeo,
      smileArcGeo,
      skinMat,
      hairMat,
      shirtMat,
      apronMat,
      pantsMat,
      inkMat,
      stickerMat,
      blackMat,
      whiteMat,
      mouthInMat,
    };
  }, [skinBase, skinShadow, hairColor, shirtColor, shirtHighlight, apronColor, inkColor, stickerColor]);

  const breathe = Math.sin(timeSec * 2.2 + seed * 1.7) * 0.018;
  const blink = getBlinkAmount(timeSec + seed * 1.3, 3.1 + (seed % 2) * 0.5);
  const mouthOpen = quantizeMouthOpen(lipSyncAmp);
  const isStanding = pose === "walk-in" || pose === "present-laptop" || pose === "face-camera";
  const walkSwing = pose === "walk-in" ? Math.sin(timeSec * 8.5) * 0.42 : 0;

  // Head tilt/pitch driven by emotion & pose
  const headPitch =
    pose === "seated-phone"
      ? 0.24
      : pose === "head-grab"
      ? 0.3 + Math.sin(timeSec * 5.0) * 0.06
      : mood === "tired"
      ? 0.16
      : mood === "surprised"
      ? -0.06
      : Math.sin(timeSec * 1.3 + seed) * 0.03;

  const browTilt =
    mood === "worried" || mood === "tired"
      ? -0.18
      : mood === "happy" || mood === "surprised"
      ? -0.08
      : mood === "confident"
      ? 0.14
      : 0.04;
  const browLift = mood === "surprised" ? 0.045 : mood === "happy" ? 0.02 : 0;

  // Arm pose angles
  const lArmRot: [number, number, number] =
    pose === "head-grab"
      ? [-2.15, -0.35, -0.25]
      : pose === "seated-phone"
      ? [-0.85, 0.25, 0.18]
      : pose === "present-laptop"
      ? [-0.95, 0.18, 0.22]
      : pose === "walk-in"
      ? [-0.75, 0.1, 0.12]
      : pose === "face-camera"
      ? [-0.55, 0.15, 0.2]
      : [walkSwing * 0.5, 0, 0.14];

  const rArmRot: [number, number, number] =
    pose === "head-grab"
      ? [-2.15, 0.35, 0.25]
      : pose === "seated-sip"
      ? [-1.15 + Math.sin(timeSec * 2.5) * 0.15, -0.28, -0.16]
      : pose === "seated-phone"
      ? [-0.78, -0.2, -0.14]
      : pose === "present-laptop"
      ? [-0.95, -0.18, -0.22]
      : pose === "walk-in"
      ? [-0.75, -0.1, -0.12]
      : [-walkSwing * 0.5, 0, -0.14];

  const torsoY = isStanding ? 1.05 + breathe : 0.94 + breathe;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Legs (seated vs standing) */}
      {isStanding ? (
        <group position={[0, 0.42, 0]}>
          <ToonPart geometry={res.thighGeo} mat={res.pantsMat} inkMat={res.inkMat} position={[-0.17, 0.05, 0]} rotation={[walkSwing, 0, 0]} />
          <ToonPart geometry={res.thighGeo} mat={res.pantsMat} inkMat={res.inkMat} position={[0.17, 0.05, 0]} rotation={[-walkSwing, 0, 0]} />
        </group>
      ) : (
        <group position={[0, 0.46, 0.24]}>
          <ToonPart geometry={res.thighGeo} mat={res.pantsMat} inkMat={res.inkMat} position={[-0.18, 0, 0]} rotation={[Math.PI * 0.48, 0, 0]} />
          <ToonPart geometry={res.thighGeo} mat={res.pantsMat} inkMat={res.inkMat} position={[0.18, 0, 0]} rotation={[Math.PI * 0.48, 0, 0]} />
        </group>
      )}

      {/* Torso */}
      <group position={[0, torsoY, 0]}>
        <ToonPart geometry={res.torsoGeo} mat={res.shirtMat} inkMat={res.inkMat} stickerMat={res.stickerMat} sticker={showSticker} />

        {/* Home Baker Apron for Behen */}
        {apronColor && (
          <group position={[0, -0.05, 0.26]}>
            <ToonPart geometry={res.apronGeo} mat={res.apronMat} inkMat={res.inkMat} />
            <ToonPart geometry={res.apronStrapGeo} mat={res.apronMat} inkMat={res.inkMat} position={[-0.18, 0.42, -0.04]} />
            <ToonPart geometry={res.apronStrapGeo} mat={res.apronMat} inkMat={res.inkMat} position={[0.18, 0.42, -0.04]} />
          </group>
        )}

        {/* Arms */}
        <group position={[-0.48, 0.34, 0]} rotation={lArmRot}>
          <ToonPart geometry={res.shoulderGeo} mat={res.shirtMat} inkMat={res.inkMat} />
          <ToonPart geometry={res.armGeo} mat={res.skinMat} inkMat={res.inkMat} position={[0, -0.32, 0]} />
          <ToonPart geometry={res.handGeo} mat={res.skinMat} inkMat={res.inkMat} position={[0, -0.62, 0]} />
        </group>
        <group position={[0.48, 0.34, 0]} rotation={rArmRot}>
          <ToonPart geometry={res.shoulderGeo} mat={res.shirtMat} inkMat={res.inkMat} />
          <ToonPart geometry={res.armGeo} mat={res.skinMat} inkMat={res.inkMat} position={[0, -0.32, 0]} />
          <ToonPart geometry={res.handGeo} mat={res.skinMat} inkMat={res.inkMat} position={[0, -0.62, 0]} />
        </group>

        {/* Neck */}
        <ToonPart geometry={res.neckGeo} mat={res.skinMat} inkMat={res.inkMat} position={[0, 0.56, 0]} />

        {/* Head */}
        <group position={[0, 0.94, 0.02]} rotation={[headPitch, 0, Math.sin(timeSec * 1.1 + seed) * 0.035]}>
          <ToonPart geometry={res.headGeo} mat={res.skinMat} inkMat={res.inkMat} stickerMat={res.stickerMat} sticker={showSticker} />

          {/* Ears + optional stud earring */}
          <ToonPart geometry={res.earGeo} mat={res.skinMat} inkMat={res.inkMat} position={[-0.42, -0.02, -0.02]} scale={[0.62, 1.05, 0.5]} />
          <ToonPart geometry={res.earGeo} mat={res.skinMat} inkMat={res.inkMat} position={[0.42, -0.02, -0.02]} scale={[0.62, 1.05, 0.5]} />
          {earring && (
            <mesh geometry={res.earringGeo} material={res.blackMat} position={[-0.44, -0.1, 0.04]} renderOrder={3} />
          )}

          {/* Hair Styles */}
          <group position={[0, 0.08, -0.06]} rotation={[-0.18, 0, 0]}>
            <ToonPart geometry={res.hairTopGeo} mat={res.hairMat} inkMat={res.inkMat} stickerMat={res.stickerMat} sticker={showSticker} />
            <ToonPart geometry={res.hairBackGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0, 0, -0.02]} />

            {hairStyle === "spiky" && (
              <>
                <ToonPart geometry={res.spikeGeo} mat={res.hairMat} inkMat={res.inkMat} position={[-0.18, 0.44, 0.04]} rotation={[0, 0, 0.3]} />
                <ToonPart geometry={res.spikeGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0.04, 0.5, 0.05]} rotation={[0, 0, -0.22]} scale={1.12} />
                <ToonPart geometry={res.spikeGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0.26, 0.4, 0.04]} rotation={[0, 0, -0.68]} />
              </>
            )}

            {hairStyle === "bob" && (
              <>
                <ToonPart geometry={res.bobSideGeo} mat={res.hairMat} inkMat={res.inkMat} position={[-0.36, -0.16, 0.02]} rotation={[0, 0, -0.12]} />
                <ToonPart geometry={res.bobSideGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0.36, -0.16, 0.02]} rotation={[0, 0, 0.12]} />
                <ToonPart geometry={res.bunGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0, 0.24, -0.44]} />
              </>
            )}

            {hairStyle === "swept" && (
              <>
                <ToonPart geometry={res.sweptBangGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0.06, 0.28, 0.3]} rotation={[0.32, 0.12, -0.18]} />
                <ToonPart geometry={res.spikeGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0.14, 0.44, 0.08]} rotation={[0.15, 0, -0.48]} scale={[1.1, 0.85, 0.9]} />
              </>
            )}
          </group>

          {/* Expressive Face */}
          <group position={[0, -0.02, 0.415]}>
            {/* Eyes */}
            <group position={[-0.145, 0.03, 0]} scale={[1, Math.max(0.08, 1 - blink), 1]}>
              <mesh geometry={res.eyeBgGeo} material={res.blackMat} renderOrder={4} />
              <mesh geometry={res.eyeWhiteGeo} material={res.whiteMat} position={[0, -0.005, 0.005]} renderOrder={5} />
              <mesh geometry={res.pupilGeo} material={res.blackMat} position={[0, -0.008, 0.01]} renderOrder={6} />
              <mesh geometry={res.glintGeo} material={res.whiteMat} position={[0.02, 0.022, 0.014]} renderOrder={7} />
            </group>
            <group position={[0.145, 0.03, 0]} scale={[1, Math.max(0.08, 1 - blink), 1]}>
              <mesh geometry={res.eyeBgGeo} material={res.blackMat} renderOrder={4} />
              <mesh geometry={res.eyeWhiteGeo} material={res.whiteMat} position={[0, -0.005, 0.005]} renderOrder={5} />
              <mesh geometry={res.pupilGeo} material={res.blackMat} position={[0, -0.008, 0.01]} renderOrder={6} />
              <mesh geometry={res.glintGeo} material={res.whiteMat} position={[0.02, 0.022, 0.014]} renderOrder={7} />
            </group>

            {/* Brows */}
            <mesh geometry={res.browGeo} material={res.blackMat} position={[-0.15, 0.145 + browLift, 0.024]} rotation={[0, 0, -browTilt]} renderOrder={7} />
            <mesh geometry={res.browGeo} material={res.blackMat} position={[0.15, 0.145 + browLift, 0.024]} rotation={[0, 0, browTilt]} renderOrder={7} />

            {/* Nose */}
            <mesh geometry={res.noseGeo} material={res.blackMat} position={[0.01, -0.06, 0.025]} renderOrder={6} />

            {/* Lip-sync mouth */}
            <group position={[0, -0.18, 0.012]}>
              {mouthOpen > 0.15 ? (
                <group scale={[0.9 + mouthOpen * 0.25, 0.65 + mouthOpen * 0.7, 1]}>
                  <mesh geometry={res.mouthOpenGeo} material={res.blackMat} scale={[1.18, 1.24, 1]} renderOrder={5} />
                  <mesh geometry={res.mouthOpenGeo} material={res.mouthInMat} position={[0, 0, 0.004]} renderOrder={6} />
                  <mesh geometry={res.teethGeo} material={res.whiteMat} position={[0, 0.024, 0.008]} renderOrder={7} />
                </group>
              ) : mood === "happy" || mood === "confident" ? (
                <mesh geometry={res.smileArcGeo} material={res.blackMat} rotation={[0, 0, Math.PI]} position={[0, 0.03, 0.004]} renderOrder={6} />
              ) : (
                <mesh geometry={res.mouthClosedGeo} material={res.blackMat} renderOrder={6} />
              )}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
