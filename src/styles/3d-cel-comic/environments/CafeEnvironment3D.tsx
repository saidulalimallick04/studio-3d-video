import React, { useMemo } from "react";
import * as THREE from "three";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "../materials/toonMaterials";
import { clamp01, easeOutBack, lerp } from "../../../shared/easing";

export interface CafeEnvironmentProps {
  timeSec: number;
  beatProgress: number;
  lightMood: number;
  phoneBuzz: number;
  notifCount: number;
  coffeeSteam: number;
  laptopOpen: number;
  aapProgress: number;
}

const NOTIF_MESSAGES = [
  { name: "Riya", msg: "Didi, menu bhejo!", time: "now", badge: "#E05246" },
  { name: "Kabir", msg: "Price kya hai cake ka?", time: "now", badge: "#E89A3E" },
  { name: "Neha", msg: "Photo bhejo pls?", time: "1m", badge: "#3A9455" },
  { name: "Aman", msg: "Address bhejo didi", time: "1m", badge: "#4A78B8" },
  { name: "Priya", msg: "Website link hai?", time: "2m", badge: "#C95A82" },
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
 * Rich 360° cozy cel-shaded 3D cafe world:
 * - Wood-grain cafe table (smooth 48-seg), latte-art coffee mugs, raised pendant lamps
 * - REAL rounded smartphone 3D model (bezel, dynamic island, side buttons, WhatsApp-style UI)
 * - TRUE animated vertical notification stack (cards pop up one by one and slide upward with clean gaps!)
 * - Sleek rounded laptop with keyboard CanvasTexture & Sweet Oven Bakery website UI
 */
export const CafeEnvironment3D: React.FC<CafeEnvironmentProps> = ({
  timeSec,
  beatProgress,
  lightMood,
  phoneBuzz,
  notifCount,
  coffeeSteam,
  laptopOpen,
  aapProgress,
}) => {
  const res = useMemo(() => {
    // 1. Wood-grain tabletop CanvasTexture
    const woodTex = makeCanvasTexture(512, 512, (ctx) => {
      ctx.fillStyle = "#8C6242";
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 22) {
        ctx.fillStyle = y % 44 === 0 ? "#82583A" : "#966B4A";
        ctx.fillRect(0, y, 512, 18);
        ctx.strokeStyle = "rgba(50, 28, 14, 0.25)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y + 6);
        ctx.bezierCurveTo(160, y + 2, 340, y + 12, 512, y + 5);
        ctx.stroke();
      }
    });
    const tableTopMat = new THREE.MeshBasicMaterial({ map: woodTex });

    // 2. Latte-art coffee surface CanvasTexture
    const coffeeTex = makeCanvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = "#6F4326";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "#F5E8D5";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(128, 128, 62, 0.3, Math.PI * 1.7);
      ctx.stroke();
      ctx.fillStyle = "#F5E8D5";
      ctx.beginPath();
      ctx.arc(110, 122, 22, 0, Math.PI * 2);
      ctx.arc(146, 122, 22, 0, Math.PI * 2);
      ctx.moveTo(91, 132);
      ctx.lineTo(128, 178);
      ctx.lineTo(165, 132);
      ctx.fill();
    });
    const coffeeArtMat = new THREE.MeshBasicMaterial({ map: coffeeTex });

    // 3. Realistic Smartphone Screen CanvasTexture (status bar, dynamic island, baking chat)
    const phoneScreenTex = makeCanvasTexture(280, 560, (ctx) => {
      ctx.fillStyle = "#ECE5DD";
      ctx.fillRect(0, 0, 280, 560);
      // Status bar + dynamic island
      ctx.fillStyle = "#0F4D3F";
      ctx.fillRect(0, 0, 280, 96);
      ctx.fillStyle = "#0B0908";
      ctx.beginPath();
      ctx.roundRect(98, 14, 84, 24, 12);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 17px Inter, sans-serif";
      ctx.fillText("14:05", 18, 32);
      ctx.textAlign = "right";
      ctx.fillText("94%", 262, 32);
      // Chat header
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 24px Inter, sans-serif";
      ctx.fillText("Cake Orders", 58, 76);
      ctx.fillStyle = "#E89A5D";
      ctx.beginPath();
      ctx.arc(32, 68, 16, 0, Math.PI * 2);
      ctx.fill();
      // Chat bubbles
      const bubbles = [
        { text: "Didi menu bhejo?", y: 120, right: false, bg: "#FFFFFF" },
        { text: "Price kya hai?", y: 190, right: false, bg: "#FFFFFF" },
        { text: "Bhej rahi hoon...", y: 260, right: true, bg: "#DCF8C6" },
        { text: "Website link pls!", y: 332, right: false, bg: "#FFFFFF" },
        { text: "Address bhi bhejo", y: 404, right: false, bg: "#FFFFFF" },
      ];
      bubbles.forEach((b) => {
        const bx = b.right ? 64 : 18;
        ctx.fillStyle = b.bg;
        ctx.strokeStyle = "rgba(0,0,0,0.12)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, b.y, 198, 52, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#1E1B18";
        ctx.font = "bold 19px Inter, sans-serif";
        ctx.fillText(b.text, bx + 14, b.y + 33);
      });
      // Input bar
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(14, 490, 212, 46, 23);
      ctx.fill();
      ctx.fillStyle = "#0F4D3F";
      ctx.beginPath();
      ctx.arc(248, 513, 21, 0, Math.PI * 2);
      ctx.fill();
    });
    const phoneScreenMat = new THREE.MeshBasicMaterial({ map: phoneScreenTex });

    // 4. Crisp Notification Pop-up Card CanvasTextures (5 distinct Hinglish messages!)
    const notifMats = NOTIF_MESSAGES.map((nm) => {
      const tex = makeCanvasTexture(512, 136, (ctx) => {
        ctx.fillStyle = "#FFFBF4";
        ctx.beginPath();
        ctx.roundRect(4, 4, 504, 128, 28);
        ctx.fill();
        ctx.strokeStyle = "#0B0908";
        ctx.lineWidth = 8;
        ctx.stroke();
        // Avatar badge
        ctx.fillStyle = nm.badge;
        ctx.beginPath();
        ctx.arc(64, 68, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0B0908";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 36px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(nm.name[0], 64, 81);
        // Sender + message
        ctx.textAlign = "left";
        ctx.fillStyle = "#0B0908";
        ctx.font = "bold 31px Inter, sans-serif";
        ctx.fillText(nm.name, 118, 54);
        ctx.fillStyle = "#3E342D";
        ctx.font = "bold 28px Inter, sans-serif";
        ctx.fillText(nm.msg, 118, 97);
        // Timestamp
        ctx.textAlign = "right";
        ctx.fillStyle = "#8C7D6F";
        ctx.font = "bold 22px Inter, sans-serif";
        ctx.fillText(nm.time, 478, 50);
      });
      return new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    });

    // 5. Bakery Website Screen CanvasTexture + Laptop Keyboard CanvasTexture
    const siteTex = makeCanvasTexture(512, 320, (ctx) => {
      ctx.fillStyle = "#FFF8EE";
      ctx.fillRect(0, 0, 512, 320);
      ctx.fillStyle = "#C96A32";
      ctx.fillRect(0, 0, 512, 74);
      ctx.fillStyle = "#FFF8EE";
      ctx.font = "bold 32px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Sweet Oven Bakery", 24, 48);
      ctx.font = "bold 20px Inter, sans-serif";
      ctx.fillStyle = "#FFE5C4";
      ctx.textAlign = "right";
      ctx.fillText("MENU", 488, 46);
      const items = [
        { title: "Choco Cake", price: "Rs. 450", color: "#5C3A21" },
        { title: "Cupcakes", price: "Rs. 220", color: "#D97E3E" },
        { title: "Croissant", price: "Rs. 140", color: "#C89558" },
      ];
      items.forEach((it, idx) => {
        const x = 22 + idx * 160;
        ctx.fillStyle = "#F0DEC9";
        ctx.strokeStyle = "#0B0908";
        ctx.lineWidth = 4;
        ctx.fillRect(x, 96, 146, 142);
        ctx.strokeRect(x, 96, 146, 142);
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.arc(x + 73, 144, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#0B0908";
        ctx.textAlign = "center";
        ctx.font = "bold 19px Inter, sans-serif";
        ctx.fillText(it.title, x + 73, 200);
        ctx.fillStyle = "#8C421E";
        ctx.font = "bold 17px Inter, sans-serif";
        ctx.fillText(it.price, x + 73, 224);
      });
      ctx.fillStyle = "#2E8B4B";
      ctx.strokeStyle = "#0B0908";
      ctx.lineWidth = 4;
      ctx.fillRect(146, 254, 220, 48);
      ctx.strokeRect(146, 254, 220, 48);
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.font = "bold 24px Inter, sans-serif";
      ctx.fillText("ORDER NOW", 256, 286);
    });
    const siteScreenMat = new THREE.MeshBasicMaterial({ map: siteTex });

    const kbTex = makeCanvasTexture(512, 320, (ctx) => {
      ctx.fillStyle = "#D8D2C8";
      ctx.fillRect(0, 0, 512, 320);
      ctx.fillStyle = "#262320";
      for (let r = 0; r < 5; r++) {
        for (let col = 0; col < 12; col++) {
          ctx.beginPath();
          ctx.roundRect(26 + col * 38, 22 + r * 30, 32, 24, 4);
          ctx.fill();
        }
      }
      // Trackpad
      ctx.strokeStyle = "#9C948A";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(178, 198, 156, 98, 10);
      ctx.stroke();
    });
    const kbMat = new THREE.MeshBasicMaterial({ map: kbTex });

    // Standard cel-shaded materials
    const woodMat = createComicToonMaterial({ color: "#8C6242", shadowColor: "#6B472D", deepShadowColor: "#422A19" });
    const floorMat = createComicToonMaterial({ color: "#B8936E", shadowColor: "#9A7553", deepShadowColor: "#6D4F35" });
    const wallWarmMat = createComicToonMaterial({ color: "#E6D6BF", shadowColor: "#CBB69A", deepShadowColor: "#A38D71" });
    const wainscotMat = createComicToonMaterial({ color: "#7B5B45", shadowColor: "#5E4332", deepShadowColor: "#3D2A1F" });
    const chairMat = createComicToonMaterial({ color: "#5C4334", shadowColor: "#422F24", deepShadowColor: "#281C15" });
    const creamMat = createComicToonMaterial({ color: "#F6EFE4", shadowColor: "#D8CEBF", deepShadowColor: "#AFA391" });
    const accentMat = createComicToonMaterial({ color: "#D97E3E", shadowColor: "#B35E26", deepShadowColor: "#7A3B12" });
    const sageMat = createComicToonMaterial({ color: "#5D8067", shadowColor: "#3E5B47", deepShadowColor: "#283E2F" });
    const phoneMetalMat = createComicToonMaterial({ color: "#2D323B", shadowColor: "#1B1E24", deepShadowColor: "#0E1014", rimColor: "#6D7686", rimStrength: 0.75 });
    const lampShadeMat = createComicToonMaterial({ color: "#36312D", shadowColor: "#231F1D", deepShadowColor: "#141210" });
    const bulbMat = new THREE.MeshBasicMaterial({ color: "#FFE3A6" });
    const steamMat = new THREE.MeshBasicMaterial({ color: "#FAF5EE", transparent: true, opacity: 0.88 });
    const windowGlowMat = new THREE.MeshBasicMaterial({ color: "#FFF2D4" });
    const inkMat = createInkOutlineMaterial("#0B0908", 0.017, 0);
    const thickInk = createInkOutlineMaterial("#0B0908", 0.023, 0);

    // Smooth geometries
    const cylTableGeo = ensureSmoothNormals(new THREE.CylinderGeometry(1.06, 1.06, 0.09, 48));
    const tableDiscGeo = new THREE.CircleGeometry(1.03, 48);
    const tableLegGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.075, 0.095, 0.85, 16));
    const tableBaseGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.45, 0.48, 0.06, 28));
    const cupGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.125, 0.095, 0.23, 24));
    const cupRimGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.12, 0.014, 10, 24));
    const handleGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.065, 0.017, 10, 18, Math.PI * 1.15));
    const liquidGeo = new THREE.CircleGeometry(0.108, 24);
    const saucerGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.185, 0.145, 0.03, 24));
    const steamGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.02, 0.1, 6, 10));

    // REAL Rounded Smartphone Chassis + Side Buttons + Screen
    const phoneBodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.28, 0.54, 0.048), {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
    });
    phoneBodyGeo.center();
    phoneBodyGeo.rotateX(-Math.PI / 2);
    ensureSmoothNormals(phoneBodyGeo);

    const phoneScreenGeo = new THREE.PlaneGeometry(0.244, 0.492);
    phoneScreenGeo.rotateX(-Math.PI / 2);
    const sideBtnGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.018, 0.012, 0.065));
    const notifPlaneGeo = new THREE.PlaneGeometry(0.76, 0.205);

    const lampGeo = ensureSmoothNormals(new THREE.ConeGeometry(0.48, 0.34, 24, 1, true));
    const lampCordGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.8, 10);
    const bulbGeo = new THREE.SphereGeometry(0.12, 14, 12);
    const potGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.28, 0.2, 0.44, 20));
    const leafGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.28, 14, 12));

    // Sleek Rounded Laptop
    const laptopBaseGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.8, 0.52, 0.036), {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    laptopBaseGeo.center();
    laptopBaseGeo.rotateX(-Math.PI / 2);
    ensureSmoothNormals(laptopBaseGeo);

    const laptopLidGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.8, 0.52, 0.034), {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
    laptopLidGeo.center();
    ensureSmoothNormals(laptopLidGeo);

    const laptopScreenGeo = new THREE.PlaneGeometry(0.7, 0.43);
    const laptopKbGeo = new THREE.PlaneGeometry(0.72, 0.44);

    return {
      woodMat, tableTopMat, floorMat, wallWarmMat, wainscotMat, chairMat, creamMat, accentMat, sageMat,
      coffeeArtMat, phoneMetalMat, phoneScreenMat, notifMats, lampShadeMat, bulbMat, steamMat,
      windowGlowMat, siteScreenMat, kbMat, inkMat, thickInk,
      cylTableGeo, tableDiscGeo, tableLegGeo, tableBaseGeo,
      cupGeo, cupRimGeo, handleGeo, liquidGeo, saucerGeo, steamGeo,
      phoneBodyGeo, phoneScreenGeo, sideBtnGeo, notifPlaneGeo,
      lampGeo, lampCordGeo, bulbGeo, potGeo, leafGeo,
      laptopBaseGeo, laptopLidGeo, laptopScreenGeo, laptopKbGeo,
    };
  }, []);

  // Gentle realistic buzz tremor (NOT wild shaking of notifications!)
  const buzzX = phoneBuzz > 0 ? Math.sin(timeSec * 68) * 0.012 * phoneBuzz : 0;
  const buzzZ = phoneBuzz > 0 ? Math.cos(timeSec * 56) * 0.009 * phoneBuzz : 0;
  const buzzRot = phoneBuzz > 0 ? Math.sin(timeSec * 60) * 0.035 * phoneBuzz : 0;

  const laptopX = lerp(2.55, 0.05, aapProgress);
  const laptopY = lerp(0.92, 0.91, aapProgress);
  const laptopZ = lerp(-0.55, -0.05, aapProgress);
  const laptopRotY = lerp(-0.7, 0.06, aapProgress);
  const lidAngle = lerp(-1.45, -0.2, laptopOpen);

  const windowColor = new THREE.Color("#FDE4B6").lerp(new THREE.Color("#FFFDF2"), lightMood);
  res.windowGlowMat.color.copy(windowColor);
  res.steamMat.opacity = Math.max(0, coffeeSteam * 0.9);

  const renderCup = (pos: [number, number, number], showSteam: boolean) => (
    <group position={pos}>
      <mesh geometry={res.saucerGeo} material={res.inkMat} position={[0, 0.015, 0]} />
      <mesh geometry={res.saucerGeo} material={res.creamMat} position={[0, 0.015, 0]} scale={[0.95, 0.9, 0.95]} renderOrder={1} />
      <mesh geometry={res.cupGeo} material={res.inkMat} position={[0, 0.13, 0]} />
      <mesh geometry={res.cupGeo} material={res.creamMat} position={[0, 0.13, 0]} scale={[0.92, 0.92, 0.92]} renderOrder={1} />
      <mesh geometry={res.cupRimGeo} material={res.accentMat} position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={2} />
      <mesh geometry={res.liquidGeo} material={res.coffeeArtMat} position={[0, 0.236, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} />
      <mesh geometry={res.handleGeo} material={res.accentMat} position={[0.115, 0.13, 0]} rotation={[0, 0, -Math.PI * 0.56]} renderOrder={2} />
      {showSteam &&
        coffeeSteam > 0.05 &&
        [-0.04, 0.03].map((sx, i) => {
          const cycle = (timeSec * 0.9 + i * 0.45) % 1;
          const sy = 0.3 + cycle * 0.34;
          const sc = (Math.sin(cycle * Math.PI) * 0.78 + 0.14) * coffeeSteam;
          return (
            <mesh
              key={i}
              geometry={res.steamGeo}
              material={res.steamMat}
              position={[sx + Math.sin(timeSec * 3 + i * 2) * 0.025, sy, 0]}
              scale={[sc * 0.72, sc, sc * 0.72]}
              renderOrder={4}
            />
          );
        })}
    </group>
  );

  // Staggered animated vertical notification stack!
  // Each newly arriving notification pops up from the phone while older cards glide smoothly UP with clean gaps!
  const visibleNotifs = Math.min(notifCount, NOTIF_MESSAGES.length);
  const gapY = 0.24;

  return (
    <group>
      {/* --- FLOOR & WALLS --- */}
      <InkBox size={[14, 0.18, 12]} position={[0, -0.09, 0]} mat={res.floorMat} inkMat={res.inkMat} />
      <InkBox size={[14, 5.6, 0.22]} position={[0, 2.75, -3.4]} mat={res.wallWarmMat} inkMat={res.inkMat} />
      <InkBox size={[14, 1.35, 0.26]} position={[0, 0.65, -3.38]} mat={res.wainscotMat} inkMat={res.inkMat} />
      <InkBox size={[0.22, 5.6, 12]} position={[-5.2, 2.75, 0]} mat={res.wallWarmMat} inkMat={res.inkMat} />
      <InkBox size={[0.26, 1.35, 12]} position={[-5.18, 0.65, 0]} mat={res.wainscotMat} inkMat={res.inkMat} />

      {/* Window */}
      <group position={[-2.2, 2.45, -3.26]}>
        <InkBox size={[2.25, 1.9, 0.08]} position={[0, 0, 0]} mat={res.chairMat} inkMat={res.inkMat} />
        <mesh position={[0, 0, 0.05]} material={res.windowGlowMat}><planeGeometry args={[1.95, 1.62]} /></mesh>
        <InkBox size={[0.08, 1.7, 0.1]} position={[0, 0, 0.04]} mat={res.chairMat} inkMat={res.inkMat} />
        <InkBox size={[2.0, 0.08, 0.1]} position={[0, 0, 0.04]} mat={res.chairMat} inkMat={res.inkMat} />
      </group>

      {/* Bakery Menu Board */}
      <group position={[1.7, 2.45, -3.24]}>
        <InkBox size={[2.1, 1.45, 0.08]} position={[0, 0, 0]} mat={res.chairMat} inkMat={res.inkMat} />
        <mesh position={[0, 0, 0.05]} material={res.sageMat}><planeGeometry args={[1.85, 1.2]} /></mesh>
        <mesh position={[0, 0.32, 0.06]} material={res.creamMat}><planeGeometry args={[1.3, 0.1]} /></mesh>
        <mesh position={[-0.15, 0.06, 0.06]} material={res.creamMat}><planeGeometry args={[1.0, 0.07]} /></mesh>
        <mesh position={[-0.2, -0.18, 0.06]} material={res.creamMat}><planeGeometry args={[0.9, 0.07]} /></mesh>
        <mesh position={[0.45, -0.22, 0.06]} material={res.accentMat}><circleGeometry args={[0.2, 16]} /></mesh>
      </group>

      {/* Raised Hanging Pendant Lamps */}
      {[-0.2, 2.55].map((lx, idx) => (
        <group key={idx} position={[lx, 4.65, idx === 0 ? -0.35 : -0.95]}>
          <mesh geometry={res.lampCordGeo} material={res.inkMat} position={[0, 0.9, 0]} />
          <mesh geometry={res.lampGeo} material={res.thickInk} />
          <mesh geometry={res.lampGeo} material={res.lampShadeMat} scale={[0.96, 0.96, 0.96]} renderOrder={1} />
          <mesh geometry={res.bulbGeo} material={res.bulbMat} position={[0, -0.16, 0]} />
        </group>
      ))}

      {/* Potted Plant */}
      <group position={[-3.45, 0, -2.0]}>
        <mesh geometry={res.potGeo} material={res.inkMat} position={[0, 0.22, 0]} />
        <mesh geometry={res.potGeo} material={res.accentMat} position={[0, 0.22, 0]} scale={[0.92, 0.94, 0.92]} renderOrder={1} />
        <mesh geometry={res.leafGeo} material={res.sageMat} position={[-0.18, 0.72, 0]} scale={[1.1, 0.9, 1.0]} renderOrder={2} />
        <mesh geometry={res.leafGeo} material={res.sageMat} position={[0.18, 0.85, 0.08]} scale={[0.95, 1.1, 0.95]} renderOrder={2} />
        <mesh geometry={res.leafGeo} material={res.sageMat} position={[0.02, 1.05, -0.05]} scale={[0.85, 0.85, 0.85]} renderOrder={2} />
      </group>

      {/* --- MAIN WOOD-GRAIN CAFE TABLE --- */}
      <group position={[0, 0, 0]}>
        <mesh geometry={res.cylTableGeo} material={res.thickInk} position={[0, 0.85, 0]} />
        <mesh geometry={res.cylTableGeo} material={res.woodMat} position={[0, 0.85, 0]} scale={[0.975, 0.92, 0.975]} renderOrder={1} />
        <mesh geometry={res.tableDiscGeo} material={res.tableTopMat} position={[0, 0.896, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} />
        <mesh geometry={res.tableLegGeo} material={res.chairMat} position={[0, 0.42, 0]} />
        <mesh geometry={res.tableBaseGeo} material={res.chairMat} position={[0, 0.03, 0]} />

        {/* Behen's Chair (Left) */}
        <group position={[-1.42, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <InkBox size={[0.68, 0.08, 0.65]} position={[0, 0.46, 0]} mat={res.chairMat} inkMat={res.inkMat} />
          <InkBox size={[0.68, 0.76, 0.08]} position={[0, 0.84, -0.3]} mat={res.chairMat} inkMat={res.inkMat} />
        </group>

        {/* Bhai's Chair (Right) */}
        <group position={[1.42, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <InkBox size={[0.68, 0.08, 0.65]} position={[0, 0.46, 0]} mat={res.chairMat} inkMat={res.inkMat} />
          <InkBox size={[0.68, 0.76, 0.08]} position={[0, 0.84, -0.3]} mat={res.chairMat} inkMat={res.inkMat} />
        </group>

        {/* Two Latte-Art Coffee Cups */}
        {renderCup([-0.46, 0.895, -0.28], true)}
        {renderCup([0.52, 0.895, 0.16], coffeeSteam > 0.15)}

        {/* --- REAL ROUNDED SMARTPHONE 3D MODEL + ANIMATED VERTICAL NOTIFICATION STACK --- */}
        <group position={[-0.42 + buzzX, 0.916, 0.28 + buzzZ]} rotation={[0, 0.24 + buzzRot, 0]}>
          {/* Rounded chassis + bezel */}
          <mesh geometry={res.phoneBodyGeo} material={res.thickInk} />
          <mesh geometry={res.phoneBodyGeo} material={res.phoneMetalMat} scale={[0.96, 0.96, 0.96]} renderOrder={1} />
          {/* Side volume & power buttons */}
          <mesh geometry={res.sideBtnGeo} material={res.phoneMetalMat} position={[0.145, 0, -0.06]} renderOrder={1} />
          <mesh geometry={res.sideBtnGeo} material={res.phoneMetalMat} position={[-0.145, 0, -0.1]} scale={[1, 1, 0.7]} renderOrder={1} />
          <mesh geometry={res.sideBtnGeo} material={res.phoneMetalMat} position={[-0.145, 0, -0.01]} scale={[1, 1, 0.7]} renderOrder={1} />
          {/* Live rounded chat screen CanvasTexture */}
          <mesh geometry={res.phoneScreenGeo} material={res.phoneScreenMat} position={[0, 0.026, 0]} renderOrder={3} />
        </group>

        {/* Vertical Notification Stack rises straight UP above the phone (stays upright facing camera!) */}
        {visibleNotifs > 0 && (
          <group position={[-0.42, 1.06, 0.22]}>
            {Array.from({ length: visibleNotifs }).map((_, idx) => {
              // Staggered arrival across beat progress so cards pop in one-by-one and push upward!
              const arrivalFrac = visibleNotifs === 1 ? 0.0 : idx * (0.68 / Math.max(1, visibleNotifs - 1));
              const localAnim = visibleNotifs === 1 ? 1.0 : clamp01((beatProgress - arrivalFrac) / 0.24);
              const pop = easeOutBack(localAnim, 1.45);
              if (localAnim <= 0.02) return null;

              // Older cards smoothly rise higher as newer cards arrive beneath them!
              const currentTopIdx = Math.min(visibleNotifs - 1, Math.floor(beatProgress / (0.68 / Math.max(1, visibleNotifs - 1))));
              const ageSteps = Math.max(0, (visibleNotifs === 1 ? 0 : currentTopIdx - idx));
              const smoothPush = visibleNotifs === 1 ? 0 : clamp01(beatProgress * visibleNotifs - idx) * 0.04;
              const targetY = 0.08 + ageSteps * gapY + smoothPush;
              const cardY = lerp(-0.04, targetY, pop);
              const subtleTilt = (idx % 2 === 0 ? -1 : 1) * 0.025;

              return (
                <group
                  key={idx}
                  position={[0, cardY, idx * 0.015]}
                  rotation={[-0.12, -0.06, subtleTilt]}
                  scale={[Math.max(0.01, pop), Math.max(0.01, pop), 1]}
                >
                  <mesh geometry={res.notifPlaneGeo} material={res.notifMats[idx % res.notifMats.length]} renderOrder={10 + idx} />
                </group>
              );
            })}
          </group>
        )}
      </group>

      {/* --- NEIGHBORING CAFE TABLE --- */}
      <group position={[2.85, 0, -0.95]}>
        <mesh geometry={res.cylTableGeo} material={res.thickInk} position={[0, 0.85, 0]} scale={[0.72, 1, 0.72]} />
        <mesh geometry={res.cylTableGeo} material={res.woodMat} position={[0, 0.85, 0]} scale={[0.69, 0.92, 0.69]} renderOrder={1} />
        <mesh geometry={res.tableLegGeo} material={res.chairMat} position={[0, 0.42, 0]} />
        <mesh geometry={res.tableBaseGeo} material={res.chairMat} position={[0, 0.03, 0]} scale={[0.8, 1, 0.8]} />
      </group>

      {/* --- SLEEK ROUNDED LAPTOP WITH BAKERY WEBSITE UI + KEYBOARD --- */}
      <group position={[laptopX, laptopY, laptopZ]} rotation={[0, laptopRotY, 0]}>
        <mesh geometry={res.laptopBaseGeo} material={res.inkMat} />
        <mesh geometry={res.laptopBaseGeo} material={res.creamMat} scale={[0.96, 0.92, 0.96]} renderOrder={1} />
        <mesh geometry={res.laptopKbGeo} material={res.kbMat} position={[0, 0.024, 0.01]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} />
        <group position={[0, 0.02, -0.25]} rotation={[lidAngle, 0, 0]}>
          <group position={[0, 0.26, 0]}>
            <mesh geometry={res.laptopLidGeo} material={res.inkMat} />
            <mesh geometry={res.laptopLidGeo} material={res.phoneMetalMat} scale={[0.96, 0.96, 0.92]} renderOrder={1} />
            <mesh geometry={res.laptopScreenGeo} material={res.siteScreenMat} position={[0, 0, 0.021]} renderOrder={2} />
          </group>
        </group>
      </group>
    </group>
  );
};
