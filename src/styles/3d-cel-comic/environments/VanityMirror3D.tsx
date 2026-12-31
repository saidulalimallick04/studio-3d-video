import React, { useMemo } from "react";
import * as THREE from "three";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "../materials/toonMaterials";
import { clamp01, easeOutBack, lerp } from "../../../shared/easing";

export interface VanityMirrorProps {
  timeSec: number;
  beatProgress: number;
  lightMood: number;
  mirrorHaze: number;
  stickerCount: number;
  reelScroll: number;
  phoneLocked: boolean;
  wipeProgress: number;
  /** True when camera sits inside the mirror alcove looking back at real Meera */
  isMirrorPov: boolean;
}

const COMPARISON_STICKERS = [
  { text: "Too simple", pos: [-0.22, 0.34] as [number, number], rot: -0.07, tint: "#FCE8E6", border: "#C44E49" },
  { text: "Not enough", pos: [0.22, 0.25] as [number, number], rot: 0.06, tint: "#E9ECF7", border: "#4D62A0" },
  { text: "Why not you?", pos: [-0.21, -0.22] as [number, number], rot: 0.06, tint: "#F7EFE2", border: "#A87439" },
  { text: "Filter needed?", pos: [0.21, -0.31] as [number, number], rot: -0.06, tint: "#F3E8F5", border: "#8B5A96" },
];

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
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

function makeCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const InkBox: React.FC<{
  size: [number, number, number];
  position: [number, number, number];
  rotation?: [number, number, number];
  mat: THREE.Material;
  inkMat: THREE.Material;
}> = ({ size, position, rotation = [0, 0, 0], mat, inkMat }) => {
  const geo = useMemo(() => ensureSmoothNormals(new THREE.BoxGeometry(...size)), [size[0], size[1], size[2]]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} material={inkMat} renderOrder={0} />
      <mesh geometry={geo} material={mat} renderOrder={2} />
    </group>
  );
};

/**
 * Cozy sunlit bedroom vanity 3D environment for Day 2 ("Borrowed Mirror").
 * - Real ExtrudeGeometry cutout mirror wall at z = +0.62 revealing a sealed 3D reflection alcove behind!
 * - Mirrored Meera sits inside the alcove (rendered by HerPovComposition when !isMirrorPov) for real-time reflection.
 * - Floating comparison stickers & frosted haze mist accumulate as Meera scrolls highlight reels,
 *   then sweep away diagonally as she wipes the mirror clean into warm golden daylight!
 * - Upright bevelled smartphone propped against a glowing soy candle jar faces Meera (-Z).
 */
