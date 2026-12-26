import React, { useMemo } from "react";
import * as THREE from "three";
import type { ActorMood, ActorPose } from "../schema/cinemaManifest";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "../materials/toonMaterials";
import { getBlinkAmount, quantizeMouthOpen } from "../../../shared/easing";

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
  glasses?: boolean;
  earring?: boolean;
  mood: ActorMood;
  pose: ActorPose;
  timeSec: number;
  lipSyncAmp: number;
  isTalking?: boolean;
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

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rr = Math.min(r, hw, hh);
  s.moveTo(-hw + rr, -hh);
  s.lineTo(hw - rr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  s.lineTo(hw, hh - rr);
  s.quadraticCurveTo(hw, hh, hw - rr, hh);
  s.lineTo(-hw + rr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  s.lineTo(-hw, -hh + rr);
  s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  return s;
}

function makeHairLock(w: number, h: number, depth: number, curve: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.5, 0);
  s.quadraticCurveTo(-w * 0.16, h * 0.55, curve, h);
  s.quadraticCurveTo(w * 0.25, h * 0.45, w * 0.5, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.22,
    bevelSize: w * 0.08,
    bevelSegments: 2,
  });
  g.center();
  g.translate(0, h * 0.36, 0);
  g.computeVertexNormals();
  return ensureSmoothNormals(g);
}

