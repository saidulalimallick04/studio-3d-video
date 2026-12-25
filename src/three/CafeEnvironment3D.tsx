import React, { useMemo } from "react";
import * as THREE from "three";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "./toonMaterials";
import { lerp } from "./easing";

export interface CafeEnvironmentProps {
  timeSec: number;
  /** 0 = cozy warm cafe amber, 1 = brighter relief daylight */
  lightMood: number;
  /** 0 = still, 1 = vibrating table phone */
  phoneBuzz: number;
  /** 0..6 stacking 3D comic notification pop-ups above phone */
  notifCount: number;
  /** 0 = cold coffee (no steam), 1 = steaming hot coffee */
  coffeeSteam: number;
  /** 0 = closed/hidden on side, 1 = open showing bakery website UI */
  laptopOpen: number;
  /** Aap's walk progress from next table (0) to main table (1) */
  aapProgress: number;
}

const InkBox: React.FC<{
  size: [number, number, number];
  position: [number, number, number];
  rotation?: [number, number, number];
  mat: THREE.Material;
  inkMat: THREE.Material;
  stickerMat?: THREE.Material;
}> = ({ size, position, rotation = [0, 0, 0], mat, inkMat, stickerMat }) => {
  const geo = useMemo(() => ensureSmoothNormals(new THREE.BoxGeometry(...size)), [size[0], size[1], size[2]]);
  return (
    <group position={position} rotation={rotation}>
      {stickerMat && <mesh geometry={geo} material={stickerMat} renderOrder={-6} />}
      <mesh geometry={geo} material={inkMat} renderOrder={0} />
      <mesh geometry={geo} material={mat} renderOrder={2} />
    </group>
  );
};

/**
 * Full 360° cozy cel-shaded 3D cafe world for A-roll & B-roll cinematography:
 * - Warm wood floor, wainscoting walls, bakery poster, window light, hanging lamps
 * - Main cafe table + chairs + neighboring table where Aap starts
 * - Two ceramic coffee cups (Bhai's steam dies out when cold!)
 * - Behen's vibrating smartphone + 3D stacking notification pop-up cards
 * - Aap's laptop opening to show a crisp bakery website UI with menu/prices/ORDER button
 */