export const VanityMirror3D: React.FC<VanityMirrorProps> = ({
  timeSec,
  beatProgress,
  lightMood,
  mirrorHaze,
  stickerCount,
  reelScroll,
  phoneLocked,
  wipeProgress,
  isMirrorPov,
}) => {
  const res = useMemo(() => {
    // 1. Warm herringbone oak bedroom floor
    const floorTex = makeCanvasTexture(512, 512, (ctx) => {
      ctx.fillStyle = "#D4B694";
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 42) {
        ctx.fillStyle = y % 84 === 0 ? "#CAA984" : "#DEC1A0";
        ctx.fillRect(0, y, 512, 40);
        ctx.strokeStyle = "rgba(86, 56, 32, 0.16)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y + 40);
        ctx.lineTo(512, y + 40);
        ctx.stroke();
      }
      // Subtle cream woven vanity rug hint via vertical seams
      for (let x = 0; x < 512; x += 128) {
        ctx.strokeStyle = "rgba(86, 56, 32, 0.14)";
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
      }
    });
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(3, 3);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });

    // 2. Light walnut vanity tabletop wood grain
    const woodTex = makeCanvasTexture(512, 256, (ctx) => {
      ctx.fillStyle = "#C39972";
      ctx.fillRect(0, 0, 512, 256);
      for (let y = 0; y < 256; y += 22) {
        ctx.fillStyle = y % 44 === 0 ? "#BA8F68" : "#CCA27B";
        ctx.fillRect(0, y, 512, 18);
        ctx.strokeStyle = "rgba(72, 42, 22, 0.14)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y + 6);
        ctx.bezierCurveTo(180, y + 2, 340, y + 12, 512, y + 5);
        ctx.stroke();
      }
    });
    const tableTopMat = new THREE.MeshBasicMaterial({ map: woodTex });

    // 3. Soft sunlit window sky outside left bedroom window
    const windowTex = makeCanvasTexture(512, 768, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 768);
      g.addColorStop(0, "#A8CCE8");
      g.addColorStop(0.55, "#F9E2BD");
      g.addColorStop(1, "#FBE8CA");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 768);
      ctx.fillStyle = "rgba(255, 252, 240, 0.85)";
      ctx.beginPath();
      ctx.arc(190, 220, 62, 0, Math.PI * 2);
      ctx.arc(255, 210, 78, 0, Math.PI * 2);
      ctx.arc(325, 226, 52, 0, Math.PI * 2);
      ctx.fill();
      // Distant soft tree silhouette
      ctx.fillStyle = "#88AB7E";
      for (let tx = 0; tx < 560; tx += 88) {
        ctx.beginPath();
        ctx.arc(tx, 700, 68, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const windowMat = new THREE.MeshBasicMaterial({ map: windowTex });

    // 4. Minimalist framed botanical art print on rear bedroom wall (visible in mirror POV!)
    const artTex = makeCanvasTexture(384, 512, (ctx) => {
      ctx.fillStyle = "#FBF5EA";
      ctx.fillRect(0, 0, 384, 512);
      ctx.fillStyle = "#E8D7C3";
      ctx.beginPath();
      ctx.arc(192, 260, 128, 0, Math.PI * 2);
      ctx.fill();
      // Stylized olive/sage leaf stem
      ctx.strokeStyle = "#3E5C4A";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(192, 412);
      ctx.quadraticCurveTo(176, 260, 206, 122);
      ctx.stroke();
      const leaves: Array<[number, number, number]> = [
        [148, 326, -0.6], [234, 304, 0.55], [142, 244, -0.5], [242, 220, 0.5], [168, 168, -0.4], [228, 154, 0.4],
      ];
      ctx.fillStyle = "#5F8D77";
      leaves.forEach(([lx, ly, rot]) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    });
    const artMat = new THREE.MeshBasicMaterial({ map: artTex });

    // 5. Scrolling Highlight-Reel Smartphone Feed CanvasTexture (repeats seamlessly as reelScroll advances!)
    const reelTex = makeCanvasTexture(320, 960, (ctx) => {
      const drawReelCard = (y0: number, bg1: string, bg2: string, title: string, tag: string, likes: string) => {
        const g = ctx.createLinearGradient(0, y0, 320, y0 + 480);
        g.addColorStop(0, bg1);
        g.addColorStop(1, bg2);
        ctx.fillStyle = g;
        ctx.fillRect(0, y0, 320, 480);

        // Stylized silhouette figure highlight aesthetic
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.arc(160, y0 + 185, 86, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath();
        ctx.arc(160, y0 + 165, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(160, y0 + 245, 58, 42, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        // Sparkles
        ctx.fillStyle = "#FFF7CC";
        [[80, 120], [238, 105], [250, 232], [68, 252]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.arc(sx, y0 + sy, 6, 0, Math.PI * 2);
          ctx.fill();
        });

        // "FILTER ON" pill at top
        ctx.fillStyle = "rgba(20, 16, 16, 0.58)";
        ctx.beginPath();
        ctx.roundRect(18, y0 + 44, 156, 36, 18);
        ctx.fill();
        ctx.fillStyle = "#FFE8A6";
        ctx.font = "bold 18px Inter, sans-serif";
        ctx.fillText("FILTER ON", 34, y0 + 68);

        // Bottom caption overlay + heart count
        ctx.fillStyle = "rgba(0,0,0,0.42)";
        ctx.fillRect(0, y0 + 368, 320, 112);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 24px Inter, sans-serif";
        ctx.fillText(title, 18, y0 + 410);
        ctx.fillStyle = "#F4E2D0";
        ctx.font = "700 18px Inter, sans-serif";
        ctx.fillText(tag, 18, y0 + 442);

        // Heart + like count right edge
        ctx.fillStyle = "#FF6B7A";
        ctx.font = "bold 28px Inter, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("♥", 296, y0 + 322);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 18px Inter, sans-serif";
        ctx.fillText(likes, 302, y0 + 348);
        ctx.textAlign = "left";
      };

      drawReelCard(0, "#D99A9E", "#7C6F9E", "Flawless Skin", "6AM Aesthetic · Perfect", "42K");
      drawReelCard(480, "#97B8A9", "#4E6A85", "Dream Body", "No flaw · Just glow", "88K");
    });
    reelTex.wrapT = THREE.RepeatWrapping;
    reelTex.repeat.set(1, 0.56);
    const phoneReelMat = new THREE.MeshBasicMaterial({ map: reelTex });

    // 6. Calm dark minimal phone lock screen (when phoneLocked = true)
    const lockTex = makeCanvasTexture(320, 620, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 620);
      g.addColorStop(0, "#242830");
      g.addColorStop(1, "#171A20");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 320, 620);
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = "700 76px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("08:14", 160, 178);
      ctx.fillStyle = "rgba(220,214,206,0.68)";
      ctx.font = "700 22px Inter, sans-serif";
      ctx.fillText("Tuesday", 160, 214);
      // Small subtle lock icon
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(160, 502, 12, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.roundRect(142, 502, 36, 28, 6);
      ctx.fill();
    });
    const phoneLockMat = new THREE.MeshBasicMaterial({ map: lockTex });

    // 7. Frosted comparison haze mist CanvasTexture over mirror glass
    const hazeTex = makeCanvasTexture(512, 512, (ctx) => {
      ctx.fillStyle = "rgba(224, 232, 240, 0.85)";
      ctx.fillRect(0, 0, 512, 512);
      const puffs = [
        [140, 150, 150], [360, 180, 140], [250, 270, 170], [160, 390, 140], [380, 380, 150],
      ];
      puffs.forEach(([px, py, pr]) => {
        const g = ctx.createRadialGradient(px, py, 10, px, py, pr);
        g.addColorStop(0, "rgba(248, 250, 252, 0.92)");
        g.addColorStop(1, "rgba(210, 222, 232, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      });
    });
    const hazeMat = new THREE.MeshBasicMaterial({ map: hazeTex, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });

    // 8. Mirror glass sheen diagonal stripes
    const sheenTex = makeCanvasTexture(512, 512, (ctx) => {
      ctx.clearRect(0, 0, 512, 512);
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.beginPath();
      ctx.moveTo(40, 0);
      ctx.lineTo(155, 0);
      ctx.lineTo(0, 290);
      ctx.lineTo(0, 165);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
      ctx.beginPath();
      ctx.moveTo(270, 0);
      ctx.lineTo(320, 0);
      ctx.lineTo(80, 512);
      ctx.lineTo(20, 512);
      ctx.closePath();
      ctx.fill();
    });
    const glassSheenMat = new THREE.MeshBasicMaterial({ map: sheenTex, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide });

    // 9. Soft luminous wipe trail texture for clearing the mirror fog
    const wipeTex = makeCanvasTexture(256, 512, (ctx) => {
      const g = ctx.createRadialGradient(128, 256, 12, 128, 256, 160);
      g.addColorStop(0, "rgba(255, 250, 232, 0.92)");
      g.addColorStop(0.5, "rgba(255, 236, 190, 0.42)");
      g.addColorStop(1, "rgba(255, 236, 190, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 512);
    });
    const wipeMat = new THREE.MeshBasicMaterial({ map: wipeTex, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });

    // 10. Crisp Comparison Sticker Card CanvasTextures
    const stickerMats = COMPARISON_STICKERS.map((st) => {
      const tex = makeCanvasTexture(384, 112, (ctx) => {
        ctx.fillStyle = st.tint;
        ctx.beginPath();
        ctx.roundRect(6, 6, 372, 100, 28);
        ctx.fill();
        ctx.strokeStyle = st.border;
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.fillStyle = "#221D1A";
        ctx.font = "900 42px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(st.text, 192, 71);
      });
      return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    });

    // 11. Soft golden sunrise radial glow on vanity table
    const glowTex = makeCanvasTexture(256, 256, (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 122);
      g.addColorStop(0, "rgba(255, 228, 164, 0.72)");
      g.addColorStop(0.5, "rgba(255, 220, 142, 0.25)");
      g.addColorStop(1, "rgba(255, 218, 138, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    });
    const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.4, depthWrite: false });

    // Cutout main wall geometry (ExtrudeGeometry with real rounded-rect mirror aperture!)
    const wallShape = new THREE.Shape();
    wallShape.moveTo(-3.2, 0);
    wallShape.lineTo(3.2, 0);
    wallShape.lineTo(3.2, 4.4);
    wallShape.lineTo(-3.2, 4.4);
    wallShape.closePath();

    const holeW = 1.62;
    const holeH = 1.56;
    const holeY = 1.78;
    const hr = 0.14;
    const hole = new THREE.Path();
    hole.moveTo(-holeW / 2 + hr, holeY - holeH / 2);
    hole.lineTo(holeW / 2 - hr, holeY - holeH / 2);
    hole.quadraticCurveTo(holeW / 2, holeY - holeH / 2, holeW / 2, holeY - holeH / 2 + hr);
    hole.lineTo(holeW / 2, holeY + holeH / 2 - hr);
    hole.quadraticCurveTo(holeW / 2, holeY + holeH / 2, holeW / 2 - hr, holeY + holeH / 2);
    hole.lineTo(-holeW / 2 + hr, holeY + holeH / 2);
    hole.quadraticCurveTo(-holeW / 2, holeY + holeH / 2, -holeW / 2, holeY + holeH / 2 - hr);
    hole.lineTo(-holeW / 2, holeY - holeH / 2 + hr);
    hole.quadraticCurveTo(-holeW / 2, holeY - holeH / 2, -holeW / 2 + hr, holeY - holeH / 2);
    wallShape.holes.push(hole);
    const mirrorWallGeo = new THREE.ExtrudeGeometry(wallShape, { depth: 0.14, bevelEnabled: false });

    // Rounded walnut/brass frame rings around hole
    const frameOuterGeo = new THREE.BoxGeometry(1.86, 0.12, 0.22);
    const frameSideGeo = new THREE.BoxGeometry(0.12, 1.78, 0.22);
    ensureSmoothNormals(frameOuterGeo);
    ensureSmoothNormals(frameSideGeo);

    // Cel materials
    const inkMat = createInkOutlineMaterial("#0B0908", 0.013);
    const propInk = createInkOutlineMaterial("#0B0908", 0.0085);
    const inkBackMat = new THREE.MeshBasicMaterial({ color: "#0B0908", side: THREE.BackSide });
    const wallMat = createComicToonMaterial({ color: "#F2E9DF", shadowColor: "#D8C9B8" });
    const alcoveWallMat = createComicToonMaterial({ color: "#ECE2D6", shadowColor: "#D2C4B2" });
    const walnutMat = createComicToonMaterial({ color: "#7C5238", shadowColor: "#573724" });
    const brassMat = createComicToonMaterial({ color: "#D4AE62", shadowColor: "#A6823A", rimColor: "#FFF2C8", rimStrength: 0.35 });
    const woodMat = createComicToonMaterial({ color: "#B88C67", shadowColor: "#8E6747" });
    const chairMat = createComicToonMaterial({ color: "#6F5444", shadowColor: "#4F3A2E" });
    const cushionMat = createComicToonMaterial({ color: "#7EA698", shadowColor: "#5A8073" });
    const sageMat = createComicToonMaterial({ color: "#6E9887", shadowColor: "#4E7264" });
    const creamMat = createComicToonMaterial({ color: "#FBF4E8", shadowColor: "#DDD1BF" });
    const roseMat = createComicToonMaterial({ color: "#C97E7E", shadowColor: "#9B5656" });
    const phoneMetalMat = createComicToonMaterial({ color: "#2D3640", shadowColor: "#191E24", rimColor: "#B7CADC", rimStrength: 0.25 });
    const curtainMat = new THREE.MeshBasicMaterial({ color: "#FFF8EE", transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const flameMat = new THREE.MeshBasicMaterial({ color: "#FFCF6E" });
    const glassBottleMat = new THREE.MeshBasicMaterial({ color: "#E8F0F2", transparent: true, opacity: 0.58 });
    const fairyMat = new THREE.MeshBasicMaterial({ color: "#FFEAB2" });

    // Geometries
    const tableTopGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(roundedRectShape(2.04, 0.72, 0.06), {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
      })
    );
    tableTopGeo.center();
    tableTopGeo.rotateX(-Math.PI / 2);
    const tablePlaneGeo = new THREE.PlaneGeometry(1.94, 0.64);
    const legGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.032, 0.025, 0.86, 12));

    // Upright bevelled smartphone geometry (screen lies cleanly on +Z facing viewer before group rotY!)
    const phoneBodyGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(roundedRectShape(0.26, 0.52, 0.042), {
        depth: 0.026,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 3,
      })
    );
    phoneBodyGeo.center();
    const phoneScreenGeo = new THREE.PlaneGeometry(0.232, 0.464);
    const sideBtnGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.012, 0.062, 0.012));

    // Candle jar, perfume, tray, brush
    const jarGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.095, 0.088, 0.16, 28));
    const jarInkGeo = new THREE.CylinderGeometry(0.102, 0.095, 0.166, 28);
    const flameGeo = new THREE.SphereGeometry(0.026, 12, 10);
    const trayGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.17, 0.15, 0.022, 28));
    const bottleGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.052, 0.052, 0.125, 18));
    const capGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 14));
    const lipstickGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.016, 0.016, 0.085, 12));
    const brushHeadGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.052, 14, 10));
    const brushHandleGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.012, 0.01, 0.15, 10));
    const stickerPlaneGeo = new THREE.PlaneGeometry(0.37, 0.11);

    return {
      floorMat, tableTopMat, windowMat, artMat, reelTex, phoneReelMat, phoneLockMat,
      hazeMat, glassSheenMat, wipeMat, stickerMats, glowMat,
      mirrorWallGeo, frameOuterGeo, frameSideGeo,
      inkMat, propInk, inkBackMat, wallMat, alcoveWallMat, walnutMat, brassMat, woodMat,
      chairMat, cushionMat, sageMat, creamMat, roseMat, phoneMetalMat, curtainMat, flameMat,
      glassBottleMat, fairyMat,
      tableTopGeo, tablePlaneGeo, legGeo,
      phoneBodyGeo, phoneScreenGeo, sideBtnGeo,
      jarGeo, jarInkGeo, flameGeo, trayGeo, bottleGeo, capGeo, lipstickGeo, brushHeadGeo, brushHandleGeo, stickerPlaneGeo,
    };
  }, []);

  // Animate scrolling highlight reel feed (continuous vertical offset!)
  res.reelTex.offset.y = -(reelScroll * 0.44);

  // Subtle haze & warm golden daylight bloom progression
  const wipeE = clamp01(wipeProgress);
  const wipeSmooth = wipeE * wipeE * (3 - 2 * wipeE);
  const effectiveHaze = clamp01(mirrorHaze * (1 - wipeSmooth * 1.15));
  res.hazeMat.opacity = effectiveHaze * 0.84;
  res.glowMat.opacity = lerp(0.10, 0.50, lightMood);
  res.wipeMat.opacity = wipeE > 0.02 && wipeE < 0.96 ? Math.sin(wipeE * Math.PI) * 0.85 : 0.0;

  const curtainSway = Math.sin(timeSec * 1.4) * 0.05;
  const flameFlicker = 1 + Math.sin(timeSec * 14.5) * 0.11;

  // Comparison stickers vanish cleanly from left-to-right as the wipe sweeps across!
  const visibleStickers = Math.min(stickerCount, COMPARISON_STICKERS.length);

  return (
    <group>
      {/* --- BEDROOM FLOOR --- */}
      <InkBox size={[7.8, 0.16, 7.6]} position={[0, -0.08, 0.0]} mat={res.floorMat} inkMat={res.inkMat} />

      {/* --- MAIN CUTOUT MIRROR WALL AT z = +0.62 (real opening reveals Mirrored Meera!) --- */}
      <mesh geometry={res.mirrorWallGeo} material={res.wallMat} position={[0, 0, 0.58]} />

      {/* Walnut & Antique-Brass Beveled Mirror Frame hugging the exact aperture */}
      <group position={[0, 1.78, 0.62]}>
        {/* Top / bottom rails */}
        <InkBox size={[1.86, 0.12, 0.20]} position={[0, 0.82, 0]} mat={res.walnutMat} inkMat={res.propInk} />
        <InkBox size={[1.86, 0.12, 0.20]} position={[0, -0.82, 0]} mat={res.walnutMat} inkMat={res.propInk} />
        {/* Left / right stiles */}
        <InkBox size={[0.12, 1.76, 0.20]} position={[-0.86, 0, 0]} mat={res.walnutMat} inkMat={res.propInk} />
        <InkBox size={[0.12, 1.76, 0.20]} position={[0.86, 0, 0]} mat={res.walnutMat} inkMat={res.propInk} />
        {/* Inner antique-brass trim fillet */}
        <mesh position={[0, 0.77, -0.095]} material={res.brassMat}><boxGeometry args={[1.64, 0.032, 0.04]} /></mesh>
        <mesh position={[0, -0.77, -0.095]} material={res.brassMat}><boxGeometry args={[1.64, 0.032, 0.04]} /></mesh>
        <mesh position={[-0.805, 0, -0.095]} material={res.brassMat}><boxGeometry args={[0.032, 1.58, 0.04]} /></mesh>
        <mesh position={[0.805, 0, -0.095]} material={res.brassMat}><boxGeometry args={[0.032, 1.58, 0.04]} /></mesh>

        {/* Glass sheen */}
        <mesh position={[0, 0, -0.01]} material={res.glassSheenMat} renderOrder={7}>
          <planeGeometry args={[1.58, 1.52]} />
        </mesh>

        {/* Animated frosted haze veil accumulating during reel scroll & wiped clean! */}
        {effectiveHaze > 0.01 && (
          <mesh
            position={[lerp(0, 0.55, wipeSmooth), 0, -0.025]}
            material={res.hazeMat}
            renderOrder={8}
          >
            <planeGeometry args={[1.58, 1.52]} />
          </mesh>
        )}

        {/* Luminous diagonal wipe sweep ribbon clearing the fog! */}
        {res.wipeMat.opacity > 0.02 && (
          <mesh
            position={[lerp(-0.72, 0.76, wipeSmooth), lerp(-0.18, 0.18, Math.sin(wipeE * Math.PI)), -0.038]}
            rotation={[0, isMirrorPov ? 0 : Math.PI, -0.35]}
            material={res.wipeMat}
            renderOrder={11}
          >
            <planeGeometry args={[0.82, 1.56]} />
          </mesh>
        )}

        {/* Floating Comparison Sticker Pills along mirror edges (readable from BOTH sides!) */}
        {visibleStickers > 0 &&
          Array.from({ length: visibleStickers }).map((_, idx) => {
            const st = COMPARISON_STICKERS[idx];
            const arrival = visibleStickers === 1 ? 0 : idx * 0.18;
            const popIn = easeOutBack(clamp01((beatProgress - arrival) / 0.25), 1.35);
            const wipeOutThreshold = idx * 0.18 + 0.1;
            const fadeOut = 1 - clamp01((wipeSmooth - wipeOutThreshold) / 0.25);
            const scaleVal = Math.max(0.01, (stickerCount === 4 && beatProgress > 0.9 ? 1 : popIn) * fadeOut);
            if (fadeOut <= 0.04) return null;
            // Behind-Meera shots look toward +Z -> card faces -Z (rotY = Math.PI)
            // Mirror POV looks toward -Z -> card faces +Z (rotY = 0)
            const faceRotY = isMirrorPov ? 0 : Math.PI;
            const px = isMirrorPov ? -st.pos[0] : st.pos[0];
            return (
              <mesh
                key={idx}
                geometry={res.stickerPlaneGeo}
                material={res.stickerMats[idx]}
                position={[px, st.pos[1], isMirrorPov ? -0.04 : -0.045]}
                rotation={[0, faceRotY, st.rot]}
                scale={[scaleVal, scaleVal, 1]}
                renderOrder={12 + idx}
              />
            );
          })}
      </group>

      {/* --- SEALED 3D REFLECTION ALCOVE (behind mirror wall z = +0.72..+2.85) --- */}
      <group position={[0, 0, 1.78]}>
        {/* Back wall behind Mirrored Meera */}
        <InkBox size={[3.6, 3.8, 0.18]} position={[0, 1.85, 1.05]} mat={res.alcoveWallMat} inkMat={res.inkMat} />
        {/* Side walls sealing alcove */}
        <InkBox size={[0.18, 3.8, 2.5]} position={[-1.75, 1.85, -0.15]} mat={res.alcoveWallMat} inkMat={res.inkMat} />
        <InkBox size={[0.18, 3.8, 2.5]} position={[1.75, 1.85, -0.15]} mat={res.alcoveWallMat} inkMat={res.inkMat} />
        {/* Ceiling */}
        <InkBox size={[3.6, 0.16, 2.5]} position={[0, 3.6, -0.15]} mat={res.creamMat} inkMat={res.inkMat} />
        {/* Subtle mirrored framed botanical art print on alcove back wall */}
        <group position={[0.62, 2.05, 0.92]} rotation={[0, Math.PI, 0]}>
          <InkBox size={[0.72, 0.92, 0.04]} position={[0, 0, 0]} mat={res.walnutMat} inkMat={res.propInk} />
          <mesh position={[0, 0, 0.025]} material={res.artMat}><planeGeometry args={[0.62, 0.82]} /></mesh>
        </group>
      </group>

      {/* --- REAL BEDROOM WALL BEHIND MEERA (-Z = -2.95, seen clearly in Mirror POV!) --- */}
      <InkBox size={[7.2, 4.6, 0.22]} position={[0, 2.25, -2.95]} mat={res.wallMat} inkMat={res.inkMat} />
      {/* Framed Botanical Leaf Print */}
      <group position={[-0.78, 2.15, -2.79]}>
        <InkBox size={[0.76, 0.98, 0.06]} position={[0, 0, 0]} mat={res.walnutMat} inkMat={res.propInk} />
        <mesh position={[0, 0, 0.036]} material={res.artMat}><planeGeometry args={[0.66, 0.88]} /></mesh>
      </group>
      {/* Arched Sage Bed Headboard silhouette behind Meera */}
      <InkBox size={[2.2, 1.05, 0.16]} position={[0.55, 0.65, -2.72]} mat={res.sageMat} inkMat={res.inkMat} />
      <InkBox size={[2.2, 0.42, 0.9]} position={[0.55, 0.22, -2.28]} mat={res.creamMat} inkMat={res.inkMat} />
      {/* Warm Fairy String Lights across bedroom back wall */}
      {[-1.5, -1.0, -0.5, 0.0, 0.5, 1.0, 1.5].map((fx, i) => (
        <mesh
          key={i}
          position={[fx, 2.72 - Math.sin((i / 6) * Math.PI) * 0.18, -2.78]}
          material={res.fairyMat}
        >
          <sphereGeometry args={[0.042, 10, 8]} />
        </mesh>
      ))}

      {/* --- LEFT SUNLIT BEDROOM WINDOW (-X = -2.45) + SWAYING SHEER CURTAIN --- */}
      <InkBox size={[0.22, 4.6, 5.2]} position={[-2.55, 2.25, -0.6]} mat={res.wallMat} inkMat={res.inkMat} />
      <group position={[-2.4, 2.02, -0.82]} rotation={[0, Math.PI / 2, 0]}>
        <InkBox size={[2.15, 2.1, 0.08]} position={[0, 0, 0]} mat={res.walnutMat} inkMat={res.propInk} />
        <mesh position={[0, 0, 0.048]} material={res.windowMat}><planeGeometry args={[1.92, 1.88]} /></mesh>
        <InkBox size={[0.06, 1.9, 0.1]} position={[0, 0, 0.04]} mat={res.walnutMat} inkMat={res.propInk} />
        <InkBox size={[1.95, 0.06, 0.1]} position={[0, 0.12, 0.04]} mat={res.walnutMat} inkMat={res.propInk} />
        <mesh position={[-0.86, 0, 0.12]} rotation={[0, 0.08, curtainSway]} material={res.curtainMat}>
          <planeGeometry args={[0.58, 2.15]} />
        </mesh>
        <mesh position={[0.86, 0, 0.12]} rotation={[0, -0.08, -curtainSway * 0.8]} material={res.curtainMat}>
          <planeGeometry args={[0.58, 2.15]} />
        </mesh>
      </group>

      {/* Right enclosure wall (+X = +2.55) */}
      <InkBox size={[0.22, 4.6, 5.2]} position={[2.55, 2.25, -0.6]} mat={res.wallMat} inkMat={res.inkMat} />

      {/* --- MEERA'S VANITY STOOL (seated at z = -0.78 facing +Z) --- */}
      <group position={[0, 0, -0.78]}>
        <InkBox size={[0.72, 0.08, 0.64]} position={[0, 0.44, 0]} mat={res.chairMat} inkMat={res.propInk} />
        <InkBox size={[0.66, 0.07, 0.58]} position={[0, 0.50, 0]} mat={res.cushionMat} inkMat={res.propInk} />
        {[[-0.28, -0.24], [0.28, -0.24], [-0.28, 0.24], [0.28, 0.24]].map(([lx, lz], i) => (
          <mesh key={i} geometry={res.legGeo} material={res.chairMat} position={[lx, 0.21, lz]} scale={[0.9, 0.5, 0.9]} />
        ))}
      </group>

      {/* --- VANITY TABLE (top surface at y = 0.88, z spans [-0.16, +0.56]) --- */}
      <group position={[0, 0, 0.20]}>
        <mesh geometry={res.tableTopGeo} material={res.propInk} position={[0, 0.845, 0]} />
        <mesh geometry={res.tableTopGeo} material={res.woodMat} position={[0, 0.845, 0]} scale={[0.985, 0.92, 0.975]} renderOrder={1} />
        <mesh geometry={res.tablePlaneGeo} material={res.tableTopMat} position={[0, 0.884, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} />
        {/* Drawer apron + two antique brass pulls facing Meera (-Z) */}
        <InkBox size={[1.88, 0.14, 0.62]} position={[0, 0.76, 0]} mat={res.creamMat} inkMat={res.propInk} />
        {[-0.46, 0.46].map((kx, idx) => (
          <mesh key={idx} position={[kx, 0.76, -0.32]} material={res.brassMat}><sphereGeometry args={[0.025, 10, 8]} /></mesh>
        ))}
        {[[-0.90, -0.25], [0.90, -0.25], [-0.90, 0.25], [0.90, 0.25]].map(([lx, lz], i) => (
          <mesh key={i} geometry={res.legGeo} material={res.walnutMat} position={[lx, 0.42, lz]} />
        ))}

        {/* --- SOY CANDLE JAR + WARM FLICKERING FLAME (props up smartphone cleanly behind!) --- */}
        <group position={[-0.58, 0.882, 0.20]}>
          <mesh geometry={res.jarInkGeo} material={res.inkBackMat} position={[0, 0.08, 0]} />
          <mesh geometry={res.jarGeo} material={res.creamMat} position={[0, 0.08, 0]} renderOrder={1} />
          <mesh
            geometry={res.flameGeo}
            material={res.flameMat}
            position={[0, 0.20, 0]}
            scale={[0.72, 1.35 * flameFlicker, 0.72]}
            renderOrder={3}
          />
        </group>

        {/* --- UPRIGHT BEVELLED SMARTPHONE FACING MEERA (-Z) --- */}
        <group position={[-0.52, 1.158, -0.06]} rotation={[-0.28, Math.PI + 0.22, 0]}>
          <mesh geometry={res.phoneBodyGeo} material={res.propInk} />
          <mesh geometry={res.phoneBodyGeo} material={res.phoneMetalMat} scale={[0.97, 0.96, 0.96]} renderOrder={1} />
          <mesh geometry={res.sideBtnGeo} material={res.phoneMetalMat} position={[0.136, 0.06, 0]} renderOrder={1} />
          <mesh
            geometry={res.phoneScreenGeo}
            material={phoneLocked ? res.phoneLockMat : res.phoneReelMat}
            position={[0, 0, 0.022]}
            renderOrder={3}
          />
        </group>

        {/* --- TRINKET TRAY, PERFUME BOTTLE (no opaque BackSide ink!), LIP BALM & BRUSH --- */}
        <group position={[0.50, 0.882, 0.02]}>
          <mesh geometry={res.trayGeo} material={res.creamMat} position={[0, 0.011, 0]} renderOrder={1} />
          {/* Translucent glass perfume bottle + brass cap */}
          <mesh geometry={res.bottleGeo} material={res.glassBottleMat} position={[-0.04, 0.082, -0.02]} renderOrder={2} />
          <mesh geometry={res.capGeo} material={res.brassMat} position={[-0.04, 0.165, -0.02]} renderOrder={3} />
          {/* Rose lip balm tube */}
          <mesh geometry={res.lipstickGeo} material={res.roseMat} position={[0.065, 0.055, 0.035]} renderOrder={2} />
        </group>

        {/* Wooden hairbrush resting beside tray */}
        <group position={[0.26, 0.90, -0.14]} rotation={[0, 0.62, 0]}>
          <mesh geometry={res.brushHeadGeo} material={res.walnutMat} scale={[1.15, 0.48, 0.85]} />
          <mesh geometry={res.brushHandleGeo} material={res.walnutMat} position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
        </group>

        {/* Soft radial morning sunlight kissing the vanity tabletop */}
        <mesh position={[0.0, 0.888, -0.02]} rotation={[-Math.PI / 2, 0, 0]} material={res.glowMat} renderOrder={3}>
          <planeGeometry args={[1.9, 0.95]} />
        </mesh>
      </group>
    </group>
  );
};