/**
 * High-detail articulated cel-shaded humanoid 3D character rig:
 * - Sculpted angular comic/anime head, ear helix, 3D nose wedge, hard chin shadow
 * - Two-segment articulated arms (shoulder -> upper arm -> elbow -> forearm -> wrist -> sculpted hand + thumb)
 * - Layered tapered torso with collar/trim, baker apron pocket+straps, optional glasses & stud earring
 * - Multi-lock ExtrudeGeometry hairstyles (spiky / bob+bun / swept quiff)
 * - Dual-catchlight expressive eyes, tapered eyebrows, cheek blush, rounded mouth w/ teeth & tongue
 * - Secondary motion: breathing, weight sway, conversational hand gestures, speaking head nods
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
  glasses = false,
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
    // 1. Sculpted humanoid anime/comic head (crisp jawline + soft cheeks + fuller cranium)
    const headGeo = new THREE.SphereGeometry(0.41, 32, 24);
    const hp = headGeo.getAttribute("position");
    for (let i = 0; i < hp.count; i++) {
      let x = hp.getX(i);
      let y = hp.getY(i);
      let z = hp.getZ(i);
      if (y < 0.04) {
        const t = Math.min(1, (-y + 0.04) / 0.45);
        x *= 1 - t * 0.42;
        z *= 1 - t * 0.16;
        if (z > 0) z += t * 0.06;
        y -= t * 0.08;
      } else {
        x *= 0.98;
      }
      if (z > 0.15 && y > -0.18 && y < 0.18) {
        z *= 0.96;
      }
      hp.setXYZ(i, x, y, z);
    }
    headGeo.computeVertexNormals();
    ensureSmoothNormals(headGeo);

    // 2. Neck + chin cast shadow wedge
    const neckGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.115, 0.155, 0.34, 18));
    const chinShadowShape = new THREE.Shape();
    chinShadowShape.moveTo(-0.15, 0.05);
    chinShadowShape.quadraticCurveTo(0, -0.09, 0.15, 0.05);
    chinShadowShape.lineTo(0.12, -0.11);
    chinShadowShape.quadraticCurveTo(0, -0.17, -0.12, -0.11);
    chinShadowShape.closePath();
    const chinShadowGeo = new THREE.ShapeGeometry(chinShadowShape);

    // 3. Sculpted tapered humanoid torso (shoulders -> chest -> waist)
    const torsoGeo = new THREE.CylinderGeometry(0.39, 0.31, 0.92, 28, 8);
    const tp = torsoGeo.getAttribute("position");
    for (let i = 0; i < tp.count; i++) {
      let x = tp.getX(i);
      let y = tp.getY(i);
      let z = tp.getZ(i);
      const ny = (y + 0.46) / 0.92; // 0 bottom .. 1 top
      const widthCurve = 0.88 + 0.3 * Math.sin(ny * Math.PI * 0.72);
      x *= widthCurve * 1.15;
      z *= 0.56 + 0.12 * Math.sin(ny * Math.PI);
      if (ny > 0.82) {
        // gentle sloped shoulders
        y -= Math.pow(Math.abs(x) / 0.56, 2) * 0.11;
      }
      tp.setXYZ(i, x, y, z);
    }
    torsoGeo.computeVertexNormals();
    ensureSmoothNormals(torsoGeo);

    const collarGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.17, 0.036, 10, 24));
    const lapelGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.1, 0.34, 0.04));
    const hipsGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.34, 20, 14));
    hipsGeo.scale(1.06, 0.55, 0.65);

    // Baker apron with front pocket & rounded bib
    const apronBibGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(0.46, 0.44, 0.06), { depth: 0.045, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 })
    );
    apronBibGeo.center();
    const apronSkirtGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(0.62, 0.38, 0.05), { depth: 0.045, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 })
    );
    apronSkirtGeo.center();
    const apronPocketGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.28, 0.14, 0.03));
    const apronStrapGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.032, 0.24, 6, 10));
    const hairClipGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.025, 0.11, 4, 8));

    // 4. Articulated legs + shoes
    const thighGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.125, 0.42, 8, 14));
    const shinGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.1, 0.4, 8, 14));
    const shoeGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.11, 14, 10));
    shoeGeo.scale(0.95, 0.65, 1.5);

    // 5. Two-segment articulated arms + sculpted hands with thumb
    const shoulderGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.135, 16, 14));
    const upperArmGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.095, 0.32, 8, 14));
    const sleeveCuffGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.105, 0.022, 8, 16));
    const forearmGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.082, 0.3, 8, 14));
    const palmGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(0.12, 0.14, 0.045), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.01, bevelSegments: 2 })
    );
    palmGeo.center();
    const fingerGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.02, 0.06, 4, 8));
    const thumbGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.022, 0.052, 4, 8));

    // 6. Detailed ears + stud earring + 3D nose wedge
    const earGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.095, 16, 12));
    const earInnerGeo = new THREE.CircleGeometry(0.046, 12);
    const earringGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.03, 10, 10));
    const noseShape = new THREE.Shape();
    noseShape.moveTo(0, 0.06);
    noseShape.lineTo(0.042, -0.035);
    noseShape.lineTo(-0.012, -0.055);
    noseShape.lineTo(0.01, -0.03);
    noseShape.closePath();
    const noseGeo = new THREE.ShapeGeometry(noseShape);

    // 7. Layered ExtrudeGeometry Hair Styles
    const hairCapGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.445, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.48));
    const hairBackGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.44, 24, 16, Math.PI * 0.52, Math.PI * 1.96, 0.08, Math.PI * 0.56));
    const spikeTall = makeHairLock(0.24, 0.42, 0.14, 0.12);
    const spikeMed = makeHairLock(0.2, 0.32, 0.12, 0.08);
    const sideBang = makeHairLock(0.22, 0.28, 0.09, -0.07);
    const bobCurtain = makeHairLock(0.26, 0.56, 0.18, -0.06);
    const bobSideShape = new THREE.Shape();
    bobSideShape.moveTo(-0.08, 0.28);
    bobSideShape.quadraticCurveTo(0.08, 0.31, 0.14, 0.16);
    bobSideShape.quadraticCurveTo(0.18, -0.08, 0.12, -0.34);
    bobSideShape.quadraticCurveTo(0.02, -0.39, -0.06, -0.3);
    bobSideShape.quadraticCurveTo(-0.14, -0.06, -0.08, 0.28);
    bobSideShape.closePath();
    const bobSideGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(bobSideShape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.028,
        bevelSegments: 3,
      })
    );
    bobSideGeo.center();
    const bobBangShape = new THREE.Shape();
    bobBangShape.moveTo(-0.14, 0.09);
    bobBangShape.quadraticCurveTo(0.0, 0.14, 0.14, 0.07);
    bobBangShape.quadraticCurveTo(0.12, -0.07, 0.01, -0.14);
    bobBangShape.quadraticCurveTo(-0.08, -0.05, -0.14, 0.09);
    bobBangShape.closePath();
    const bobBangGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(bobBangShape, {
        depth: 0.075,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.014,
        bevelSegments: 2,
      })
    );
    bobBangGeo.center();
    const bunGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.185, 18, 14));
    const scrunchieGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.13, 0.038, 10, 18));
    const quiffLock = makeHairLock(0.32, 0.34, 0.18, 0.14);

    // 8. Expressive rounded anime/comic eyes + glasses + blush + multi-state mouth
    const eyeBgGeo = new THREE.ShapeGeometry(makeRoundedRectShape(0.175, 0.135, 0.038));
    const eyeWhiteGeo = new THREE.ShapeGeometry(makeRoundedRectShape(0.145, 0.105, 0.03));
    const pupilGeo = new THREE.ShapeGeometry(makeRoundedRectShape(0.076, 0.094, 0.034));
    const irisRingGeo = new THREE.ShapeGeometry(makeRoundedRectShape(0.086, 0.102, 0.036));
    const upperLashGeo = new THREE.ShapeGeometry(makeRoundedRectShape(0.19, 0.036, 0.012));
    const glintLgGeo = new THREE.CircleGeometry(0.016, 10);
    const glintSmGeo = new THREE.CircleGeometry(0.008, 8);
    const browGeo = new THREE.ShapeGeometry(makeRoundedRectShape(0.195, 0.048, 0.016));
    const blushGeo = new THREE.CircleGeometry(0.048, 12);
    const glassFrameGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.105, 0.014, 8, 20));
    const glassBridgeGeo = new THREE.BoxGeometry(0.085, 0.016, 0.014);

    const mouthClosedGeo = new THREE.ShapeGeometry(makeRoundedRectShape(0.155, 0.022, 0.01));
    const mouthOpenGeo = new THREE.ShapeGeometry(makeRoundedRectShape(0.145, 0.09, 0.034));
    const teethGeo = new THREE.ShapeGeometry(makeRoundedRectShape(0.11, 0.024, 0.008));
    const tongueGeo = new THREE.CircleGeometry(0.036, 12, 0, Math.PI);
    const smileArcGeo = new THREE.TorusGeometry(0.068, 0.014, 8, 16, Math.PI);

    // Materials
    const skinMat = createComicToonMaterial({
      color: skinBase,
      shadowColor: skinShadow,
      deepShadowColor: "#8A4322",
      lightDir: [0.5, 0.78, 0.72],
      shadowThreshold: 0.12,
    });
    const hairMat = createComicToonMaterial({
      color: hairColor,
      shadowColor: "#110D0C",
      deepShadowColor: "#080606",
      rimColor: "#46352C",
      rimStrength: 0.9,
      rimThreshold: 0.56,
    });
    const shirtMat = createComicToonMaterial({
      color: shirtColor,
      shadowColor: shirtHighlight,
      deepShadowColor: "#0F0E0E",
      lightDir: [0.45, 0.8, 0.6],
      shadowThreshold: -0.05,
    });
    const apronShadowFixed = createComicToonMaterial({
      color: apronColor ?? "#F6EFE4",
      shadowColor: "#D8C9B5",
      deepShadowColor: "#B09E86",
    });
    const pantsMat = createComicToonMaterial({ color: "#2D333D", shadowColor: "#1E222A", deepShadowColor: "#111419" });
    const shoeMat = createComicToonMaterial({ color: "#3A312C", shadowColor: "#241E1A", deepShadowColor: "#14100E" });
    const accentMat = createComicToonMaterial({ color: "#D97E3E", shadowColor: "#A85622", deepShadowColor: "#703610" });

    const inkMat = createInkOutlineMaterial(inkColor, 0.017, 0);
    const stickerMat = createInkOutlineMaterial(stickerColor, 0.044, 0.002, THREE.BackSide);
    const blackMat = new THREE.MeshBasicMaterial({ color: inkColor });
    const whiteMat = new THREE.MeshBasicMaterial({ color: "#F7F1E7" });
    const irisMat = new THREE.MeshBasicMaterial({ color: "#3B2820" });
    const mouthInMat = new THREE.MeshBasicMaterial({ color: "#421412" });
    const tongueMat = new THREE.MeshBasicMaterial({ color: "#D96A5B" });
    const blushMat = new THREE.MeshBasicMaterial({ color: "#E87A6B", transparent: true, opacity: 0.45 });
    const earInnerMat = new THREE.MeshBasicMaterial({ color: skinShadow });

    return {
      headGeo, neckGeo, chinShadowGeo, torsoGeo, collarGeo, lapelGeo, hipsGeo,
      apronBibGeo, apronSkirtGeo, apronPocketGeo, apronStrapGeo, hairClipGeo,
      thighGeo, shinGeo, shoeGeo,
      shoulderGeo, upperArmGeo, sleeveCuffGeo, forearmGeo, palmGeo, fingerGeo, thumbGeo,
      earGeo, earInnerGeo, earringGeo, noseGeo,
      hairCapGeo, hairBackGeo, spikeTall, spikeMed, sideBang, bobCurtain, bobSideGeo, bobBangGeo, bunGeo, scrunchieGeo, quiffLock,
      eyeBgGeo, eyeWhiteGeo, pupilGeo, irisRingGeo, upperLashGeo, glintLgGeo, glintSmGeo, browGeo, blushGeo,
      glassFrameGeo, glassBridgeGeo,
      mouthClosedGeo, mouthOpenGeo, teethGeo, tongueGeo, smileArcGeo,
      skinMat, hairMat, shirtMat, apronMat: apronShadowFixed, pantsMat, shoeMat, accentMat,
      inkMat, stickerMat, blackMat, whiteMat, irisMat, mouthInMat, tongueMat, blushMat, earInnerMat,
    };
  }, [skinBase, skinShadow, hairColor, shirtColor, shirtHighlight, apronColor, inkColor, stickerColor]);

  // --- Rich continuous secondary animation ---
  const breathe = Math.sin(timeSec * 2.2 + seed * 1.7) * 0.018;
  const swayZ = Math.sin(timeSec * 1.05 + seed * 2.1) * 0.025;
  const talkEnergy = Math.min(1, lipSyncAmp * 1.2);
  const speakNod = talkEnergy * 0.045 * Math.sin(timeSec * 13.5);
  const blink = getBlinkAmount(timeSec + seed * 1.3, 3.1 + (seed % 2) * 0.45);
  const mouthOpen = quantizeMouthOpen(lipSyncAmp);
  const isStanding = pose === "walk-in" || pose === "present-laptop" || pose === "face-camera";
  const walkSwing = pose === "walk-in" ? Math.sin(timeSec * 8.5) * 0.4 : 0;

  // Expressive head angles
  const headPitch =
    (pose === "seated-phone"
      ? 0.22
      : pose === "head-grab"
      ? 0.28 + Math.sin(timeSec * 5.2) * 0.055
      : mood === "tired"
      ? 0.14
      : mood === "surprised"
      ? -0.06
      : 0.0) + speakNod;
  const headYaw =
    Math.sin(timeSec * 0.9 + seed) * 0.06 +
    (pose === "head-grab" ? Math.sin(timeSec * 7.2) * 0.08 : 0);

  const browTilt =
    mood === "worried" || mood === "tired"
      ? -0.2
      : mood === "happy" || mood === "surprised"
      ? -0.07
      : mood === "confident"
      ? 0.13
      : 0.05;
  const browLift = mood === "surprised" ? 0.046 : mood === "happy" ? 0.022 : 0;

  // Articulated 2-segment arm & elbow angles
  const gest = talkEnergy * Math.sin(timeSec * 5.5) * 0.12;
  const lShoulder: [number, number, number] =
    pose === "head-grab"
      ? [-2.05, -0.35, -0.2]
      : pose === "seated-phone"
      ? [-0.72, 0.28, 0.22]
      : pose === "present-laptop"
      ? [-0.88, 0.2, 0.28 + gest]
      : pose === "walk-in"
      ? [-0.68, 0.12, 0.14]
      : pose === "face-camera"
      ? [-0.42, 0.22, 0.24 + gest * 0.8]
      : [-0.25 + walkSwing * 0.4, 0, 0.16];
  const lElbow: [number, number, number] =
    pose === "head-grab"
      ? [-1.15, 0, -0.2]
      : pose === "seated-phone"
      ? [-0.65, 0, 0]
      : pose === "present-laptop"
      ? [-0.42, 0, -0.15]
      : pose === "face-camera"
      ? [-0.72, 0, -0.12]
      : [-0.35, 0, 0];

  const rShoulder: [number, number, number] =
    pose === "head-grab"
      ? [-2.05, 0.35, 0.2]
      : pose === "seated-sip"
      ? [-1.05 + Math.sin(timeSec * 2.1) * 0.14, -0.28, -0.18]
      : pose === "seated-phone"
      ? [-0.68, -0.24, -0.18]
      : pose === "present-laptop"
      ? [-0.88, -0.2, -0.28 - gest]
      : pose === "walk-in"
      ? [-0.68, -0.12, -0.14]
      : pose === "face-camera"
      ? [-0.48, -0.2, -0.22 - gest]
      : [-0.25 - walkSwing * 0.4, 0, -0.16];
  const rElbow: [number, number, number] =
    pose === "head-grab"
      ? [-1.15, 0, 0.2]
      : pose === "seated-sip"
      ? [-0.85, 0, 0.12]
      : pose === "seated-phone"
      ? [-0.58, 0, 0]
      : pose === "present-laptop"
      ? [-0.42, 0, 0.15]
      : pose === "face-camera"
      ? [-0.62, 0, 0.1]
      : [-0.35, 0, 0];

  const renderHand = (side: -1 | 1) => (
    <group position={[0, -0.26, 0.01]}>
      <ToonPart geometry={res.palmGeo} mat={res.skinMat} inkMat={res.inkMat} />
      {[-0.036, 0, 0.036].map((fx, i) => (
        <ToonPart
          key={i}
          geometry={res.fingerGeo}
          mat={res.skinMat}
          inkMat={res.inkMat}
          position={[fx, -0.09, 0.012]}
          rotation={[0.28, 0, 0]}
        />
      ))}
      <ToonPart
        geometry={res.thumbGeo}
        mat={res.skinMat}
        inkMat={res.inkMat}
        position={[side * 0.068, -0.02, 0.025]}
        rotation={[0.1, 0, -side * 0.62]}
      />
    </group>
  );

  const torsoY = isStanding ? 1.06 + breathe : 0.94 + breathe;

  return (
    <group position={position} rotation={[0, rotationY, swayZ]} scale={scale}>
      {/* Hips & Legs */}
      <ToonPart geometry={res.hipsGeo} mat={res.pantsMat} inkMat={res.inkMat} position={[0, isStanding ? 0.58 : 0.48, 0]} />
      {isStanding ? (
        <group position={[0, 0.56, 0]}>
          {[-0.16, 0.16].map((lx, i) => (
            <group key={i} position={[lx, 0, 0]} rotation={[i === 0 ? walkSwing : -walkSwing, 0, 0]}>
              <ToonPart geometry={res.thighGeo} mat={res.pantsMat} inkMat={res.inkMat} position={[0, -0.2, 0]} />
              <group position={[0, -0.44, 0]} rotation={[Math.max(0, (i === 0 ? -walkSwing : walkSwing) * 0.35), 0, 0]}>
                <ToonPart geometry={res.shinGeo} mat={res.pantsMat} inkMat={res.inkMat} position={[0, -0.2, 0]} />
                <ToonPart geometry={res.shoeGeo} mat={res.shoeMat} inkMat={res.inkMat} position={[0, -0.44, 0.07]} />
              </group>
            </group>
          ))}
        </group>
      ) : (
        <group position={[0, 0.48, 0.16]}>
          {[-0.17, 0.17].map((lx, i) => (
            <group key={i} position={[lx, 0, 0]}>
              <ToonPart geometry={res.thighGeo} mat={res.pantsMat} inkMat={res.inkMat} rotation={[Math.PI * 0.48, 0, 0]} position={[0, 0, 0.12]} />
              <ToonPart geometry={res.shinGeo} mat={res.pantsMat} inkMat={res.inkMat} position={[0, -0.22, 0.36]} />
              <ToonPart geometry={res.shoeGeo} mat={res.shoeMat} inkMat={res.inkMat} position={[0, -0.44, 0.44]} />
            </group>
          ))}
        </group>
      )}

      {/* Tapered Torso & Clothing */}
      <group position={[0, torsoY, 0]}>
        <ToonPart geometry={res.torsoGeo} mat={res.shirtMat} inkMat={res.inkMat} stickerMat={res.stickerMat} sticker={showSticker} />
        <ToonPart geometry={res.collarGeo} mat={res.shirtMat} inkMat={res.inkMat} position={[0, 0.42, 0.02]} rotation={[Math.PI * 0.46, 0, 0]} />

        {/* Stylish lapel trim for Aap (Web Designer) */}
        {hairStyle === "swept" && (
          <>
            <ToonPart geometry={res.lapelGeo} mat={res.apronMat} inkMat={res.inkMat} position={[-0.12, 0.24, 0.23]} rotation={[0, 0, 0.28]} />
            <ToonPart geometry={res.lapelGeo} mat={res.apronMat} inkMat={res.inkMat} position={[0.12, 0.24, 0.23]} rotation={[0, 0, -0.28]} />
          </>
        )}

        {/* Home Baker Apron with pocket & straps for Behen */}
        {apronColor && (
          <group position={[0, -0.02, 0.25]}>
            <ToonPart geometry={res.apronBibGeo} mat={res.apronMat} inkMat={res.inkMat} position={[0, 0.14, 0]} />
            <ToonPart geometry={res.apronSkirtGeo} mat={res.apronMat} inkMat={res.inkMat} position={[0, -0.22, 0.01]} />
            <ToonPart geometry={res.apronPocketGeo} mat={res.accentMat} inkMat={res.inkMat} position={[0, -0.18, 0.048]} />
            <ToonPart geometry={res.apronStrapGeo} mat={res.apronMat} inkMat={res.inkMat} position={[-0.17, 0.39, -0.03]} />
            <ToonPart geometry={res.apronStrapGeo} mat={res.apronMat} inkMat={res.inkMat} position={[0.17, 0.39, -0.03]} />
          </group>
        )}

        {/* Left Articulated Arm */}
        <group position={[-0.43, 0.28, 0]} rotation={lShoulder}>
          <ToonPart geometry={res.shoulderGeo} mat={res.shirtMat} inkMat={res.inkMat} scale={0.86} />
          <ToonPart geometry={res.upperArmGeo} mat={res.shirtMat} inkMat={res.inkMat} position={[0, -0.18, 0]} />
          <ToonPart geometry={res.sleeveCuffGeo} mat={res.shirtMat} inkMat={res.inkMat} position={[0, -0.32, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <group position={[0, -0.36, 0]} rotation={lElbow}>
            <ToonPart geometry={res.forearmGeo} mat={res.skinMat} inkMat={res.inkMat} position={[0, -0.14, 0]} />
            {renderHand(-1)}
          </group>
        </group>

        {/* Right Articulated Arm */}
        <group position={[0.43, 0.28, 0]} rotation={rShoulder}>
          <ToonPart geometry={res.shoulderGeo} mat={res.shirtMat} inkMat={res.inkMat} scale={0.86} />
          <ToonPart geometry={res.upperArmGeo} mat={res.shirtMat} inkMat={res.inkMat} position={[0, -0.18, 0]} />
          <ToonPart geometry={res.sleeveCuffGeo} mat={res.shirtMat} inkMat={res.inkMat} position={[0, -0.32, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <group position={[0, -0.36, 0]} rotation={rElbow}>
            <ToonPart geometry={res.forearmGeo} mat={res.skinMat} inkMat={res.inkMat} position={[0, -0.14, 0]} />
            {renderHand(1)}
          </group>
        </group>

        {/* Neck + Chin Cast Shadow */}
        <ToonPart geometry={res.neckGeo} mat={res.skinMat} inkMat={res.inkMat} position={[0, 0.56, 0]} />
        <mesh geometry={res.chinShadowGeo} material={res.blackMat} position={[0, 0.65, 0.145]} renderOrder={3} />

        {/* Articulated Head */}
        <group position={[0, 0.94, 0.02]} rotation={[headPitch, headYaw, Math.sin(timeSec * 1.1 + seed) * 0.03]}>
          <ToonPart geometry={res.headGeo} mat={res.skinMat} inkMat={res.inkMat} stickerMat={res.stickerMat} sticker={showSticker} />

          {/* Detailed Ears + optional earring */}
          <group position={[-0.4, -0.02, -0.01]} rotation={[0, -0.22, 0.1]}>
            <ToonPart geometry={res.earGeo} mat={res.skinMat} inkMat={res.inkMat} scale={[0.62, 1.08, 0.48]} />
            <mesh geometry={res.earInnerGeo} material={res.earInnerMat} position={[0, 0, 0.048]} renderOrder={3} />
            {earring && <mesh geometry={res.earringGeo} material={res.blackMat} position={[0, -0.075, 0.045]} renderOrder={4} />}
          </group>
          <group position={[0.4, -0.02, -0.01]} rotation={[0, 0.22, -0.1]}>
            <ToonPart geometry={res.earGeo} mat={res.skinMat} inkMat={res.inkMat} scale={[0.62, 1.08, 0.48]} />
            <mesh geometry={res.earInnerGeo} material={res.earInnerMat} position={[0, 0, 0.048]} renderOrder={3} />
          </group>

          {/* Layered ExtrudeGeometry Hair Styles */}
          <group position={[0, 0.09, -0.06]} rotation={[-0.2, 0, 0]}>
            <ToonPart geometry={res.hairCapGeo} mat={res.hairMat} inkMat={res.inkMat} stickerMat={res.stickerMat} sticker={showSticker} />
            <ToonPart geometry={res.hairBackGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0, 0, -0.02]} />

            {hairStyle === "spiky" && (
              <>
                <ToonPart geometry={res.spikeMed} mat={res.hairMat} inkMat={res.inkMat} position={[-0.24, 0.34, 0.04]} rotation={[0.05, 0.1, 0.28]} />
                <ToonPart geometry={res.spikeTall} mat={res.hairMat} inkMat={res.inkMat} position={[-0.06, 0.42, 0.06]} rotation={[0.04, 0, -0.18]} />
                <ToonPart geometry={res.spikeTall} mat={res.hairMat} inkMat={res.inkMat} position={[0.16, 0.38, 0.06]} rotation={[0.04, -0.1, -0.56]} />
                <ToonPart geometry={res.spikeMed} mat={res.hairMat} inkMat={res.inkMat} position={[0.32, 0.24, 0.06]} rotation={[0.06, -0.15, -0.96]} />
              </>
            )}

            {hairStyle === "bob" && (
              <>
                <ToonPart geometry={res.bobSideGeo} mat={res.hairMat} inkMat={res.inkMat} position={[-0.35, -0.04, 0.04]} rotation={[0.06, Math.PI + 0.2, 0.06]} />
                <ToonPart geometry={res.bobSideGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0.35, -0.04, 0.04]} rotation={[0.06, -0.2, -0.06]} />
                {/* Sleek downward-swept curtain bangs tucked smoothly along forehead */}
                <ToonPart geometry={res.bobBangGeo} mat={res.hairMat} inkMat={res.inkMat} position={[-0.17, 0.16, 0.3]} rotation={[-0.26, -0.34, -0.22]} scale={[0.92, 0.72, 0.75]} />
                <ToonPart geometry={res.bobBangGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0.17, 0.16, 0.3]} rotation={[-0.26, 0.34, 0.22]} scale={[0.92, 0.72, 0.75]} />
                <ToonPart geometry={res.bunGeo} mat={res.hairMat} inkMat={res.inkMat} position={[0, 0.22, -0.42]} />
                <ToonPart geometry={res.scrunchieGeo} mat={res.accentMat} inkMat={res.inkMat} position={[0, 0.2, -0.32]} rotation={[0.3, 0, 0]} />
                <ToonPart geometry={res.hairClipGeo} mat={res.accentMat} inkMat={res.inkMat} position={[-0.24, 0.17, 0.325]} rotation={[0.12, -0.3, 1.1]} scale={0.88} />
              </>
            )}

            {hairStyle === "swept" && (
              <>
                <ToonPart geometry={res.quiffLock} mat={res.hairMat} inkMat={res.inkMat} position={[-0.08, 0.34, 0.2]} rotation={[0.25, 0.1, -0.25]} />
                <ToonPart geometry={res.quiffLock} mat={res.hairMat} inkMat={res.inkMat} position={[0.14, 0.36, 0.14]} rotation={[0.18, -0.12, -0.52]} scale={0.95} />
              </>
            )}
          </group>

          {/* Expressive Comic Face (mathematically curved to headGeo r=0.41, z*0.96) */}
          <group position={[0, -0.02, 0.386]}>
            {/* Eyes with dual catchlights & thick upper lashes */}
            {[-0.14, 0.14].map((ex, i) => (
              <group
                key={i}
                position={[ex, 0.032, 0]}
                rotation={[0, i === 0 ? -0.34 : 0.34, 0]}
                scale={[1, Math.max(0.08, 1 - blink), 1]}
              >
                <mesh geometry={res.eyeBgGeo} material={res.blackMat} renderOrder={4} />
                <mesh geometry={res.eyeWhiteGeo} material={res.whiteMat} position={[0, -0.005, 0.005]} renderOrder={5} />
                <mesh geometry={res.irisRingGeo} material={res.irisMat} position={[0, -0.008, 0.008]} renderOrder={6} />
                <mesh geometry={res.pupilGeo} material={res.blackMat} position={[0, -0.01, 0.011]} renderOrder={7} />
                <mesh geometry={res.glintLgGeo} material={res.whiteMat} position={[0.02, 0.025, 0.015]} renderOrder={8} />
                <mesh geometry={res.glintSmGeo} material={res.whiteMat} position={[-0.022, -0.024, 0.015]} renderOrder={8} />
                <mesh geometry={res.upperLashGeo} material={res.blackMat} position={[0, 0.06, 0.016]} rotation={[0, 0, i === 0 ? 0.04 : -0.04]} renderOrder={8} />
              </group>
            ))}

            {/* Optional designer comic glasses for Aap */}
            {glasses && (
              <group position={[0, 0.032, 0.026]}>
                <mesh geometry={res.glassFrameGeo} material={res.blackMat} position={[-0.14, 0, -0.006]} rotation={[0, -0.26, 0]} renderOrder={9} />
                <mesh geometry={res.glassFrameGeo} material={res.blackMat} position={[0.14, 0, -0.006]} rotation={[0, 0.26, 0]} renderOrder={9} />
                <mesh geometry={res.glassBridgeGeo} material={res.blackMat} position={[0, 0.01, 0.014]} renderOrder={9} />
              </group>
            )}

            {/* Subtle warm cheek blush when happy/surprised */}
            {(mood === "happy" || mood === "surprised") && hairStyle === "bob" && (
              <>
                <mesh geometry={res.blushGeo} material={res.blushMat} position={[-0.2, -0.055, -0.028]} rotation={[0, -0.45, 0]} renderOrder={4} />
                <mesh geometry={res.blushGeo} material={res.blushMat} position={[0.2, -0.055, -0.028]} rotation={[0, 0.45, 0]} renderOrder={4} />
              </>
            )}

            {/* Tapered Expressive Eyebrows */}
            <mesh geometry={res.browGeo} material={res.blackMat} position={[-0.142, 0.145 + browLift, 0.012]} rotation={[0, -0.28, -browTilt]} renderOrder={9} />
            <mesh geometry={res.browGeo} material={res.blackMat} position={[0.142, 0.145 + browLift, 0.012]} rotation={[0, 0.28, browTilt]} renderOrder={9} />

            {/* 3D Comic Nose Wedge */}
            <mesh geometry={res.noseGeo} material={res.blackMat} position={[0.012, -0.06, 0.028]} renderOrder={7} />

            {/* Multi-state Rounded Lip-Sync Mouth */}
            <group position={[0, -0.175, 0.012]}>
              {mouthOpen > 0.15 ? (
                <group scale={[0.92 + mouthOpen * 0.22, 0.62 + mouthOpen * 0.72, 1]}>
                  <mesh geometry={res.mouthOpenGeo} material={res.blackMat} scale={[1.18, 1.24, 1]} renderOrder={5} />
                  <mesh geometry={res.mouthOpenGeo} material={res.mouthInMat} position={[0, 0, 0.004]} renderOrder={6} />
                  <mesh geometry={res.teethGeo} material={res.whiteMat} position={[0, 0.025, 0.008]} renderOrder={7} />
                  {mouthOpen > 0.48 && (
                    <mesh geometry={res.tongueGeo} material={res.tongueMat} position={[0, -0.032, 0.008]} renderOrder={7} />
                  )}
                </group>
              ) : mood === "happy" || mood === "confident" ? (
                <mesh geometry={res.smileArcGeo} material={res.blackMat} rotation={[0, 0, Math.PI]} position={[0, 0.028, 0.006]} renderOrder={6} />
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