export const CafeEnvironment3D: React.FC<CafeEnvironmentProps> = ({
  timeSec,
  lightMood,
  phoneBuzz,
  notifCount,
  coffeeSteam,
  laptopOpen,
  aapProgress,
}) => {
  const res = useMemo(() => {
    const woodMat = createComicToonMaterial({ color: "#8C6242", shadowColor: "#6B472D", deepShadowColor: "#422A19" });
    const floorMat = createComicToonMaterial({ color: "#B8936E", shadowColor: "#9A7553", deepShadowColor: "#6D4F35" });
    const wallWarmMat = createComicToonMaterial({ color: "#E6D6BF", shadowColor: "#CBB69A", deepShadowColor: "#A38D71" });
    const wainscotMat = createComicToonMaterial({ color: "#7B5B45", shadowColor: "#5E4332", deepShadowColor: "#3D2A1F" });
    const chairMat = createComicToonMaterial({ color: "#5C4334", shadowColor: "#422F24", deepShadowColor: "#281C15" });
    const creamMat = createComicToonMaterial({ color: "#F6EFE4", shadowColor: "#D8CEBF", deepShadowColor: "#AFA391" });
    const accentMat = createComicToonMaterial({ color: "#D97E3E", shadowColor: "#B35E26", deepShadowColor: "#7A3B12" });
    const sageMat = createComicToonMaterial({ color: "#5D8067", shadowColor: "#3E5B47", deepShadowColor: "#283E2F" });
    const coffeeMat = createComicToonMaterial({ color: "#6F4326", shadowColor: "#4A2A15", deepShadowColor: "#2B170A" });
    const phoneBodyMat = createComicToonMaterial({ color: "#1C1B1E", shadowColor: "#111013", deepShadowColor: "#09080A" });
    const lampShadeMat = createComicToonMaterial({ color: "#36312D", shadowColor: "#231F1D", deepShadowColor: "#141210" });
    const bulbMat = new THREE.MeshBasicMaterial({ color: "#FFE3A6" });
    const steamMat = new THREE.MeshBasicMaterial({ color: "#FAF5EE", transparent: true, opacity: 0.9 });
    const windowGlowMat = new THREE.MeshBasicMaterial({ color: "#FFF2D4" });
    const phoneScreenMat = new THREE.MeshBasicMaterial({ color: "#FAF6F0" });
    const notifRedMat = new THREE.MeshBasicMaterial({ color: "#E05246" });
    const notifAmberMat = new THREE.MeshBasicMaterial({ color: "#E89A3E" });
    const siteBgMat = new THREE.MeshBasicMaterial({ color: "#FFF9F1" });
    const siteGreenMat = new THREE.MeshBasicMaterial({ color: "#3A9455" });
    const siteHeaderMat = new THREE.MeshBasicMaterial({ color: "#C96A32" });
    const siteCardMat = new THREE.MeshBasicMaterial({ color: "#EEDCC8" });
    const inkMat = createInkOutlineMaterial("#0B0908", 0.018, 0);
    const thickInk = createInkOutlineMaterial("#0B0908", 0.025, 0);

    const cylTableGeo = ensureSmoothNormals(new THREE.CylinderGeometry(1.05, 1.05, 0.1, 28));
    const tableLegGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.08, 0.1, 0.85, 12));
    const tableBaseGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.45, 0.48, 0.06, 18));
    const cupGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.12, 0.095, 0.22, 18));
    const cupRimGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.115, 0.014, 8, 18));
    const handleGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.065, 0.016, 8, 14, Math.PI * 1.15));
    const liquidGeo = new THREE.CircleGeometry(0.105, 16);
    const saucerGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.18, 0.14, 0.03, 18));
    const steamGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.022, 0.11, 5, 8));
    const phoneGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.24, 0.025, 0.44));
    const phoneScreenGeo = new THREE.PlaneGeometry(0.2, 0.38);
    const notifGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.38, 0.13, 0.03));
    const notifBadgeGeo = new THREE.PlaneGeometry(0.07, 0.07);
    const notifBarGeo = new THREE.PlaneGeometry(0.22, 0.03);
    const lampGeo = ensureSmoothNormals(new THREE.ConeGeometry(0.48, 0.34, 18, 1, true));
    const lampCordGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.8, 8);
    const bulbGeo = new THREE.SphereGeometry(0.12, 12, 10);
    const potGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.28, 0.2, 0.44, 16));
    const leafGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.28, 12, 10));
    const laptopBaseGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.76, 0.04, 0.5));
    const laptopLidGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.76, 0.5, 0.04));
    const laptopScreenGeo = new THREE.PlaneGeometry(0.68, 0.42);
    const siteBarGeo = new THREE.PlaneGeometry(0.58, 0.09);
    const siteCardGeo = new THREE.PlaneGeometry(0.17, 0.19);
    const siteBtnGeo = new THREE.PlaneGeometry(0.32, 0.075);

    const siteTex = (() => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 320;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#FFF8EE";
        ctx.fillRect(0, 0, 512, 320);
        // Header bar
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
        // 3 menu cards with prices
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
        // Bright ORDER button
        ctx.fillStyle = "#2E8B4B";
        ctx.strokeStyle = "#0B0908";
        ctx.lineWidth = 4;
        ctx.fillRect(146, 254, 220, 48);
        ctx.strokeRect(146, 254, 220, 48);
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.font = "bold 24px Inter, sans-serif";
        ctx.fillText("ORDER NOW", 256, 286);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    })();
    const siteScreenMat = new THREE.MeshBasicMaterial({ map: siteTex });

    return {
      woodMat,
      floorMat,
      wallWarmMat,
      wainscotMat,
      chairMat,
      creamMat,
      accentMat,
      sageMat,
      coffeeMat,
      phoneBodyMat,
      lampShadeMat,
      bulbMat,
      steamMat,
      windowGlowMat,
      phoneScreenMat,
      notifRedMat,
      notifAmberMat,
      siteBgMat,
      siteGreenMat,
      siteHeaderMat,
      siteCardMat,
      siteScreenMat,
      inkMat,
      thickInk,
      cylTableGeo,
      tableLegGeo,
      tableBaseGeo,
      cupGeo,
      cupRimGeo,
      handleGeo,
      liquidGeo,
      saucerGeo,
      steamGeo,
      phoneGeo,
      phoneScreenGeo,
      notifGeo,
      notifBadgeGeo,
      notifBarGeo,
      lampGeo,
      lampCordGeo,
      bulbGeo,
      potGeo,
      leafGeo,
      laptopBaseGeo,
      laptopLidGeo,
      laptopScreenGeo,
      siteBarGeo,
      siteCardGeo,
      siteBtnGeo,
    };
  }, []);

  // Phone buzz vibration offset
  const buzzX = phoneBuzz > 0 ? Math.sin(timeSec * 65) * 0.022 * phoneBuzz : 0;
  const buzzZ = phoneBuzz > 0 ? Math.cos(timeSec * 52) * 0.015 * phoneBuzz : 0;
  const buzzRot = phoneBuzz > 0 ? Math.sin(timeSec * 58) * 0.08 * phoneBuzz : 0;

  // Laptop position follows Aap walking in from next table to main table
  const laptopX = lerp(2.55, 0.05, aapProgress);
  const laptopY = lerp(0.92, 0.91, aapProgress);
  const laptopZ = lerp(-0.55, -0.05, aapProgress);
  const laptopRotY = lerp(-0.7, 0.08, aapProgress);
  const lidAngle = lerp(-1.45, -0.22, laptopOpen);

  // Dynamic sunlight brightness tint as Scene 3 arrives
  const windowColor = new THREE.Color("#FDE4B6").lerp(new THREE.Color("#FFFDF2"), lightMood);
  res.windowGlowMat.color.copy(windowColor);
  res.steamMat.opacity = Math.max(0, coffeeSteam * 0.92);

  const renderCup = (pos: [number, number, number], showSteam: boolean) => (
    <group position={pos}>
      <mesh geometry={res.saucerGeo} material={res.inkMat} position={[0, 0.015, 0]} />
      <mesh geometry={res.saucerGeo} material={res.creamMat} position={[0, 0.015, 0]} scale={[0.95, 0.9, 0.95]} renderOrder={1} />
      <mesh geometry={res.cupGeo} material={res.inkMat} position={[0, 0.13, 0]} />
      <mesh geometry={res.cupGeo} material={res.creamMat} position={[0, 0.13, 0]} scale={[0.92, 0.92, 0.92]} renderOrder={1} />
      <mesh geometry={res.cupRimGeo} material={res.accentMat} position={[0, 0.23, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={2} />
      <mesh geometry={res.liquidGeo} material={res.coffeeMat} position={[0, 0.225, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} />
      <mesh geometry={res.handleGeo} material={res.accentMat} position={[0.11, 0.13, 0]} rotation={[0, 0, -Math.PI * 0.56]} renderOrder={2} />
      {showSteam &&
        coffeeSteam > 0.05 &&
        [-0.04, 0.03].map((sx, i) => {
          const cycle = (timeSec * 0.9 + i * 0.45) % 1;
          const sy = 0.28 + cycle * 0.34;
          const sc = (Math.sin(cycle * Math.PI) * 0.8 + 0.15) * coffeeSteam;
          return (
            <mesh
              key={i}
              geometry={res.steamGeo}
              material={res.steamMat}
              position={[sx + Math.sin(timeSec * 3 + i * 2) * 0.025, sy, 0]}
              scale={[sc * 0.7, sc, sc * 0.7]}
              renderOrder={4}
            />
          );
        })}
    </group>
  );

  return (
    <group>
      {/* --- FLOOR & WALLS --- */}
      <InkBox size={[14, 0.18, 12]} position={[0, -0.09, 0]} mat={res.floorMat} inkMat={res.inkMat} />
      {/* Back cafe wall */}
      <InkBox size={[14, 5.6, 0.22]} position={[0, 2.75, -3.4]} mat={res.wallWarmMat} inkMat={res.inkMat} />
      <InkBox size={[14, 1.35, 0.26]} position={[0, 0.65, -3.38]} mat={res.wainscotMat} inkMat={res.inkMat} />
      {/* Side cafe wall */}
      <InkBox size={[0.22, 5.6, 12]} position={[-5.2, 2.75, 0]} mat={res.wallWarmMat} inkMat={res.inkMat} />
      <InkBox size={[0.26, 1.35, 12]} position={[-5.18, 0.65, 0]} mat={res.wainscotMat} inkMat={res.inkMat} />

      {/* Warm Cafe Window */}
      <group position={[-2.2, 2.45, -3.26]}>
        <InkBox size={[2.25, 1.9, 0.08]} position={[0, 0, 0]} mat={res.chairMat} inkMat={res.inkMat} />
        <mesh position={[0, 0, 0.05]} material={res.windowGlowMat}>
          <planeGeometry args={[1.95, 1.62]} />
        </mesh>
        <InkBox size={[0.08, 1.7, 0.1]} position={[0, 0, 0.04]} mat={res.chairMat} inkMat={res.inkMat} />
        <InkBox size={[2.0, 0.08, 0.1]} position={[0, 0, 0.04]} mat={res.chairMat} inkMat={res.inkMat} />
      </group>

      {/* Framed Bakery Menu Board on Back Wall */}
      <group position={[1.7, 2.45, -3.24]}>
        <InkBox size={[2.1, 1.45, 0.08]} position={[0, 0, 0]} mat={res.chairMat} inkMat={res.inkMat} />
        <mesh position={[0, 0, 0.05]} material={res.sageMat}>
          <planeGeometry args={[1.85, 1.2]} />
        </mesh>
        <mesh position={[0, 0.32, 0.06]} material={res.creamMat}><planeGeometry args={[1.3, 0.1]} /></mesh>
        <mesh position={[-0.15, 0.06, 0.06]} material={res.creamMat}><planeGeometry args={[1.0, 0.07]} /></mesh>
        <mesh position={[-0.2, -0.18, 0.06]} material={res.creamMat}><planeGeometry args={[0.9, 0.07]} /></mesh>
        <mesh position={[0.45, -0.22, 0.06]} material={res.accentMat}><circleGeometry args={[0.2, 14]} /></mesh>
      </group>

      {/* Hanging Pendant Lamps raised cleanly above eagle-view camera */}
      {[-0.2, 2.55].map((lx, idx) => (
        <group key={idx} position={[lx, 4.55, idx === 0 ? -0.35 : -0.95]}>
          <mesh geometry={res.lampCordGeo} material={res.inkMat} position={[0, 0.9, 0]} />
          <mesh geometry={res.lampGeo} material={res.thickInk} />
          <mesh geometry={res.lampGeo} material={res.lampShadeMat} scale={[0.96, 0.96, 0.96]} renderOrder={1} />
          <mesh geometry={res.bulbGeo} material={res.bulbMat} position={[0, -0.16, 0]} />
        </group>
      ))}

      {/* Cozy Corner Potted Plant */}
      <group position={[-3.45, 0, -2.0]}>
        <mesh geometry={res.potGeo} material={res.inkMat} position={[0, 0.22, 0]} />
        <mesh geometry={res.potGeo} material={res.accentMat} position={[0, 0.22, 0]} scale={[0.92, 0.94, 0.92]} renderOrder={1} />
        <mesh geometry={res.leafGeo} material={res.sageMat} position={[-0.18, 0.72, 0]} scale={[1.1, 0.9, 1.0]} renderOrder={2} />
        <mesh geometry={res.leafGeo} material={res.sageMat} position={[0.18, 0.85, 0.08]} scale={[0.95, 1.1, 0.95]} renderOrder={2} />
        <mesh geometry={res.leafGeo} material={res.sageMat} position={[0.02, 1.05, -0.05]} scale={[0.85, 0.85, 0.85]} renderOrder={2} />
      </group>

      {/* --- MAIN CAFE TABLE --- */}
      <group position={[0, 0, 0]}>
        <mesh geometry={res.cylTableGeo} material={res.thickInk} position={[0, 0.85, 0]} />
        <mesh geometry={res.cylTableGeo} material={res.woodMat} position={[0, 0.85, 0]} scale={[0.97, 0.9, 0.97]} renderOrder={1} />
        <mesh geometry={res.tableLegGeo} material={res.chairMat} position={[0, 0.42, 0]} />
        <mesh geometry={res.tableBaseGeo} material={res.chairMat} position={[0, 0.03, 0]} />

        {/* Behen's Chair (Left) */}
        <group position={[-1.42, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <InkBox size={[0.68, 0.08, 0.65]} position={[0, 0.46, 0]} mat={res.chairMat} inkMat={res.inkMat} />
          <InkBox size={[0.68, 0.72, 0.08]} position={[0, 0.82, -0.3]} mat={res.chairMat} inkMat={res.inkMat} />
        </group>

        {/* Bhai's Chair (Right) */}
        <group position={[1.42, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <InkBox size={[0.68, 0.08, 0.65]} position={[0, 0.46, 0]} mat={res.chairMat} inkMat={res.inkMat} />
          <InkBox size={[0.68, 0.72, 0.08]} position={[0, 0.82, -0.3]} mat={res.chairMat} inkMat={res.inkMat} />
        </group>

        {/* Two Coffee Cups */}
        {renderCup([-0.46, 0.9, -0.26], true)}
        {renderCup([0.52, 0.9, 0.16], coffeeSteam > 0.15)}

        {/* Behen's Smartphone + Vibrating Buzz + Stacking 3D Notification Pop-ups */}
        <group position={[-0.42 + buzzX, 0.915, 0.28 + buzzZ]} rotation={[0, 0.38 + buzzRot, 0]}>
          <mesh geometry={res.phoneGeo} material={res.thickInk} />
          <mesh geometry={res.phoneGeo} material={res.phoneBodyMat} scale={[0.94, 0.94, 0.94]} renderOrder={1} />
          <mesh geometry={res.phoneScreenGeo} material={res.phoneScreenMat} position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} />
          {/* Tiny order chat lines on screen */}
          <mesh position={[0, 0.019, -0.09]} rotation={[-Math.PI / 2, 0, 0]} material={res.accentMat} renderOrder={3}><planeGeometry args={[0.14, 0.045]} /></mesh>
          <mesh position={[-0.01, 0.019, 0.01]} rotation={[-Math.PI / 2, 0, 0]} material={res.siteCardMat} renderOrder={3}><planeGeometry args={[0.13, 0.045]} /></mesh>
          <mesh position={[0.01, 0.019, 0.1]} rotation={[-Math.PI / 2, 0, 0]} material={res.notifRedMat} renderOrder={3}><planeGeometry args={[0.14, 0.04]} /></mesh>

          {/* Stacking 3D Comic Notification Pop-up Cards (Chaos Scene 2!) */}
          {Array.from({ length: notifCount }).map((_, idx) => {
            const floatY = 0.26 + idx * 0.19 + Math.sin(timeSec * 6 + idx * 1.4) * 0.018;
            const tiltX = -0.22;
            const shiftX = (idx % 2 === 0 ? -1 : 1) * 0.08;
            return (
              <group key={idx} position={[shiftX, floatY, -0.05]} rotation={[tiltX, 0, (idx % 2 === 0 ? -0.06 : 0.05)]}>
                <mesh geometry={res.notifGeo} material={res.thickInk} />
                <mesh geometry={res.notifGeo} material={res.creamMat} scale={[0.95, 0.9, 0.9]} renderOrder={1} />
                <mesh
                  geometry={res.notifBadgeGeo}
                  material={idx % 2 === 0 ? res.notifRedMat : res.notifAmberMat}
                  position={[-0.12, 0, 0.018]}
                  renderOrder={2}
                />
                <mesh geometry={res.notifBarGeo} material={res.phoneBodyMat} position={[0.06, 0.018, 0.018]} renderOrder={2} />
                <mesh geometry={res.notifBarGeo} material={res.siteCardMat} position={[0.04, -0.028, 0.018]} scale={[0.75, 0.75, 1]} renderOrder={2} />
              </group>
            );
          })}
        </group>
      </group>

      {/* --- NEIGHBORING CAFE TABLE (where Aap sits initially) --- */}
      <group position={[2.85, 0, -0.95]}>
        <mesh geometry={res.cylTableGeo} material={res.thickInk} position={[0, 0.85, 0]} scale={[0.72, 1, 0.72]} />
        <mesh geometry={res.cylTableGeo} material={res.woodMat} position={[0, 0.85, 0]} scale={[0.69, 0.9, 0.69]} renderOrder={1} />
        <mesh geometry={res.tableLegGeo} material={res.chairMat} position={[0, 0.42, 0]} />
        <mesh geometry={res.tableBaseGeo} material={res.chairMat} position={[0, 0.03, 0]} scale={[0.8, 1, 0.8]} />
      </group>

      {/* --- AAP'S LAPTOP WITH BAKERY WEBSITE UI --- */}
      <group position={[laptopX, laptopY, laptopZ]} rotation={[0, laptopRotY, 0]}>
        <mesh geometry={res.laptopBaseGeo} material={res.inkMat} />
        <mesh geometry={res.laptopBaseGeo} material={res.creamMat} scale={[0.96, 0.9, 0.96]} renderOrder={1} />
        <group position={[0, 0.02, -0.24]} rotation={[lidAngle, 0, 0]}>
          <group position={[0, 0.25, 0]}>
            <mesh geometry={res.laptopLidGeo} material={res.inkMat} />
            <mesh geometry={res.laptopLidGeo} material={res.phoneBodyMat} scale={[0.96, 0.96, 0.9]} renderOrder={1} />
            {/* Crisp CanvasTexture bakery website screen */}
            <mesh geometry={res.laptopScreenGeo} material={res.siteScreenMat} position={[0, 0, 0.025]} renderOrder={2} />
          </group>
        </group>
      </group>
    </group>
  );
};
