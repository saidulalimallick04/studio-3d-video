import React, { useMemo } from "react";
import * as THREE from "three";
import type { SceneEmotion, ScenePose, StyleConfig } from "../schema/videoManifest";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "../materials/toonMaterials";
import { easeInOutCubic, getBlinkAmount, lerp, quantizeMouthOpen } from "../../../shared/easing";

interface ComicPartProps {
  geometry: THREE.BufferGeometry;
  toonMat: THREE.Material;
  inkMat: THREE.Material;
  stickerMat?: THREE.Material;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  withSticker?: boolean;
}

const ComicPart: React.FC<ComicPartProps> = ({
  geometry,
  toonMat,
  inkMat,
  stickerMat,
  position,
  rotation,
  scale,
  withSticker = true,
}) => {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {withSticker && stickerMat && (
        <mesh geometry={geometry} material={stickerMat} renderOrder={-6} />
      )}
      <mesh geometry={geometry} material={inkMat} renderOrder={0} />
      <mesh geometry={geometry} material={toonMat} renderOrder={2} />
    </group>
  );
};

export interface ComicCharacter3DProps {
  style: StyleConfig;
  emotion: SceneEmotion;
  pose: ScenePose;
  timeSec: number;
  globalTimeSec: number;
  lipSyncAmp: number;
  position?: [number, number, number];
  scale?: number;
  showEarring?: boolean;
}

/**
 * Stylized 3D cel-shaded hero character modeled faithfully after reference_style.jpg:
 * - Clean warm tan forehead & angular jawline + sharp black neck cast shadow
 * - Layered spiky swept dark-espresso hair crown sitting cleanly ABOVE brows
 * - Bold angled eyebrows, half-lid stylized comic eyes with crisp sclera & blink
 * - Clearly visible stylized ear with optional black stud earring on viewer's left
 * - Sleek matte charcoal crewneck tee with raised collar & ink fold lines
 * - Symmetrical unified cream die-cut sticker border + crisp jet-black ink outline
 */
