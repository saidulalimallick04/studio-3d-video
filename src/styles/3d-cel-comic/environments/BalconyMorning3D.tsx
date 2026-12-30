import React, { useMemo } from "react";
import * as THREE from "three";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "../materials/toonMaterials";
import { clamp01, easeOutBack, lerp } from "../../../shared/easing";

export interface BalconyMorningProps {
  timeSec: number;
  beatProgress: number;
  lightMood: number;
  phoneBuzz: number;
  notifCount: number;
  phoneFlip: number;
  coffeeSteam: number;
}

const NOTIF_ALERTS = [
  { name: "Riya", msg: "Reply toh kar!", time: "now", badge: "#D95F59" },
  { name: "Kabir", msg: "Seen karke chhod diya?", time: "now", badge: "#3E7BA6" },
  { name: "Neha", msg: "Busy hai kya yaar?", time: "1m", badge: "#3D8E63" },
  { name: "Riya", msg: "Hello?? Sun rahi hai?", time: "1m", badge: "#D95F59" },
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
 * Dual-wall sunlit morning balcony 3D environment for Day 1 ("The Blue Tick").
 * Coordinate convention:
 * - Meera sits at [0, 0, -1.02] facing +Z (out toward the balcony railing & sunrise skyline).
 * - Balcony table stands at [0, 0, 0.06] with tabletop surface at y = 0.90.
 * - ALL interactive props (smartphone screen, notification stack, journal pages) face -Z (Meera's side).
 * - Dual-wall enclosure ensures zero empty voids from both back-corner/OTS and front reverse camera angles.
 */
export const BalconyMorning3D: React.FC<BalconyMorningProps> = ({
  timeSec,
  beatProgress,
  lightMood,
  phoneBuzz,
  notifCount,
  phoneFlip,
  coffeeSteam,
}) => {
  const res = useMemo(() => {
    // 1. Warm terracotta & cream geometric tiled balcony floor
    const tileTex = makeCanvasTexture(512, 512, (ctx) => {
      ctx.fillStyle = "#DFC3A6";
      ctx.fillRect(0, 0, 512, 512);
      const step = 128;
      for (let gx = 0; gx < 4; gx++) {
        for (let gy = 0; gy < 4; gy++) {
          const isAlt = (gx + gy) % 2 === 0;
          ctx.fillStyle = isAlt ? "#D4AD8A" : "#E9D4BC";
          ctx.fillRect(gx * step + 4, gy * step + 4, step - 8, step - 8);
          ctx.strokeStyle = "rgba(88, 56, 36, 0.22)";
          ctx.lineWidth = 4;
          ctx.strokeRect(gx * step + 4, gy * step + 4, step - 8, step - 8);
          // Subtle inner diamond accent
          ctx.fillStyle = isAlt ? "rgba(182, 118, 82, 0.25)" : "rgba(255, 248, 236, 0.35)";
          ctx.beginPath();
          ctx.moveTo(gx * step + 64, gy * step + 28);
          ctx.lineTo(gx * step + 100, gy * step + 64);
          ctx.lineTo(gx * step + 64, gy * step + 100);
          ctx.lineTo(gx * step + 28, gy * step + 64);
          ctx.closePath();
          ctx.fill();
        }
      }
    });
    tileTex.wrapS = THREE.RepeatWrapping;
    tileTex.wrapT = THREE.RepeatWrapping;
    tileTex.repeat.set(3, 3);
    const floorMat = new THREE.MeshBasicMaterial({ map: tileTex });

    // 2. Warm honey-oak wood-grain tabletop
    const woodTex = makeCanvasTexture(512, 256, (ctx) => {
      ctx.fillStyle = "#9C6D49";
      ctx.fillRect(0, 0, 512, 256);
      for (let y = 0; y < 256; y += 22) {
        ctx.fillStyle = y % 44 === 0 ? "#916341" : "#A67752";
        ctx.fillRect(0, y, 512, 18);
        ctx.strokeStyle = "rgba(56, 30, 14, 0.2)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y + 6);
        ctx.bezierCurveTo(170, y + 1, 340, y + 13, 512, y + 5);
        ctx.stroke();
      }
    });
    const tableTopMat = new THREE.MeshBasicMaterial({ map: woodTex });

    // 3. Sunrise city skyline backdrop (painted cel-comic style, cool-amber -> golden bloom via color tint)
    const skyTex = makeCanvasTexture(1024, 768, (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 768);
      grad.addColorStop(0, "#7FA3C7");
      grad.addColorStop(0.38, "#E3B89B");
      grad.addColorStop(0.68, "#F8CA92");
      grad.addColorStop(1, "#FCE6BD");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 768);

      // Soft sun orb + halo
      const sunGrad = ctx.createRadialGradient(690, 415, 18, 690, 415, 220);
      sunGrad.addColorStop(0, "#FFF9E4");
      sunGrad.addColorStop(0.35, "rgba(255, 222, 152, 0.85)");
      sunGrad.addColorStop(1, "rgba(255, 210, 140, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(420, 160, 540, 510);

      // Soft cel clouds
      ctx.fillStyle = "rgba(255, 246, 232, 0.82)";
      const drawCloud = (cx: number, cy: number, s: number) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 34 * s, 0, Math.PI * 2);
        ctx.arc(cx + 36 * s, cy - 10 * s, 40 * s, 0, Math.PI * 2);
        ctx.arc(cx + 78 * s, cy - 2 * s, 32 * s, 0, Math.PI * 2);
        ctx.arc(cx + 106 * s, cy + 8 * s, 22 * s, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(130, 165, 1.05);
      drawCloud(470, 210, 0.85);
      drawCloud(760, 150, 0.92);

      // Distant pastel city ridge
      ctx.fillStyle = "#B7A6B2";
      const farBldgs = [
        [0, 470, 110], [100, 430, 90], [180, 460, 130], [300, 415, 95],
        [385, 455, 120], [495, 400, 105], [590, 465, 120], [700, 438, 100],
        [790, 410, 115], [895, 452, 135],
      ];
      farBldgs.forEach(([bx, by, bw]) => {
        ctx.fillRect(bx, by, bw, 768 - by);
      });

      // Midground sunlit buildings with tiny warm windows
      const midBldgs = [
        [20, 505, 120, "#9E7E7D"], [165, 480, 110, "#B0897D"], [320, 515, 135, "#947475"],
        [490, 485, 115, "#AA8276"], [645, 520, 110, "#8E7072"], [785, 478, 125, "#A57C72"],
      ] as const;
      midBldgs.forEach(([bx, by, bw, col]) => {
        ctx.fillStyle = col;
        ctx.fillRect(bx, by, bw, 768 - by);
        ctx.fillStyle = "rgba(255, 224, 164, 0.55)";
        for (let wy = by + 22; wy < 680; wy += 32) {
          for (let wx = bx + 16; wx < bx + bw - 20; wx += 26) {
            ctx.fillRect(wx, wy, 12, 16);
          }
        }
      });

      // Subtle treetop silhouettes along base
      ctx.fillStyle = "#5B7458";
      for (let tx = 0; tx < 1060; tx += 72) {
        ctx.beginPath();
        ctx.arc(tx, 695 + ((tx * 13) % 24), 48, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex });

    // 4. Sliding glass balcony door interior view (behind Meera on the -Z apartment wall)
    const doorTex = makeCanvasTexture(512, 640, (ctx) => {
      const bg = ctx.createLinearGradient(0, 0, 0, 640);
      bg.addColorStop(0, "#6E5A4C");
      bg.addColorStop(1, "#4A3A31");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 640);
      // Soft framed art inside apartment
      ctx.fillStyle = "#D8C0A2";
      ctx.fillRect(92, 130, 128, 162);
      ctx.fillStyle = "#C97A6B";
      ctx.beginPath();
      ctx.arc(156, 206, 36, 0, Math.PI * 2);
      ctx.fill();
      // Warm hanging lamp glow
      const lg = ctx.createRadialGradient(340, 160, 12, 340, 160, 150);
      lg.addColorStop(0, "rgba(255, 224, 158, 0.7)");
      lg.addColorStop(1, "rgba(255, 224, 158, 0)");
      ctx.fillStyle = lg;
      ctx.fillRect(190, 20, 300, 300);
      ctx.fillStyle = "#2E2520";
      ctx.fillRect(0, 470, 512, 170);
      // Glass diagonal sheen streaks
      ctx.fillStyle = "rgba(255, 250, 240, 0.14)";
      ctx.beginPath();
      ctx.moveTo(40, 0);
      ctx.lineTo(130, 0);
      ctx.lineTo(0, 320);
      ctx.lineTo(0, 210);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(310, 0);
      ctx.lineTo(355, 0);
      ctx.lineTo(175, 420);
      ctx.lineTo(130, 420);
      ctx.closePath();
      ctx.fill();
    });
    const doorGlassMat = new THREE.MeshBasicMaterial({ map: doorTex });

    // 5. Chai / morning coffee surface CanvasTexture (warm masala chai foam)
    const chaiTex = makeCanvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = "#A96E42";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#BE8354";
      ctx.beginPath();
      ctx.arc(128, 128, 102, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(252, 240, 222, 0.75)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(128, 128, 66, 0.35, Math.PI * 1.65);
      ctx.stroke();
      ctx.fillStyle = "#FCEFE0";
      ctx.beginPath();
      ctx.arc(110, 122, 18, 0, Math.PI * 2);
      ctx.arc(146, 122, 18, 0, Math.PI * 2);
      ctx.moveTo(94, 130);
      ctx.lineTo(128, 170);
      ctx.lineTo(162, 130);
      ctx.fill();
    });
    const chaiSurfaceMat = new THREE.MeshBasicMaterial({ map: chaiTex });

    // 6. Open journal lined pages CanvasTexture
    const journalTex = makeCanvasTexture(512, 340, (ctx) => {
      ctx.fillStyle = "#FBF3E4";
      ctx.fillRect(0, 0, 512, 340);
      // Center binding crease
      const crease = ctx.createLinearGradient(236, 0, 276, 0);
      crease.addColorStop(0, "rgba(85, 58, 36, 0)");
      crease.addColorStop(0.5, "rgba(85, 58, 36, 0.25)");
      crease.addColorStop(1, "rgba(85, 58, 36, 0)");
      ctx.fillStyle = crease;
      ctx.fillRect(236, 0, 40, 340);
      // Subtle ruled lines + handwritten notes
      ctx.strokeStyle = "rgba(130, 118, 108, 0.3)";
      ctx.lineWidth = 2;
      for (let ly = 56; ly < 306; ly += 28) {
        ctx.beginPath();
        ctx.moveTo(28, ly);
        ctx.lineTo(234, ly);
        ctx.moveTo(278, ly);
        ctx.lineTo(484, ly);
        ctx.stroke();
      }
      ctx.fillStyle = "#5C473C";
      ctx.font = "italic bold 22px Inter, sans-serif";
      ctx.fillText("Monday", 32, 42);
      ctx.fillText("Breathe.", 286, 80);
      ctx.fillStyle = "#8C7667";
      ctx.font = "italic 18px Inter, sans-serif";
      ctx.fillText("slow morning", 32, 82);
      ctx.fillText("warm chai", 32, 110);
      ctx.fillText("quiet mind...", 286, 110);
      // Cute tiny sun doodle
      ctx.strokeStyle = "#D98A4E";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(415, 225, 22, 0, Math.PI * 2);
      ctx.stroke();
    });
    const journalPageMat = new THREE.MeshBasicMaterial({ map: journalTex });

    // 7. Crisp Smartphone Blue-Tick Chat Screen CanvasTexture (with unmistakable ✓✓ blue ticks!)
    const phoneScreenTex = makeCanvasTexture(300, 600, (ctx) => {
      ctx.fillStyle = "#ECE5DD";
      ctx.fillRect(0, 0, 300, 600);
      // Top WhatsApp green header
      ctx.fillStyle = "#0F5142";
      ctx.fillRect(0, 0, 300, 104);
      // Dynamic island
      ctx.fillStyle = "#0B0908";
      ctx.beginPath();
      ctx.roundRect(106, 12, 88, 24, 12);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 17px Inter, sans-serif";
      ctx.fillText("07:18", 18, 30);
      ctx.textAlign = "right";
      ctx.fillText("82%", 282, 30);
      ctx.textAlign = "left";
      // Avatar + contact name
      ctx.fillStyle = "#E06D65";
      ctx.beginPath();
      ctx.arc(38, 72, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 20px Inter, sans-serif";
      ctx.fillText("R", 31, 79);
      ctx.font = "bold 25px Inter, sans-serif";
      ctx.fillText("Riya", 68, 72);
      ctx.fillStyle = "#B7DFD2";
      ctx.font = "16px Inter, sans-serif";
      ctx.fillText("typing...", 68, 93);

      // Chat messages with bold blue double-ticks ✓✓
      const drawTicks = (x: number, y: number, blue: boolean) => {
        ctx.strokeStyle = blue ? "#2196F3" : "#7D8B86";
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 6, y + 6);
        ctx.lineTo(x + 15, y - 4);
        ctx.moveTo(x + 8, y);
        ctx.lineTo(x + 14, y + 6);
        ctx.lineTo(x + 23, y - 4);
        ctx.stroke();
      };

      // Incoming bubbles
      const inBubbles = [
        { txt: "Good morning!!", y: 126, w: 186 },
        { txt: "Reply toh kar!", y: 194, w: 174 },
        { txt: "Seen karke chhod", y: 344, w: 214 },
        { txt: "diya? Hello??", y: 400, w: 168 },
      ];
      inBubbles.forEach((b) => {
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "rgba(0,0,0,0.09)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(16, b.y, b.w, 48, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#1E1B18";
        ctx.font = "bold 20px Inter, sans-serif";
        ctx.fillText(b.txt, 30, b.y + 31);
      });

      // Highlighted Meera "seen" outgoing bubble with prominent blue ticks ✓✓
      ctx.fillStyle = "#DCF8C6";
      ctx.strokeStyle = "rgba(25, 118, 210, 0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(82, 260, 202, 62, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1E1B18";
      ctx.font = "bold 20px Inter, sans-serif";
      ctx.fillText("Haan, uth gayi", 98, 294);
      drawTicks(242, 302, true);

      // Subtle glowing blue-tick pill highlight at bottom of chat
      ctx.fillStyle = "#E3F2FD";
      ctx.strokeStyle = "#2196F3";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(42, 468, 216, 40, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1565C0";
      ctx.font = "bold 17px Inter, sans-serif";
      ctx.fillText("Read 7:18 AM", 64, 494);
      drawTicks(206, 488, true);

      // Input bar
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(14, 528, 224, 50, 25);
      ctx.fill();
      ctx.fillStyle = "#0F5142";
      ctx.beginPath();
      ctx.arc(262, 553, 22, 0, Math.PI * 2);
      ctx.fill();
    });
    const phoneScreenMat = new THREE.MeshBasicMaterial({ map: phoneScreenTex });

    // 8. Matte-slate phone back texture (camera island + minimal mark) shown after 180° flip!
    const phoneBackTex = makeCanvasTexture(300, 600, (ctx) => {
      ctx.fillStyle = "#3E4A56";
      ctx.fillRect(0, 0, 300, 600);
      // Soft diagonal specular sheen
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath();
      ctx.moveTo(40, 0);
      ctx.lineTo(150, 0);
      ctx.lineTo(25, 600);
      ctx.lineTo(0, 600);
      ctx.closePath();
      ctx.fill();
      // Camera island
      ctx.fillStyle = "#2A333C";
      ctx.strokeStyle = "#161B20";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(24, 26, 118, 128, 24);
      ctx.fill();
      ctx.stroke();
      // Lenses
      const drawLens = (cx: number, cy: number) => {
        ctx.fillStyle = "#11161C";
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#5B6A79";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = "#263B52";
        ctx.beginPath();
        ctx.arc(cx - 5, cy - 5, 7, 0, Math.PI * 2);
        ctx.fill();
      };
      drawLens(56, 58);
      drawLens(56, 118);
      drawLens(108, 88);
      // Flash LED
      ctx.fillStyle = "#F3E3B6";
      ctx.beginPath();
      ctx.arc(108, 52, 8, 0, Math.PI * 2);
      ctx.fill();
      // Subtle calm emblem in center
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(150, 310, 26, 0, Math.PI * 2);
      ctx.stroke();
    });
    const phoneBackMat = new THREE.MeshBasicMaterial({ map: phoneBackTex });

    // 9. Crisp Vertical Notification Pop-Up Cards (Hinglish alerts!)
    const notifMats = NOTIF_ALERTS.map((nm) => {
      const tex = makeCanvasTexture(512, 136, (ctx) => {
        ctx.fillStyle = "#FFFBF4";
        ctx.beginPath();
        ctx.roundRect(5, 5, 502, 126, 28);
        ctx.fill();
        ctx.strokeStyle = "#0B0908";
        ctx.lineWidth = 8;
        ctx.stroke();
        // Avatar circle
        ctx.fillStyle = nm.badge;
        ctx.beginPath();
        ctx.arc(62, 68, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0B0908";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 34px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(nm.name[0], 62, 80);
        // Sender & time
        ctx.textAlign = "left";
        ctx.fillStyle = "#14110F";
        ctx.font = "900 30px Inter, sans-serif";
        ctx.fillText(nm.name, 114, 54);
        ctx.fillStyle = "#7D6F62";
        ctx.font = "700 22px Inter, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(nm.time, 480, 52);
        // Message
        ctx.textAlign = "left";
        ctx.fillStyle = "#2E2723";
        ctx.font = "700 27px Inter, sans-serif";
        ctx.fillText(nm.msg, 114, 98);
      });
      return new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    });

    // Cel materials (tuned crisp ink thicknesses so bevelled props never sprout detached halos!)
    const inkMat = createInkOutlineMaterial("#0B0908", 0.013);
    const propInk = createInkOutlineMaterial("#0B0908", 0.0085);
    const thickInk = createInkOutlineMaterial("#0B0908", 0.016);
    const wallMat = createComicToonMaterial({ color: "#EFE2D0", shadowColor: "#D6C2AA" });
    const parapetMat = createComicToonMaterial({ color: "#E5D5C1", shadowColor: "#C4AF97" });
    const brickMat = createComicToonMaterial({ color: "#B86E55", shadowColor: "#8B4D3A" });
    const railMat = createComicToonMaterial({ color: "#2C2927", shadowColor: "#141210" });
    const woodMat = createComicToonMaterial({ color: "#8C5F3D", shadowColor: "#664227" });
    const chairMat = createComicToonMaterial({ color: "#6B5141", shadowColor: "#4A362B" });
    const cushionMat = createComicToonMaterial({ color: "#D99B8A", shadowColor: "#B77564" });
    const terracottaMat = createComicToonMaterial({ color: "#C86C4C", shadowColor: "#9A4B31", rimColor: "#FFE2BA", rimStrength: 0.25 });
    const creamMat = createComicToonMaterial({ color: "#F8F1E5", shadowColor: "#DDD0BC" });
    const leafMat = createComicToonMaterial({ color: "#5A8E55", shadowColor: "#3A6637" });
    const leafBrightMat = createComicToonMaterial({ color: "#74A863", shadowColor: "#4F7D42" });
    const curtainMat = new THREE.MeshBasicMaterial({ color: "#FFF8EE", transparent: true, opacity: 0.86, side: THREE.DoubleSide });
    const phoneMetalMat = createComicToonMaterial({ color: "#2F3842", shadowColor: "#1B2128", rimColor: "#B6C9DC", rimStrength: 0.25 });
    const chimeMat = createComicToonMaterial({ color: "#D8B064", shadowColor: "#AA833F", rimColor: "#FFF2C8", rimStrength: 0.35 });
    const penMat = createComicToonMaterial({ color: "#3B5566", shadowColor: "#233540" });
    const steamMat = new THREE.MeshBasicMaterial({ color: "#FFF9EE", transparent: true, opacity: 0.72, depthWrite: false });
    const softGlowTex = makeCanvasTexture(256, 256, (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
      g.addColorStop(0, "rgba(255, 228, 166, 0.72)");
      g.addColorStop(0.5, "rgba(255, 222, 148, 0.25)");
      g.addColorStop(1, "rgba(255, 218, 140, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    });
    const glowMat = new THREE.MeshBasicMaterial({ map: softGlowTex, transparent: true, opacity: 0.55, depthWrite: false });
    const sunDiscMat = new THREE.MeshBasicMaterial({ map: softGlowTex, transparent: true, opacity: 0.22, depthWrite: false });
    const inkBackMat = new THREE.MeshBasicMaterial({ color: "#0B0908", side: THREE.BackSide });
    const blackMat = new THREE.MeshBasicMaterial({ color: "#151210" });

    // Geometries
    const tableTopGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(roundedRectShape(1.88, 0.94, 0.08), {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      })
    );
    tableTopGeo.center();
    tableTopGeo.rotateX(-Math.PI / 2);

    const tablePlaneGeo = new THREE.PlaneGeometry(1.78, 0.86);
    const legGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.032, 0.026, 0.88, 12));

    // Smartphone geometry (real bevelled chassis)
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
    phoneBodyGeo.rotateX(-Math.PI / 2);
    const phoneFaceGeo = new THREE.PlaneGeometry(0.236, 0.472);
    const sideBtnGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.012, 0.012, 0.065));
    const notifPlaneGeo = new THREE.PlaneGeometry(0.68, 0.18);

    // Mug + saucer + smooth steam puffs (Cylinder ink drawn via BackSide silhouette mesh so zero corner wings!)
    const saucerGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.18, 0.125, 0.026, 36));
    const cupGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.115, 0.09, 0.20, 36));
    const cupInkGeo = new THREE.CylinderGeometry(0.122, 0.097, 0.206, 36);
    const saucerInkGeo = new THREE.CylinderGeometry(0.19, 0.132, 0.028, 36);
    const rimGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.112, 0.012, 12, 36));
    const handleGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.062, 0.016, 12, 24, Math.PI * 1.15));
    const chaiDiscGeo = new THREE.CircleGeometry(0.106, 32);
    const steamGeo = new THREE.SphereGeometry(0.062, 20, 14);

    // Planters + foliage
    const potGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.22, 0.16, 0.28, 18));
    const leafGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.18, 14, 12));
    const railCylGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.024, 0.024, 1.0, 10));
    const chimeRodGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8));
    const penGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 10));

    return {
      floorMat, tableTopMat, skyMat, doorGlassMat, chaiSurfaceMat, journalPageMat,
      phoneScreenMat, phoneBackMat, notifMats,
      inkMat, propInk, thickInk, inkBackMat, wallMat, parapetMat, brickMat, railMat, woodMat, chairMat, cushionMat,
      terracottaMat, creamMat, leafMat, leafBrightMat, curtainMat, phoneMetalMat, chimeMat, penMat,
      steamMat, glowMat, sunDiscMat, blackMat,
      tableTopGeo, tablePlaneGeo, legGeo,
      phoneBodyGeo, phoneFaceGeo, sideBtnGeo, notifPlaneGeo,
      saucerGeo, cupGeo, cupInkGeo, saucerInkGeo, rimGeo, handleGeo, chaiDiscGeo, steamGeo,
      potGeo, leafGeo, railCylGeo, chimeRodGeo, penGeo,
    };
  }, []);

  // Lighting mood shifts sky tint from slightly muted morning haze -> warm golden sunrise bloom
  const skyTint = new THREE.Color("#C9C7CE").lerp(new THREE.Color("#FFF4DF"), lightMood);
  res.skyMat.color.copy(skyTint);
  res.steamMat.opacity = Math.max(0, coffeeSteam * 0.68);
  res.glowMat.opacity = lerp(0.08, 0.46, lightMood);
  res.sunDiscMat.opacity = lerp(0.0, 0.28, lightMood);

  // Realistic subtle vibration tremor while alerts buzz (ONLY the phone body, NOT floating cards!)
  const buzzActive = phoneFlip < 0.1 ? phoneBuzz : 0;
  const buzzX = buzzActive > 0 ? Math.sin(timeSec * 72) * 0.011 * buzzActive : 0;
  const buzzZ = buzzActive > 0 ? Math.cos(timeSec * 58) * 0.008 * buzzActive : 0;
  const buzzRot = buzzActive > 0 ? Math.sin(timeSec * 64) * 0.032 * buzzActive : 0;

  // Signature 180-degree phone flip arc: lifts cleanly, flips face-down, settles flush on wood!
  const flipE = clamp01(phoneFlip);
  const flipSmooth = flipE * flipE * (3 - 2 * flipE);
  const flipLiftY = Math.sin(flipSmooth * Math.PI) * 0.26;
  const flipRollZ = flipSmooth * Math.PI;
  const flipTiltX = Math.sin(flipSmooth * Math.PI) * -0.18;

  // Gentle morning breeze sway for curtain & wind chime
  const curtainSway = Math.sin(timeSec * 1.45) * 0.055;
  const chimeSway = Math.sin(timeSec * 1.8) * 0.09;

  // Vertical notification stack above phone — rises UPWARD cleanly with gapY = 0.215
  const visibleNotifs = flipE > 0.05 ? 0 : Math.min(notifCount, NOTIF_ALERTS.length);
  const gapY = 0.215;

  return (
    <group>
      {/* --- SKY & LAYERED SUNRISE CITY SKYLINE BACKDROP (+Z horizon) --- */}
      <mesh position={[0, 3.0, 6.2]} rotation={[0, Math.PI, 0]} material={res.skyMat}>
        <planeGeometry args={[16, 10.5]} />
      </mesh>
      {/* Warm atmospheric bloom veil behind balcony railing during peace */}
      <mesh position={[0, 2.2, 3.6]} rotation={[0, Math.PI, 0]} material={res.sunDiscMat}>
        <planeGeometry args={[11, 6]} />
      </mesh>

      {/* --- TILED BALCONY FLOOR & WALL ENCLOSURE (DUAL-WALL NO VOIDS) --- */}
      <InkBox size={[7.6, 0.16, 6.2]} position={[0, -0.08, -0.8]} mat={res.floorMat} inkMat={res.inkMat} />

      {/* Behind Meera (-Z): Warm cream apartment stucco wall + sliding glass balcony door + swaying sheer curtain */}
      <InkBox size={[8.2, 5.2, 0.22]} position={[0, 2.55, -3.2]} mat={res.wallMat} inkMat={res.inkMat} />
      <InkBox size={[8.2, 0.28, 0.28]} position={[0, 0.14, -3.14]} mat={res.parapetMat} inkMat={res.inkMat} />

      {/* Sliding Glass Door behind Meera */}
      <group position={[0.0, 1.82, -3.05]}>
        <InkBox size={[3.2, 3.1, 0.09]} position={[0, 0, 0]} mat={res.chairMat} inkMat={res.inkMat} />
        <mesh position={[0, 0, 0.055]} material={res.doorGlassMat}>
          <planeGeometry args={[2.86, 2.78]} />
        </mesh>
        {/* Center vertical divider */}
        <InkBox size={[0.1, 2.86, 0.11]} position={[0, 0, 0.05]} mat={res.chairMat} inkMat={res.inkMat} />
        {/* Softly swaying sheer curtain on left & right edges */}
        <mesh position={[-1.32, 0.02, 0.14]} rotation={[0, 0.08, curtainSway * 0.6]} material={res.curtainMat}>
          <planeGeometry args={[0.78, 2.94]} />
        </mesh>
        <mesh position={[1.32, 0.02, 0.14]} rotation={[0, -0.08, -curtainSway * 0.5]} material={res.curtainMat}>
          <planeGeometry args={[0.78, 2.94]} />
        </mesh>
      </group>

      {/* Right side (+X = +2.8): Warm terracotta brick pillar + cascading green vines */}
      <InkBox size={[0.68, 5.0, 1.25]} position={[2.85, 2.45, 1.45]} mat={res.brickMat} inkMat={res.inkMat} />
      <InkBox size={[0.24, 5.0, 5.2]} position={[3.05, 2.45, -1.0]} mat={res.wallMat} inkMat={res.inkMat} />
      {[0.4, 0.95, 1.5, 2.05, 2.55].map((vy, idx) => (
        <mesh
          key={idx}
          geometry={res.leafGeo}
          material={idx % 2 === 0 ? res.leafMat : res.leafBrightMat}
          position={[2.45 - Math.sin(idx) * 0.08, vy, 1.2 + Math.cos(idx) * 0.12]}
          scale={[0.85, 0.65, 0.85]}
          renderOrder={2}
        />
      ))}

      {/* Left side (-X = -2.85): Half parapet + wrought-iron railing */}
      <InkBox size={[0.26, 0.62, 5.2]} position={[-2.95, 0.31, -0.8]} mat={res.parapetMat} inkMat={res.inkMat} />
      <InkBox size={[0.1, 0.08, 5.2]} position={[-2.95, 1.22, -0.8]} mat={res.railMat} inkMat={res.inkMat} />

      {/* --- FRONT BALCONY PARAPET & RAILING (+Z = +1.55) --- */}
      <InkBox size={[6.6, 0.52, 0.28]} position={[0, 0.26, 1.55]} mat={res.parapetMat} inkMat={res.inkMat} />
      <InkBox size={[6.6, 0.075, 0.1]} position={[0, 1.2, 1.55]} mat={res.railMat} inkMat={res.inkMat} />
      <InkBox size={[6.6, 0.045, 0.06]} position={[0, 0.88, 1.55]} mat={res.railMat} inkMat={res.inkMat} />
      {[-2.4, -1.8, -1.2, -0.6, 0.0, 0.6, 1.2, 1.8, 2.4].map((rx, i) => (
        <mesh
          key={i}
          geometry={res.railCylGeo}
          material={res.railMat}
          position={[rx, 0.85, 1.55]}
          scale={[0.75, 0.72, 0.75]}
        />
      ))}

      {/* Planter Pots with Lush Morning Greens along Balcony Railing */}
      {[-1.55, 1.38, -2.2].map((px, idx) => (
        <group key={idx} position={[px, 0, idx === 2 ? 0.55 : 1.05]}>
          <mesh geometry={res.potGeo} material={res.inkMat} position={[0, 0.14, 0]} />
          <mesh geometry={res.potGeo} material={res.terracottaMat} position={[0, 0.14, 0]} scale={[0.92, 0.94, 0.92]} renderOrder={1} />
          <mesh geometry={res.leafGeo} material={res.leafMat} position={[-0.08, 0.42, 0]} scale={[1.15, 0.9, 1.0]} renderOrder={2} />
          <mesh geometry={res.leafGeo} material={res.leafBrightMat} position={[0.1, 0.5, 0.05]} scale={[0.95, 0.88, 0.92]} renderOrder={2} />
          <mesh geometry={res.leafGeo} material={res.leafMat} position={[0.0, 0.62, -0.04]} scale={[0.75, 0.8, 0.75]} renderOrder={2} />
        </group>
      ))}

      {/* Corner Brass Wind Chime swaying gently near right pillar */}
      <group position={[1.82, 2.95, 1.1]} rotation={[0, 0, chimeSway]}>
        <mesh geometry={res.potGeo} material={res.woodMat} position={[0, -0.08, 0]} scale={[0.42, 0.16, 0.42]} />
        {[-0.05, 0.0, 0.05].map((cx, idx) => (
          <mesh
            key={idx}
            geometry={res.chimeRodGeo}
            material={res.chimeMat}
            position={[cx, -0.32 - idx * 0.05, idx === 1 ? 0.04 : -0.02]}
            scale={[1, 0.85 + idx * 0.18, 1]}
          />
        ))}
      </group>

      {/* --- MEERA'S CHAIR (seated at z = -1.02 facing +Z) --- */}
      <group position={[0, 0, -1.02]}>
        <InkBox size={[0.74, 0.08, 0.7]} position={[0, 0.45, 0]} mat={res.chairMat} inkMat={res.inkMat} />
        <InkBox size={[0.66, 0.06, 0.62]} position={[0, 0.505, 0.01]} mat={res.cushionMat} inkMat={res.inkMat} />
        <InkBox size={[0.72, 0.68, 0.08]} position={[0, 0.82, -0.32]} mat={res.chairMat} inkMat={res.inkMat} />
        {[[-0.31, -0.28], [0.31, -0.28], [-0.31, 0.28], [0.31, 0.28]].map(([lx, lz], i) => (
          <mesh key={i} geometry={res.legGeo} material={res.chairMat} position={[lx, 0.22, lz]} scale={[0.9, 0.5, 0.9]} />
        ))}
      </group>

      {/* --- BALCONY WOOD TABLE (Top at y = 0.90, clear of knees at z = -0.50) --- */}
      <group position={[0, 0, 0.06]}>
        <mesh geometry={res.tableTopGeo} material={res.thickInk} position={[0, 0.865, 0]} />
        <mesh geometry={res.tableTopGeo} material={res.woodMat} position={[0, 0.865, 0]} scale={[0.982, 0.92, 0.975]} renderOrder={1} />
        <mesh geometry={res.tablePlaneGeo} material={res.tableTopMat} position={[0, 0.904, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} />
        {[[-0.80, -0.35], [0.80, -0.35], [-0.80, 0.35], [0.80, 0.35]].map(([lx, lz], i) => (
          <mesh key={i} geometry={res.legGeo} material={res.railMat} position={[lx, 0.44, lz]} />
        ))}

        {/* --- TERRACOTTA CHAI MUG (Meera's left side = +X, steaming warmly!) --- */}
        <group position={[0.42, 0.902, -0.16]}>
          <mesh geometry={res.saucerInkGeo} material={res.inkBackMat} position={[0, 0.013, 0]} />
          <mesh geometry={res.saucerGeo} material={res.creamMat} position={[0, 0.013, 0]} renderOrder={1} />
          <mesh geometry={res.cupInkGeo} material={res.inkBackMat} position={[0, 0.115, 0]} />
          <mesh geometry={res.cupGeo} material={res.terracottaMat} position={[0, 0.115, 0]} renderOrder={1} />
          <mesh geometry={res.rimGeo} material={res.creamMat} position={[0, 0.214, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4} />
          <mesh geometry={res.chaiDiscGeo} material={res.chaiSurfaceMat} position={[0, 0.217, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5} />
          <mesh geometry={res.handleGeo} material={res.terracottaMat} position={[0.112, 0.11, 0]} rotation={[0, 0, -Math.PI * 0.56]} renderOrder={2} />
          {/* Smooth rising morning steam wisps */}
          {coffeeSteam > 0.05 &&
            [-0.032, 0.03, 0.0].map((sx, i) => {
              const cycle = (timeSec * 0.65 + i * 0.34) % 1;
              const sy = 0.27 + cycle * 0.44;
              const sc = (Math.sin(cycle * Math.PI) * 0.72 + 0.18) * coffeeSteam;
              return (
                <mesh
                  key={i}
                  geometry={res.steamGeo}
                  material={res.steamMat}
                  position={[sx + Math.sin(timeSec * 2.1 + i * 2.1) * 0.03, sy, Math.cos(timeSec * 1.7 + i) * 0.016]}
                  scale={[sc * 0.85, sc * 1.05, sc * 0.85]}
                  renderOrder={6}
                />
              );
            })}
        </group>

        {/* --- OPEN LINEN JOURNAL + FOUNTAIN PEN (facing Meera!) --- */}
        <group position={[0.10, 0.908, 0.18]} rotation={[0, Math.PI - 0.06, 0]}>
          <InkBox size={[0.56, 0.022, 0.38]} position={[0, 0, 0]} mat={res.woodMat} inkMat={res.propInk} />
          <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]} material={res.journalPageMat} renderOrder={2}>
            <planeGeometry args={[0.52, 0.34]} />
          </mesh>
          <mesh geometry={res.penGeo} material={res.penMat} position={[0.24, 0.024, 0.02]} rotation={[Math.PI / 2, 0, 0.18]} renderOrder={3} />
        </group>

        {/* --- REAL BEVELLED SMARTPHONE (facing Meera! Flips 180° face-down in `the-flip`!) --- */}
        <group
          position={[-0.40 + buzzX, 0.926 + flipLiftY, -0.14 + buzzZ]}
          rotation={[flipTiltX, Math.PI - 0.12 + buzzRot, flipRollZ]}
        >
          {/* Bevelled chassis + razor-crisp subtle comic ink */}
          <mesh geometry={res.phoneBodyGeo} material={res.propInk} />
          <mesh geometry={res.phoneBodyGeo} material={res.phoneMetalMat} scale={[0.97, 0.96, 0.97]} renderOrder={1} />
          {/* Side power & volume buttons */}
          <mesh geometry={res.sideBtnGeo} material={res.phoneMetalMat} position={[0.138, 0, -0.05]} renderOrder={1} />
          <mesh geometry={res.sideBtnGeo} material={res.phoneMetalMat} position={[-0.138, 0, -0.09]} scale={[1, 1, 0.72]} renderOrder={1} />
          <mesh geometry={res.sideBtnGeo} material={res.phoneMetalMat} position={[-0.138, 0, -0.01]} scale={[1, 1, 0.72]} renderOrder={1} />
          {/* Live blue-tick WhatsApp chat screen (+Y face) */}
          <mesh
            geometry={res.phoneFaceGeo}
            material={res.phoneScreenMat}
            position={[0, 0.023, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={3}
          />
          {/* Matte-slate camera-island back (-Y face, visible after 180° flip!) */}
          <mesh
            geometry={res.phoneFaceGeo}
            material={res.phoneBackMat}
            position={[0, -0.023, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            renderOrder={3}
          />
        </group>

        {/* --- VERTICAL STAGGERED NOTIFICATION STACK (rises UP facing Meera at -Z!) --- */}
        {visibleNotifs > 0 && (
          <group position={[-0.38, 1.07, -0.08]}>
            {Array.from({ length: visibleNotifs }).map((_, idx) => {
              const arrivalFrac = visibleNotifs === 1 ? 0.0 : idx * (0.62 / Math.max(1, visibleNotifs - 1));
              const localAnim = visibleNotifs === 1 ? 1.0 : clamp01((beatProgress - arrivalFrac) / 0.24);
              const pop = easeOutBack(localAnim, 1.4);
              if (localAnim <= 0.02) return null;

              const currentTopIdx = Math.min(
                visibleNotifs - 1,
                Math.floor(beatProgress / (0.62 / Math.max(1, visibleNotifs - 1)))
              );
              const ageSteps = Math.max(0, visibleNotifs === 1 ? 0 : currentTopIdx - idx);
              const smoothPush = visibleNotifs === 1 ? 0 : clamp01(beatProgress * visibleNotifs - idx) * 0.022;
              const targetY = 0.07 + ageSteps * gapY + smoothPush;
              const cardY = lerp(-0.04, targetY, pop);
              const tilt = (idx % 2 === 0 ? -1 : 1) * 0.02;

              return (
                <group
                  key={idx}
                  position={[0, cardY, -idx * 0.014]}
                  rotation={[0.08, Math.PI - 0.14, tilt]}
                  scale={[Math.max(0.01, pop), Math.max(0.01, pop), 1]}
                >
                  <mesh geometry={res.notifPlaneGeo} material={res.notifMats[idx % res.notifMats.length]} renderOrder={12 + idx} />
                </group>
              );
            })}
          </group>
        )}

        {/* Soft radial sunrise warmth glow on the tabletop (zero hard circle edges!) */}
        <mesh position={[0.08, 0.907, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={res.glowMat} renderOrder={3}>
          <planeGeometry args={[1.65, 1.15]} />
        </mesh>
      </group>
    </group>
  );
};