export const ComicCharacter3D: React.FC<ComicCharacter3DProps> = ({
  style,
  emotion,
  pose,
  timeSec,
  globalTimeSec,
  lipSyncAmp,
  position = [0, 0, 0],
  scale = 1,
  showEarring = true,
}) => {
  const resources = useMemo(() => {
    // 1. Sculpted stylized angular head
    const headGeo = new THREE.SphereGeometry(0.92, 32, 24);
    const hPos = headGeo.getAttribute("position");
    for (let i = 0; i < hPos.count; i++) {
      let x = hPos.getX(i);
      let y = hPos.getY(i);
      let z = hPos.getZ(i);
      if (y < 0.0) {
        const t = Math.min(1, -y / 0.92);
        const jawTaper = 1.0 - t * 0.44;
        x *= jawTaper;
        z *= 1.0 - t * 0.2;
        if (z > 0) z += t * 0.14;
        y -= t * 0.18;
      } else {
        x *= 0.96;
      }
      if (z > 0.25 && y > -0.45 && y < 0.45) {
        z *= 0.96;
      }
      hPos.setXYZ(i, x, y, z);
    }
    headGeo.computeVertexNormals();
    ensureSmoothNormals(headGeo);

    // 2. Neck
    const neckGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.3, 0.36, 0.9, 20));

    // 3. Sharp cast chin shadow wedge on neck
    const chinShadowShape = new THREE.Shape();
    chinShadowShape.moveTo(-0.34, 0.1);
    chinShadowShape.quadraticCurveTo(0, -0.18, 0.34, 0.1);
    chinShadowShape.lineTo(0.28, -0.24);
    chinShadowShape.quadraticCurveTo(0, -0.4, -0.28, -0.24);
    chinShadowShape.closePath();
    const chinShadowGeo = new THREE.ShapeGeometry(chinShadowShape);

    // 4. High hair cap sitting cleanly ABOVE the forehead and eyebrows
    const hairCapGeo = new THREE.SphereGeometry(0.98, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.44);
    hairCapGeo.computeVertexNormals();
    ensureSmoothNormals(hairCapGeo);

    // Back hair volume so hair looks full from 3/4 and orbit angles without covering the face
    const hairBackGeo = new THREE.SphereGeometry(0.96, 24, 18, Math.PI * 0.65, Math.PI * 1.7, 0.1, Math.PI * 0.58);
    hairBackGeo.computeVertexNormals();
    ensureSmoothNormals(hairBackGeo);

    // Crisp tapered comic spike locks
    const makeSpike = (w: number, h: number, depth = 0.28, lean = 0.2) => {
      const s = new THREE.Shape();
      s.moveTo(-w * 0.5, 0);
      s.quadraticCurveTo(-w * 0.18, h * 0.52, lean, h);
      s.quadraticCurveTo(w * 0.24, h * 0.42, w * 0.5, 0);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 2,
      });
      geo.center();
      geo.translate(0, h * 0.36, 0);
      geo.computeVertexNormals();
      return ensureSmoothNormals(geo);
    };

    const spikeTall = makeSpike(0.52, 0.85, 0.3, 0.26);
    const spikeMed = makeSpike(0.42, 0.64, 0.26, 0.2);
    const spikeSmall = makeSpike(0.32, 0.42, 0.2, 0.1);
    const sideburnGeo = ensureSmoothNormals(makeSpike(0.24, 0.52, 0.2, -0.05));

    // 5. Ears + earring
    const earGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.24, 16, 14));
    const innerEarGeo = new THREE.CircleGeometry(0.11, 14);
    const earringGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.068, 12, 10));

    // 6. Sleek crewneck matte black tee torso (taller so it runs cleanly behind caption card in 9:16 too)
    const torsoGeo = new THREE.CylinderGeometry(0.9, 1.24, 2.35, 24);
    const tPos = torsoGeo.getAttribute("position");
    for (let i = 0; i < tPos.count; i++) {
      let x = tPos.getX(i);
      let y = tPos.getY(i);
      let z = tPos.getZ(i);
      x *= y > 0 ? 1.28 : 1.18;
      z *= 0.6;
      if (y > 0.35) {
        y -= Math.pow(Math.abs(x) / 1.35, 1.8) * 0.42;
      }
      tPos.setXYZ(i, x, y, z);
    }
    torsoGeo.computeVertexNormals();
    ensureSmoothNormals(torsoGeo);

    const collarGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.42, 0.078, 10, 24));
    const shoulderCapGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.3, 18, 14));
    const upperArmGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.22, 0.68, 8, 14));
    const forearmGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.18, 0.64, 8, 14));
    const handGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.19, 14, 12));

    // 7. Expressive comic face features
    const noseShape = new THREE.Shape();
    noseShape.moveTo(0, 0.14);
    noseShape.lineTo(0.09, -0.08);
    noseShape.lineTo(-0.04, -0.13);
    noseShape.lineTo(0.025, -0.075);
    noseShape.closePath();
    const noseGeo = new THREE.ShapeGeometry(noseShape);

    const roundedEyeShape = (w: number, h: number, r: number) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2 + r, -h / 2);
      s.lineTo(w / 2 - r, -h / 2);
      s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      s.lineTo(w / 2, h / 2 - r);
      s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      s.lineTo(-w / 2 + r, h / 2);
      s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      s.lineTo(-w / 2, -h / 2 + r);
      s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
      return s;
    };

    const eyeBgGeo = new THREE.ShapeGeometry(roundedEyeShape(0.41, 0.3, 0.085));
    const eyeWhiteGeo = new THREE.ShapeGeometry(roundedEyeShape(0.34, 0.24, 0.065));
    const pupilGeo = new THREE.ShapeGeometry(roundedEyeShape(0.175, 0.21, 0.075));
    const catchlightGeo = new THREE.CircleGeometry(0.028, 10);
    // Crisp flat upper half-lid bar matching cool comic expression in reference
    const upperLidGeo = new THREE.PlaneGeometry(0.44, 0.075);

    const browGeo = new THREE.BoxGeometry(0.45, 0.115, 0.04);

    // Mouth shapes for audio-amplitude lip-sync
    const mouthClosedGeo = new THREE.PlaneGeometry(0.36, 0.044);
    const mouthOpenGeo = new THREE.ShapeGeometry(roundedEyeShape(0.31, 0.17, 0.065));
    const mouthTeethGeo = new THREE.PlaneGeometry(0.23, 0.04);
    const mouthTongueGeo = new THREE.CircleGeometry(0.078, 12, 0, Math.PI);

    const creaseGeo = new THREE.PlaneGeometry(0.036, 0.42);

    // Materials matching reference palette
    const skinMat = createComicToonMaterial({
      color: style.skinBase,
      shadowColor: style.skinShadow,
      deepShadowColor: "#9A4A24",
      lightDir: [0.55, 0.65, 0.85],
      shadowThreshold: 0.12,
      deepThreshold: -0.48,
    });

    const hairMat = createComicToonMaterial({
      color: style.hairColor,
      shadowColor: "#110D0C",
      deepShadowColor: "#0B0908",
      rimColor: style.hairHighlight,
      rimStrength: 0.95,
      rimThreshold: 0.56,
      lightDir: [0.5, 0.8, 0.7],
      shadowThreshold: -0.1,
    });

    const shirtMat = createComicToonMaterial({
      color: style.shirtColor,
      shadowColor: "#0E0D0C",
      deepShadowColor: "#080707",
      rimColor: style.shirtHighlight,
      rimStrength: 0.8,
      rimThreshold: 0.6,
      lightDir: [0.4, 0.7, 0.9],
      shadowThreshold: -0.15,
    });

    // Crisp black ink outline + symmetrical NDC-depth-pushed cream die-cut sticker halo!
    const inkMat = createInkOutlineMaterial(style.inkColor, 0.036, 0.0);
    const thickInkMat = createInkOutlineMaterial(style.inkColor, 0.045, 0.0);
    const stickerMat = createInkOutlineMaterial(style.stickerColor, 0.1, 0.0022, THREE.BackSide);
    const stickerHairMat = createInkOutlineMaterial(style.stickerColor, 0.095, 0.0022, THREE.BackSide);

    const blackFlatMat = new THREE.MeshBasicMaterial({ color: style.inkColor });
    const scleraMat = new THREE.MeshBasicMaterial({ color: "#F6EFE5" });
    const mouthInMat = new THREE.MeshBasicMaterial({ color: "#3B1210" });
    const tongueMat = new THREE.MeshBasicMaterial({ color: "#D96A5B" });
    const earCreaseMat = new THREE.MeshBasicMaterial({ color: "#B85E33" });

    return {
      headGeo,
      neckGeo,
      chinShadowGeo,
      hairCapGeo,
      hairBackGeo,
      spikeTall,
      spikeMed,
      spikeSmall,
      sideburnGeo,
      earGeo,
      innerEarGeo,
      earringGeo,
      torsoGeo,
      collarGeo,
      shoulderCapGeo,
      upperArmGeo,
      forearmGeo,
      handGeo,
      noseGeo,
      eyeBgGeo,
      eyeWhiteGeo,
      pupilGeo,
      catchlightGeo,
      upperLidGeo,
      browGeo,
      mouthClosedGeo,
      mouthOpenGeo,
      mouthTeethGeo,
      mouthTongueGeo,
      creaseGeo,
      skinMat,
      hairMat,
      shirtMat,
      inkMat,
      thickInkMat,
      stickerMat,
      stickerHairMat,
      blackFlatMat,
      scleraMat,
      mouthInMat,
      tongueMat,
      earCreaseMat,
    };
  }, [style]);

  // --- Frame-deterministic subtle performance animation ---
  const breathe = Math.sin(globalTimeSec * 2.1) * 0.03;
  const talkEnergy = Math.min(1, lipSyncAmp * 1.15);
  const headBobY = talkEnergy * 0.05 * Math.sin(globalTimeSec * 14.0);
  const headTiltZ =
    Math.sin(globalTimeSec * 1.3) * 0.04 +
    (emotion === "curious" ? 0.09 : emotion === "happy" ? -0.04 : 0) +
    talkEnergy * 0.035 * Math.sin(globalTimeSec * 6.5);
  const headTurnY =
    0.16 +
    Math.sin(globalTimeSec * 0.85) * 0.055 +
    (pose === "presenting" ? -0.14 : pose === "pointing" ? 0.1 : 0);
  const headPitchX =
    Math.sin(globalTimeSec * 1.7) * 0.02 +
    (emotion === "serious" ? 0.05 : emotion === "surprised" ? -0.04 : 0) -
    talkEnergy * 0.03;

  const blink = getBlinkAmount(globalTimeSec, 3.3);
  const mouthOpen = quantizeMouthOpen(lipSyncAmp);

  const browTilt =
    emotion === "serious"
      ? 0.22
      : emotion === "curious"
      ? 0.12
      : emotion === "happy"
      ? -0.07
      : emotion === "surprised"
      ? -0.12
      : 0.1;
  const browLift =
    emotion === "surprised"
      ? 0.09
      : emotion === "happy"
      ? 0.04
      : emotion === "curious"
      ? 0.03
      : 0.0;

  const poseIn = easeInOutCubic(Math.min(1, timeSec / 0.55));
  const waveAngle = pose === "wave" ? Math.sin(globalTimeSec * 7.2) * 0.34 : 0;

  const leftArmRotZ =
    pose === "wave"
      ? lerp(0.18, 2.05 + waveAngle, poseIn)
      : pose === "presenting"
      ? lerp(0.18, 0.72 + Math.sin(globalTimeSec * 3.0) * 0.08, poseIn)
      : 0.18;
  const leftForearmRotZ =
    pose === "wave"
      ? lerp(0.08, 0.42 + waveAngle * 0.55, poseIn)
      : pose === "presenting"
      ? lerp(0.08, 0.55, poseIn)
      : 0.12;

  const rightArmRotZ =
    pose === "pointing"
      ? lerp(-0.18, -0.82 - Math.sin(globalTimeSec * 2.8) * 0.06, poseIn)
      : pose === "thinking"
      ? lerp(-0.18, -0.58, poseIn)
      : -0.18;
  const rightForearmRotZ =
    pose === "pointing"
      ? lerp(-0.08, -0.4, poseIn)
      : pose === "thinking"
      ? lerp(-0.08, -1.25, poseIn)
      : -0.12;

  const pupilX =
    pose === "presenting" ? 0.05 : pose === "pointing" ? -0.05 : Math.sin(globalTimeSec * 0.9) * 0.02;
  const pupilY = emotion === "curious" ? 0.015 : -0.015;

  return (
    <group position={[position[0], position[1] + breathe, position[2]]} scale={scale}>
      {/* --- TORSO & SLEEK CREWNECK T-SHIRT --- */}
      <group position={[0, -1.96, 0]}>
        <ComicPart
          geometry={resources.torsoGeo}
          toonMat={resources.shirtMat}
          inkMat={resources.thickInkMat}
          stickerMat={resources.stickerMat}
        />
        {/* Crewneck collar rim */}
        <ComicPart
          geometry={resources.collarGeo}
          toonMat={resources.shirtMat}
          inkMat={resources.inkMat}
          stickerMat={resources.stickerMat}
          position={[0, 1.06, 0.06]}
          rotation={[Math.PI * 0.44, 0, 0]}
          withSticker={false}
        />
        {/* Crisp comic shirt creases */}
        <mesh
          geometry={resources.creaseGeo}
          material={resources.blackFlatMat}
          position={[-0.56, 0.34, 0.63]}
          rotation={[0, 0, -0.24]}
          renderOrder={3}
        />
        <mesh
          geometry={resources.creaseGeo}
          material={resources.blackFlatMat}
          position={[0.56, 0.3, 0.62]}
          rotation={[0, 0, 0.28]}
          scale={[0.8, 0.85, 1]}
          renderOrder={3}
        />

        {/* Left Shoulder + Arm (Viewer's Right) */}
        <group position={[1.0, 0.66, -0.02]} rotation={[0.04, 0, leftArmRotZ]}>
          <ComicPart
            geometry={resources.shoulderCapGeo}
            toonMat={resources.shirtMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerMat}
          />
          <ComicPart
            geometry={resources.upperArmGeo}
            toonMat={resources.shirtMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerMat}
            position={[0.08, -0.44, 0.02]}
            rotation={[0, 0, 0.08]}
          />
          <group position={[0.12, -0.88, 0.04]} rotation={[-0.18, 0, leftForearmRotZ]}>
            <ComicPart
              geometry={resources.forearmGeo}
              toonMat={resources.skinMat}
              inkMat={resources.inkMat}
              stickerMat={resources.stickerMat}
              position={[0, -0.34, 0]}
            />
            <ComicPart
              geometry={resources.handGeo}
              toonMat={resources.skinMat}
              inkMat={resources.inkMat}
              stickerMat={resources.stickerMat}
              position={[0, -0.74, 0.03]}
              scale={[0.92, 1.15, 0.7]}
            />
          </group>
        </group>

        {/* Right Shoulder + Arm (Viewer's Left) */}
        <group position={[-1.0, 0.66, -0.02]} rotation={[0.04, 0, rightArmRotZ]}>
          <ComicPart
            geometry={resources.shoulderCapGeo}
            toonMat={resources.shirtMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerMat}
          />
          <ComicPart
            geometry={resources.upperArmGeo}
            toonMat={resources.shirtMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerMat}
            position={[-0.09, -0.44, 0.02]}
            rotation={[0, 0, -0.1]}
          />
          <group position={[-0.14, -0.88, 0.04]} rotation={[-0.18, 0, rightForearmRotZ]}>
            <ComicPart
              geometry={resources.forearmGeo}
              toonMat={resources.skinMat}
              inkMat={resources.inkMat}
              stickerMat={resources.stickerMat}
              position={[0, -0.34, 0]}
            />
            <ComicPart
              geometry={resources.handGeo}
              toonMat={resources.skinMat}
              inkMat={resources.inkMat}
              stickerMat={resources.stickerMat}
              position={[0, -0.74, 0.03]}
              scale={[0.92, 1.15, 0.7]}
            />
          </group>
        </group>
      </group>

      {/* --- NECK --- */}
      <ComicPart
        geometry={resources.neckGeo}
        toonMat={resources.skinMat}
        inkMat={resources.inkMat}
        stickerMat={resources.stickerMat}
        position={[0, -0.72, -0.02]}
      />
      {/* Crisp black cast shadow right under chin */}
      <mesh
        geometry={resources.chinShadowGeo}
        material={resources.blackFlatMat}
        position={[0, -0.5, 0.35]}
        rotation={[0.06, 0, 0]}
        renderOrder={3}
      />

      {/* --- ARTICULATED HEAD --- */}
      <group
        position={[0, 0.36 + headBobY, 0.08]}
        rotation={[headPitchX, headTurnY, headTiltZ]}
      >
        {/* Main sculpted comic head */}
        <ComicPart
          geometry={resources.headGeo}
          toonMat={resources.skinMat}
          inkMat={resources.thickInkMat}
          stickerMat={resources.stickerMat}
        />

        {/* Right Ear (Viewer's Left) with signature BLACK STUD EARRING */}
        <group position={[-0.9, -0.04, 0.02]} rotation={[0, -0.28, 0.14]}>
          <ComicPart
            geometry={resources.earGeo}
            toonMat={resources.skinMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerMat}
            scale={[0.72, 1.2, 0.54]}
          />
          <mesh
            geometry={resources.innerEarGeo}
            material={resources.earCreaseMat}
            position={[-0.01, 0.02, 0.13]}
            scale={[0.74, 1.05, 1]}
            renderOrder={3}
          />
          {showEarring && (
            <ComicPart
              geometry={resources.earringGeo}
              toonMat={resources.blackFlatMat}
              inkMat={resources.inkMat}
              position={[0.0, -0.18, 0.115]}
              withSticker={false}
            />
          )}
        </group>

        {/* Left Ear (Viewer's Right) */}
        <group position={[0.88, -0.04, -0.04]} rotation={[0, 0.3, -0.14]}>
          <ComicPart
            geometry={resources.earGeo}
            toonMat={resources.skinMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerMat}
            scale={[0.72, 1.18, 0.54]}
          />
          <mesh
            geometry={resources.innerEarGeo}
            material={resources.earCreaseMat}
            position={[0.01, 0.02, 0.13]}
            scale={[0.74, 1.05, 1]}
            renderOrder={3}
          />
        </group>

        {/* --- HAIR CROWN (HIGH, CLEARLY ABOVE FOREHEAD & BROWS) --- */}
        <group position={[0, 0.16, -0.12]} rotation={[-0.22, 0, 0]}>
          <ComicPart
            geometry={resources.hairCapGeo}
            toonMat={resources.hairMat}
            inkMat={resources.thickInkMat}
            stickerMat={resources.stickerHairMat}
          />
          <ComicPart
            geometry={resources.hairBackGeo}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerHairMat}
            position={[0, 0.02, -0.04]}
          />
          {/* Hero spiky swept fan matching reference silhouette */}
          <ComicPart
            geometry={resources.spikeMed}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerHairMat}
            position={[-0.58, 0.54, 0.05]}
            rotation={[0.05, 0.1, 0.24]}
          />
          <ComicPart
            geometry={resources.spikeTall}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerHairMat}
            position={[-0.22, 0.72, 0.06]}
            rotation={[0.04, 0.05, -0.22]}
          />
          <ComicPart
            geometry={resources.spikeTall}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerHairMat}
            position={[0.22, 0.68, 0.08]}
            rotation={[0.04, -0.08, -0.58]}
            scale={1.08}
          />
          <ComicPart
            geometry={resources.spikeMed}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerHairMat}
            position={[0.58, 0.46, 0.06]}
            rotation={[0.06, -0.15, -0.95]}
            scale={1.14}
          />
          <ComicPart
            geometry={resources.spikeSmall}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerHairMat}
            position={[0.72, 0.22, 0.08]}
            rotation={[0.04, -0.18, -1.25]}
            scale={1.05}
          />
          {/* Subtle upper forehead jagged hairline tufts */}
          <ComicPart
            geometry={resources.spikeSmall}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerHairMat}
            position={[-0.4, 0.56, 0.6]}
            rotation={[0.35, 0.15, 0.1]}
            scale={[1.1, 0.65, 0.7]}
          />
          <ComicPart
            geometry={resources.spikeSmall}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerHairMat}
            position={[0.08, 0.58, 0.62]}
            rotation={[0.35, -0.08, -0.18]}
            scale={[1.2, 0.6, 0.7]}
          />
          <ComicPart
            geometry={resources.spikeSmall}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            stickerMat={resources.stickerHairMat}
            position={[0.52, 0.44, 0.52]}
            rotation={[0.25, -0.22, -0.68]}
            scale={[1.05, 0.62, 0.7]}
          />
          {/* Sideburns right beside ears */}
          <ComicPart
            geometry={resources.sideburnGeo}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            position={[-0.84, 0.06, 0.24]}
            rotation={[0, -0.4, -0.08]}
            withSticker={false}
          />
          <ComicPart
            geometry={resources.sideburnGeo}
            toonMat={resources.hairMat}
            inkMat={resources.inkMat}
            position={[0.84, 0.04, 0.22]}
            rotation={[0, 0.4, 0.08]}
            withSticker={false}
          />
        </group>

        {/* --- EXPRESSIVE COMIC FACE (CLEARLY ON WARM TAN SKIN) --- */}
        <group position={[0, -0.06, 0.895]}>
          {/* Left Eye (Viewer's Right) */}
          <group position={[0.31, 0.04, 0]} rotation={[0, 0.22, 0]} scale={[1, Math.max(0.08, 1 - blink), 1]}>
            <mesh geometry={resources.eyeBgGeo} material={resources.blackFlatMat} renderOrder={4} />
            <mesh geometry={resources.eyeWhiteGeo} material={resources.scleraMat} position={[0, -0.015, 0.008]} renderOrder={5} />
            <mesh
              geometry={resources.pupilGeo}
              material={resources.blackFlatMat}
              position={[pupilX - 0.01, pupilY, 0.015]}
              renderOrder={6}
            />
            <mesh
              geometry={resources.catchlightGeo}
              material={resources.scleraMat}
              position={[pupilX + 0.032, pupilY + 0.055, 0.022]}
              renderOrder={7}
            />
            <mesh geometry={resources.upperLidGeo} material={resources.blackFlatMat} position={[0, 0.125, 0.025]} rotation={[0, 0, -0.04]} renderOrder={8} />
          </group>

          {/* Right Eye (Viewer's Left) */}
          <group position={[-0.31, 0.04, 0]} rotation={[0, -0.22, 0]} scale={[1, Math.max(0.08, 1 - blink), 1]}>
            <mesh geometry={resources.eyeBgGeo} material={resources.blackFlatMat} renderOrder={4} />
            <mesh geometry={resources.eyeWhiteGeo} material={resources.scleraMat} position={[0, -0.015, 0.008]} renderOrder={5} />
            <mesh
              geometry={resources.pupilGeo}
              material={resources.blackFlatMat}
              position={[pupilX - 0.01, pupilY, 0.015]}
              renderOrder={6}
            />
            <mesh
              geometry={resources.catchlightGeo}
              material={resources.scleraMat}
              position={[pupilX + 0.032, pupilY + 0.055, 0.022]}
              renderOrder={7}
            />
            <mesh geometry={resources.upperLidGeo} material={resources.blackFlatMat} position={[0, 0.125, 0.025]} rotation={[0, 0, 0.04]} renderOrder={8} />
          </group>

          {/* Thick Angled Comic Eyebrows */}
          <mesh
            geometry={resources.browGeo}
            material={resources.blackFlatMat}
            position={[-0.32, 0.33 + browLift, 0.035]}
            rotation={[0, -0.22, -browTilt]}
            renderOrder={8}
          />
          <mesh
            geometry={resources.browGeo}
            material={resources.blackFlatMat}
            position={[0.32, 0.33 + browLift + (emotion === "curious" ? 0.055 : 0), 0.035]}
            rotation={[0, 0.22, browTilt]}
            renderOrder={8}
          />

          {/* Sharp Comic Nose Bridge */}
          <mesh
            geometry={resources.noseGeo}
            material={resources.blackFlatMat}
            position={[0.04, -0.18, 0.075]}
            rotation={[0, 0.14, 0]}
            renderOrder={6}
          />

          {/* Audio-Amplitude Lip-Sync Mouth */}
          <group position={[0.01, -0.49, 0.025]}>
            {mouthOpen < 0.15 ? (
              <mesh
                geometry={resources.mouthClosedGeo}
                material={resources.blackFlatMat}
                rotation={[0, 0, emotion === "happy" ? 0.06 : -0.02]}
                renderOrder={6}
              />
            ) : (
              <group scale={[0.9 + mouthOpen * 0.24, 0.55 + mouthOpen * 0.85, 1]}>
                <mesh
                  geometry={resources.mouthOpenGeo}
                  material={resources.blackFlatMat}
                  scale={[1.18, 1.24, 1]}
                  renderOrder={5}
                />
                <mesh
                  geometry={resources.mouthOpenGeo}
                  material={resources.mouthInMat}
                  position={[0, 0, 0.008]}
                  renderOrder={6}
                />
                <mesh
                  geometry={resources.mouthTeethGeo}
                  material={resources.scleraMat}
                  position={[0, 0.048, 0.014]}
                  renderOrder={7}
                />
                {mouthOpen > 0.5 && (
                  <mesh
                    geometry={resources.mouthTongueGeo}
                    material={resources.tongueMat}
                    position={[0, -0.068, 0.014]}
                    renderOrder={7}
                  />
                )}
              </group>
            )}
          </group>
        </group>
      </group>
    </group>
  );
};
