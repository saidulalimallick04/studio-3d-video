import React, { useMemo } from "react";
import * as THREE from "three";
import type { PathvexEnvMode } from "../schema/pathvexManifest";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "../materials/toonMaterials";
import { easeOutBack } from "../../../shared/easing";

export interface PathvexEnvProps {
  envMode: PathvexEnvMode;
  timeSec: number;
  beatProgress: number;
  lightMood: number;
  phoneBuzz: number;
  notifCount: number;
  coffeeSteam: number;
  phoneDrop: number;
  blenderSpin: number;
  buttonPressed: number;
}

const InkedMesh: React.FC<{
  geometry: THREE.BufferGeometry;
  mat: THREE.Material;
  inkMat: THREE.Material;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
}> = ({ geometry, mat, inkMat, position, rotation, scale }) => (
  <group position={position} rotation={rotation} scale={scale}>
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

function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function makeWoodTexture(bright = false): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bright ? "#C9AA88" : "#8A6242";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * 512;
    ctx.strokeStyle =
      i % 3 === 0
        ? bright
          ? "rgba(110,78,48,0.18)"
          : "rgba(42,24,12,0.22)"
        : bright
        ? "rgba(255,244,230,0.16)"
        : "rgba(195,148,108,0.14)";
    ctx.lineWidth = 2 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + Math.sin(i * 0.7) * 6, 340, y - Math.cos(i * 0.5) * 6, 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNotebookTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FAF4E8";
  ctx.fillRect(0, 0, 512, 384);
  // Ruled lines
  ctx.strokeStyle = "#C9D6E4";
  ctx.lineWidth = 2;
  for (let y = 44; y < 370; y += 34) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(484, y);
    ctx.stroke();
  }
  // Margin line
  ctx.strokeStyle = "#E08D86";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 384);
  ctx.stroke();
  // Messy handwritten scribbled lines + urgent red circles (product-based retail business!)
  ctx.fillStyle = "#2A2B36";
  ctx.font = "bold 20px sans-serif";
  const rows = [
    "Saree stock - count?",
    "Food box order: Rs 45k?",
    "Kids toy dispatch #204",
    "School kit pending!!",
    "Staff att. sheet??",
    "Customer feedback call",
  ];
  rows.forEach((txt, i) => {
    ctx.fillText(txt, 78, 70 + i * 34 + (i % 2) * 3);
    if (i === 1 || i === 3) {
      ctx.strokeStyle = "#D6453A";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(210, 64 + i * 34, 128, 16, -0.05, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  // Spiral center binding
  ctx.fillStyle = "#0B0908";
  ctx.fillRect(249, 0, 14, 384);
  for (let y = 18; y < 375; y += 28) {
    ctx.fillStyle = "#D8D2C8";
    drawRoundedBox(ctx, 236, y, 40, 10, 5);
    ctx.fill();
    ctx.strokeStyle = "#0B0908";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeExcelChaosTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 400;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#E8EEF2";
  ctx.fillRect(0, 0, 640, 400);

  const drawSheet = (x: number, y: number, w: number, h: number, title: string, accent: string, errs: string[]) => {
    ctx.fillStyle = "#FFFFFF";
    drawRoundedBox(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = "#0B0908";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = accent;
    drawRoundedBox(ctx, x, y, w, 40, 6);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(title, x + 14, y + 26);

    ctx.strokeStyle = "#CDD6DD";
    ctx.lineWidth = 1.5;
    for (let gx = x + 90; gx < x + w; gx += 95) {
      ctx.beginPath();
      ctx.moveTo(gx, y + 40);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let gy = y + 72; gy < y + h; gy += 32) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
    errs.forEach((msg, i) => {
      const rx = x + 12 + (i % 3) * 112;
      const ry = y + 52 + Math.floor(i / 2) * 58;
      ctx.fillStyle = i % 2 === 0 ? "#FDE2E0" : "#FFF3CD";
      ctx.fillRect(rx, ry, 102, 26);
      ctx.fillStyle = i % 2 === 0 ? "#C92A2A" : "#9C6500";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(msg, rx + 8, ry + 18);
    });
  };

  drawSheet(16, 18, 390, 260, "Staff_Data_OLD_v2.xlsx", "#217346", ["#REF!", "MISSING", "#N/A", "DUP!"]);
  drawSheet(210, 88, 412, 286, "Sales_FINAL_v7.xlsx", "#1E6F43", ["#VALUE!", "MISMATCH", "#ERR!", "OVERDUE", "#REF!", "CHECK!"]);
  drawSheet(72, 165, 360, 195, "Products_Stock_COPY.xlsx", "#2D6A4F", ["#REF!", "OUT!", "#N/A", "DISPATCH?"]);

  ctx.fillStyle = "#D6453A";
  drawRoundedBox(ctx, 196, 12, 250, 38, 12);
  ctx.fill();
  ctx.strokeStyle = "#0B0908";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 18px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("⚠ 14 Stock Errors", 321, 37);
  ctx.textAlign = "left";

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePathvexPortalTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 400;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#F5EDE1";
  ctx.fillRect(0, 0, 640, 400);

  // Header bar — client dashboard named "Moving Maze" (Pathvex is the developer!)
  ctx.fillStyle = "#1D6E6B";
  ctx.fillRect(0, 0, 640, 66);
  ctx.fillStyle = "#E89A5D";
  drawRoundedBox(ctx, 18, 15, 36, 36, 10);
  ctx.fill();
  ctx.fillStyle = "#0B0908";
  ctx.font = "900 19px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("M", 36, 40);
  ctx.textAlign = "left";

  ctx.fillStyle = "#F5EDE1";
  ctx.font = "900 26px sans-serif";
  ctx.fillText("Moving Maze", 64, 42);
  ctx.font = "700 14px sans-serif";
  ctx.fillStyle = "#CFE8E6";
  ctx.fillText("Store Portal", 242, 40);

  // All synced green pill
  ctx.fillStyle = "#2E9E5B";
  drawRoundedBox(ctx, 418, 16, 204, 34, 17);
  ctx.fill();
  ctx.strokeStyle = "#0B0908";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 15.5px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✓ All Synced · 1 Portal", 520, 38);
  ctx.textAlign = "left";

  // Helper: draw miniature illustrated physical product thumbnails inside the dashboard!
  const drawMiniProduct = (px: number, py: number, kind: "saree" | "food" | "toy" | "bag") => {
    ctx.fillStyle = "#F5EDE1";
    drawRoundedBox(ctx, px, py, 52, 42, 8);
    ctx.fill();
    ctx.strokeStyle = "#0B0908";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (kind === "saree") {
      // Folded silk saree stack with golden border
      ctx.fillStyle = "#C94A6A";
      drawRoundedBox(ctx, px + 9, py + 11, 34, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F3C64E";
      ctx.fillRect(px + 9, py + 23, 34, 5);
    } else if (kind === "food") {
      // Warm food box / cupcake dome
      ctx.fillStyle = "#E89A5D";
      drawRoundedBox(ctx, px + 11, py + 18, 30, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#D6453A";
      ctx.beginPath();
      ctx.arc(px + 26, py + 17, 11, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === "toy") {
      // Kids product: colorful stacked toy blocks
      ctx.fillStyle = "#3F5C9A";
      ctx.fillRect(px + 10, py + 20, 16, 15);
      ctx.strokeRect(px + 10, py + 20, 16, 15);
      ctx.fillStyle = "#E89A5D";
      ctx.fillRect(px + 26, py + 20, 16, 15);
      ctx.strokeRect(px + 26, py + 20, 16, 15);
      ctx.fillStyle = "#2E9E5B";
      ctx.fillRect(px + 18, py + 7, 16, 13);
      ctx.strokeRect(px + 18, py + 7, 16, 13);
    } else {
      // School backpack
      ctx.fillStyle = "#1D6E6B";
      drawRoundedBox(ctx, px + 13, py + 11, 26, 25, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#E89A5D";
      drawRoundedBox(ctx, px + 17, py + 22, 18, 10, 3);
      ctx.fill();
      ctx.stroke();
    }
  };

  // Top-left card: PRODUCTS & STOCK (with physical product thumbnails: Saree, Food, Toys, School Bag!)
  ctx.fillStyle = "#FFFFFF";
  drawRoundedBox(ctx, 22, 82, 294, 156, 16);
  ctx.fill();
  ctx.strokeStyle = "#0B0908";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#E89A5D";
  ctx.beginPath();
  ctx.arc(46, 108, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0B0908";
  ctx.font = "800 18px sans-serif";
  ctx.fillText("Products & Orders", 64, 114);
  ctx.fillStyle = "#E89A5D";
  ctx.font = "900 26px sans-serif";
  ctx.fillText("124 Live", 38, 152);
  ctx.fillStyle = "#5D5146";
  ctx.font = "700 13.5px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("18 Orders Today", 298, 150);
  ctx.textAlign = "left";
  drawMiniProduct(38, 168, "saree");
  drawMiniProduct(100, 168, "food");
  drawMiniProduct(162, 168, "toy");
  drawMiniProduct(224, 168, "bag");

  // Top-right card: Staff & Employees
  const drawStatCard = (
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    stat: string,
    sub: string,
    pct: number,
    col: string
  ) => {
    ctx.fillStyle = "#FFFFFF";
    drawRoundedBox(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = "#0B0908";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x + 24, y + 26, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0B0908";
    ctx.font = "800 18px sans-serif";
    ctx.fillText(title, x + 42, y + 32);
    ctx.fillStyle = col;
    ctx.font = "900 28px sans-serif";
    ctx.fillText(stat, x + 18, y + 78);
    ctx.fillStyle = "#5D5146";
    ctx.font = "700 13.5px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(sub, x + w - 18, y + 76);
    ctx.textAlign = "left";
    ctx.fillStyle = "#E7DEC8";
    drawRoundedBox(ctx, x + 18, y + h - 30, w - 36, 14, 7);
    ctx.fill();
    ctx.fillStyle = col;
    drawRoundedBox(ctx, x + 18, y + h - 30, Math.round((w - 36) * pct), 14, 7);
    ctx.fill();
  };

  drawStatCard(330, 82, 288, 156, "Staff & Employees", "42 Active", "98% Attendance", 0.92, "#1D6E6B");
  drawStatCard(22, 250, 294, 130, "Sales & Ledger", "Rs. 4.8L", "Zero Mismatches", 0.96, "#2E9E5B");
  drawStatCard(330, 250, 288, 130, "Customer Feedback", "4.9 ★", "12 New Today", 0.89, "#3F5C9A");

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOfficePhoneTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 640;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ECE5DD";
  ctx.fillRect(0, 0, 320, 640);

  // Status + green chat header
  ctx.fillStyle = "#075E54";
  ctx.fillRect(0, 0, 320, 96);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("11:42", 20, 26);
  ctx.fillText("88%", 262, 26);
  // Dynamic island
  ctx.fillStyle = "#0B0908";
  drawRoundedBox(ctx, 118, 10, 84, 20, 10);
  ctx.fill();

  ctx.fillStyle = "#E89A5D";
  ctx.beginPath();
  ctx.arc(38, 64, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 22px sans-serif";
  ctx.fillText("Store Group", 68, 72);

  const msgs = [
    { txt: "Saree order ready?", me: false },
    { txt: "Stock sheet galat", me: false },
    { txt: "Check kar raha...", me: true },
    { txt: "Payment mismatch!", me: false },
    { txt: "Food box dispatch?", me: false },
    { txt: "Client calling...", me: false },
  ];
  let y = 122;
  for (const m of msgs) {
    ctx.fillStyle = m.me ? "#DCF8C6" : "#FFFFFF";
    const x = m.me ? 96 : 18;
    drawRoundedBox(ctx, x, y, 208, 56, 14);
    ctx.fill();
    ctx.strokeStyle = "#C9C0B5";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#181512";
    ctx.font = "bold 19px sans-serif";
    ctx.fillText(m.txt, x + 14, y + 35);
    y += 74;
  }

  ctx.fillStyle = "#FFFFFF";
  drawRoundedBox(ctx, 16, 578, 240, 44, 22);
  ctx.fill();
  ctx.fillStyle = "#075E54";
  ctx.beginPath();
  ctx.arc(282, 600, 22, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNotifCardTexture(
  sender: string,
  body: string,
  color: string,
  time: string
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 136;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FFFDF9";
  drawRoundedBox(ctx, 6, 6, 500, 124, 22);
  ctx.fill();
  ctx.strokeStyle = "#0B0908";
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(62, 68, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0B0908";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(sender[0], 62, 70);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "#0B0908";
  ctx.font = "900 28px sans-serif";
  ctx.fillText(sender, 114, 54);
  ctx.fillStyle = "#7D7267";
  ctx.font = "700 21px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(time, 480, 52);
  ctx.textAlign = "left";

  ctx.fillStyle = "#3A312C";
  ctx.font = "700 26px sans-serif";
  ctx.fillText(body, 114, 96);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeKeyboardTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#E6E1DA";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#2E2A27";
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 10; col++) {
      drawRoundedBox(ctx, 26 + col * 46, 22 + r * 30, 38, 22, 4);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#C9C2B9";
  drawRoundedBox(ctx, 186, 158, 140, 74, 8);
  ctx.fill();
  ctx.strokeStyle = "#8C847C";
  ctx.lineWidth = 3;
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLatteArtTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#6B3E26";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#F5E7D3";
  ctx.beginPath();
  ctx.arc(102, 108, 36, 0, Math.PI * 2);
  ctx.arc(154, 108, 36, 0, Math.PI * 2);
  ctx.moveTo(68, 118);
  ctx.lineTo(128, 192);
  ctx.lineTo(188, 118);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const NOTIFS = [
  { sender: "Boss", body: "Stock sheet kab milegi?", color: "#D6453A", time: "now" },
  { sender: "Neha", body: "Saree order update pls?", color: "#E89A5D", time: "now" },
  { sender: "Accounts", body: "Payment receipt mismatch", color: "#3F5C9A", time: "1m" },
  { sender: "HR Desk", body: "Staff attendance sheet?", color: "#1D6E6B", time: "1m" },
  { sender: "Dispatch", body: "Food box order calling...", color: "#9C366B", time: "2m" },
];

export const PathvexEnvironment3D: React.FC<PathvexEnvProps> = ({
  envMode,
  timeSec,
  beatProgress,
  lightMood,
  phoneBuzz,
  notifCount,
  coffeeSteam,
  phoneDrop,
  blenderSpin,
  buttonPressed,
}) => {
  const res = useMemo(() => {
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const backWallGeo = new THREE.PlaneGeometry(22, 10);
    const deskTopGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(2.9, 1.38, 0.14), {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
    );
    deskTopGeo.rotateX(Math.PI / 2);
    const deskLegGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.055, 0.048, 1.08, 14));
    const chairSeatGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.68, 0.08, 0.62));
    const chairBackGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.68, 0.62, 0.08));

    // Rounded smartphone
    const phoneBodyGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(0.28, 0.56, 0.048), {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 2,
      })
    );
    phoneBodyGeo.center();
    phoneBodyGeo.rotateX(-Math.PI / 2);
    const phoneScreenGeo = new THREE.PlaneGeometry(0.244, 0.506);
    phoneScreenGeo.rotateX(-Math.PI / 2);
    const phoneBtnGeo = new THREE.BoxGeometry(0.016, 0.016, 0.058);

    // Notification card plane
    const notifCardGeo = new THREE.PlaneGeometry(0.86, 0.228);

    // Spiral notebook + pen + sticky note
    const notebookGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.76, 0.04, 0.54));
    const notebookPageGeo = new THREE.PlaneGeometry(0.72, 0.5);
    notebookPageGeo.rotateX(-Math.PI / 2);
    const penGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.014, 0.01, 0.42, 10));
    penGeo.rotateZ(Math.PI / 2);
    const stickyGeo = new THREE.BoxGeometry(0.18, 0.008, 0.18);

    // Laptop
    const laptopBaseGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(0.92, 0.58, 0.04), {
        depth: 0.03,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      })
    );
    laptopBaseGeo.center();
    laptopBaseGeo.rotateX(-Math.PI / 2);
    const keyboardGeo = new THREE.PlaneGeometry(0.82, 0.42);
    keyboardGeo.rotateX(-Math.PI / 2);
    const laptopLidGeo = ensureSmoothNormals(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(0.92, 0.58, 0.04), {
        depth: 0.024,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      })
    );
    laptopLidGeo.center();
    const screenPlaneGeo = new THREE.PlaneGeometry(0.84, 0.52);

    // Coffee mug + saucer + latte art
    const saucerGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.18, 0.11, 0.028, 22));
    const mugGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.125, 0.1, 0.2, 22));
    const handleGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.055, 0.016, 8, 16, Math.PI));
    const latteGeo = new THREE.CircleGeometry(0.112, 20);
    latteGeo.rotateX(-Math.PI / 2);
    const steamGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.016, 0.09, 4, 8));

    // Hero 3D Glass Blender
    const blenderBaseGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.22, 0.27, 0.34, 24));
    const blenderBtnGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.11, 0.055, 0.045));
    const blenderDialGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 16));
    blenderDialGeo.rotateX(Math.PI / 2);
    const blenderJarGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.255, 0.19, 0.62, 24, 1, true));
    const blenderRimTopGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.255, 0.016, 8, 28));
    blenderRimTopGeo.rotateX(Math.PI / 2);
    const blenderRimBotGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.19, 0.016, 8, 28));
    blenderRimBotGeo.rotateX(Math.PI / 2);
    const blenderHighlightGeo = new THREE.PlaneGeometry(0.038, 0.44);
    const blenderLidGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.268, 0.268, 0.055, 24));
    const blenderCapGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.075, 0.085, 0.06, 16));
    const blenderHandleGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.16, 0.026, 8, 16, Math.PI));
    const bladeGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.28, 0.018, 0.04));
    const vortexRingGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.175, 0.042, 10, 22));
    const liquidCoreGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.215, 0.16, 0.44, 22));
    const dropletGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.045, 12, 10));

    // Background decor
    const winFrameGeo = new THREE.BoxGeometry(1.9, 2.5, 0.08);
    const winGlassGeo = new THREE.PlaneGeometry(1.66, 2.26);
    const plantPotGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 16));
    const plantLeafGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.28, 14, 12));
    const slatGeo = new THREE.BoxGeometry(0.12, 3.6, 0.05);

    // Textures
    const woodDarkTex = makeWoodTexture(false);
    const woodBrightTex = makeWoodTexture(true);
    const notebookTex = makeNotebookTexture();
    const excelTex = makeExcelChaosTexture();
    const portalTex = makePathvexPortalTexture();
    const phoneTex = makeOfficePhoneTexture();
    const kbTex = makeKeyboardTexture();
    const latteTex = makeLatteArtTexture();
    const notifTextures = NOTIFS.map((n) => makeNotifCardTexture(n.sender, n.body, n.color, n.time));

    // Materials
    const inkMat = createInkOutlineMaterial("#0B0908", 0.018, 0);
    const wallChaosMat = new THREE.MeshBasicMaterial({ color: "#CBBCA8" });
    const wallBrightMat = new THREE.MeshBasicMaterial({ color: "#EAE2D4" });
    const wallStudioMat = new THREE.MeshBasicMaterial({ color: "#E6DDD0" });
    const floorMat = new THREE.MeshBasicMaterial({ color: "#8C745B" });
    const dadoMat = createComicToonMaterial({ color: "#6F5845", shadowColor: "#503E30", deepShadowColor: "#33261C" });
    const woodDarkMat = new THREE.MeshBasicMaterial({ map: woodDarkTex });
    const woodBrightMat = new THREE.MeshBasicMaterial({ map: woodBrightTex });
    const darkMetalMat = createComicToonMaterial({ color: "#2C343A", shadowColor: "#1B2125", deepShadowColor: "#0E1114" });
    const chairMat = createComicToonMaterial({ color: "#4A433D", shadowColor: "#302B27", deepShadowColor: "#1C1815" });
    const phoneChassisMat = createComicToonMaterial({ color: "#273038", shadowColor: "#151B20", deepShadowColor: "#0B0D10" });
    const phoneScreenMat = new THREE.MeshBasicMaterial({ map: phoneTex });
    const notebookMat = createComicToonMaterial({ color: "#3B4A59", shadowColor: "#26313B", deepShadowColor: "#151B21" });
    const notebookPageMat = new THREE.MeshBasicMaterial({ map: notebookTex });
    const penMat = createComicToonMaterial({ color: "#D97E3E", shadowColor: "#A85622", deepShadowColor: "#703610" });
    const stickyYellowMat = createComicToonMaterial({ color: "#F7DC79", shadowColor: "#D9B94C", deepShadowColor: "#A88D31" });
    const stickyPinkMat = createComicToonMaterial({ color: "#F2A8A0", shadowColor: "#CC7E75", deepShadowColor: "#995750" });
    const laptopMat = createComicToonMaterial({ color: "#D9D4CC", shadowColor: "#B3ADA4", deepShadowColor: "#8A847B" });
    const kbMat = new THREE.MeshBasicMaterial({ map: kbTex });
    const excelMat = new THREE.MeshBasicMaterial({ map: excelTex });
    const portalMat = new THREE.MeshBasicMaterial({ map: portalTex });
    const ceramicMat = createComicToonMaterial({ color: "#F7F1E7", shadowColor: "#D6CBBC", deepShadowColor: "#AD9F8C" });
    const mugAccentMat = createComicToonMaterial({ color: "#1D6E6B", shadowColor: "#124A48", deepShadowColor: "#0A2C2B" });
    const latteMat = new THREE.MeshBasicMaterial({ map: latteTex });
    const steamMat = new THREE.MeshBasicMaterial({ color: "#FFFDF8", transparent: true, opacity: 0.72 });

    // Blender materials
    const blenderBaseMat = createComicToonMaterial({ color: "#1D6E6B", shadowColor: "#134C4A", deepShadowColor: "#0B2E2D" });
    const blenderBtnMat = createComicToonMaterial({ color: "#E05A47", shadowColor: "#B33E2D", deepShadowColor: "#782418" });
    const blenderLidMat = createComicToonMaterial({ color: "#2C343A", shadowColor: "#1A2024", deepShadowColor: "#0D1013" });
    const glassMat = new THREE.MeshBasicMaterial({
      color: "#D8F3F2",
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const glassHighlightMat = new THREE.MeshBasicMaterial({
      color: "#FFFFFF",
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const glassRimMat = new THREE.MeshBasicMaterial({ color: "#0B0908" });
    const bladeMat = createComicToonMaterial({ color: "#C9D1D6", shadowColor: "#9BA5AC", deepShadowColor: "#6B747A" });
    const tealLiqMat = createComicToonMaterial({ color: "#1D6E6B", shadowColor: "#134D4A", deepShadowColor: "#0B2F2D" });
    const amberLiqMat = createComicToonMaterial({ color: "#E89A5D", shadowColor: "#C47539", deepShadowColor: "#8C4C1D" });
    const creamLiqMat = createComicToonMaterial({ color: "#F5EDE1", shadowColor: "#D8CBB8", deepShadowColor: "#B5A58E" });

    const winFrameMat = createComicToonMaterial({ color: "#5C4738", shadowColor: "#3D2E24", deepShadowColor: "#241B15" });
    const winGlassMat = new THREE.MeshBasicMaterial({ color: "#FFFBF2" });
    const potMat = createComicToonMaterial({ color: "#C87344", shadowColor: "#9B522A", deepShadowColor: "#693518" });
    const leafMat = createComicToonMaterial({ color: "#527C62", shadowColor: "#385944", deepShadowColor: "#22382A" });
    const slatMat = createComicToonMaterial({ color: "#B89778", shadowColor: "#8C6F54", deepShadowColor: "#614B36" });

    const notifMats = notifTextures.map((t) => new THREE.MeshBasicMaterial({ map: t, transparent: true }));

    return {
      floorGeo, backWallGeo, deskTopGeo, deskLegGeo, chairSeatGeo, chairBackGeo,
      phoneBodyGeo, phoneScreenGeo, phoneBtnGeo, notifCardGeo,
      notebookGeo, notebookPageGeo, penGeo, stickyGeo,
      laptopBaseGeo, keyboardGeo, laptopLidGeo, screenPlaneGeo,
      saucerGeo, mugGeo, handleGeo, latteGeo, steamGeo,
      blenderBaseGeo, blenderBtnGeo, blenderDialGeo, blenderJarGeo, blenderRimTopGeo, blenderRimBotGeo, blenderHighlightGeo, blenderLidGeo,
      blenderCapGeo, blenderHandleGeo, bladeGeo, vortexRingGeo, liquidCoreGeo, dropletGeo,
      winFrameGeo, winGlassGeo, plantPotGeo, plantLeafGeo, slatGeo,
      inkMat, wallChaosMat, wallBrightMat, wallStudioMat, floorMat, dadoMat,
      woodDarkMat, woodBrightMat, darkMetalMat, chairMat,
      phoneChassisMat, phoneScreenMat, notebookMat, notebookPageMat, penMat,
      stickyYellowMat, stickyPinkMat, laptopMat, kbMat, excelMat, portalMat,
      ceramicMat, mugAccentMat, latteMat, steamMat,
      blenderBaseMat, blenderBtnMat, blenderLidMat, glassMat, glassHighlightMat, glassRimMat, bladeMat,
      tealLiqMat, amberLiqMat, creamLiqMat,
      winFrameMat, winGlassMat, potMat, leafMat, slatMat, notifMats,
    };
  }, []);

  const buzzX = phoneBuzz > 0 ? Math.sin(timeSec * 62) * 0.022 * phoneBuzz : 0;
  const buzzRot = phoneBuzz > 0 ? Math.sin(timeSec * 52) * 0.07 * phoneBuzz : 0;
  const isChaos = envMode === "office-chaos";
  const isClean = envMode === "office-clean";
  const isStudio = envMode === "kabir-studio";

  const deskMat = isChaos ? res.woodDarkMat : res.woodBrightMat;
  const wallMat = isStudio ? res.wallStudioMat : isClean ? res.wallBrightMat : res.wallChaosMat;

  // Phone dropping physics into blender jar
  const dropE = Math.min(1, Math.max(0, phoneDrop));
  const dropEase = dropE * dropE;
  const bounce = dropE > 0.85 ? Math.sin((dropE - 0.85) * 40) * 0.06 * (1 - dropE) * 6 : 0;
  const blenderPhoneY = 1.95 - dropEase * 1.48 + bounce;
  const blenderPhoneHide = blenderSpin > 0.35;

  // Liquid vortex height rising inside blender
  const liqScaleY = 0.08 + blenderSpin * 1.15;
  const bladeAngle = timeSec * (2 + blenderSpin * 38);

  return (
    <group>
      {/* Floor + Dual Walls (front wall ahead of desk for back-corner shots + back wall behind chair for reverse shots) */}
      <mesh geometry={res.floorGeo} material={res.floorMat} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      {isStudio ? (
        <>
          <mesh geometry={res.backWallGeo} material={wallMat} position={[0, 4.5, -3.4]} />
          <mesh position={[0, 0.72, -3.35]} material={res.dadoMat}>
            <boxGeometry args={[22, 1.45, 0.08]} />
          </mesh>
          <group position={[-1.95, 2.2, -3.28]}>
            {[-0.45, -0.15, 0.15, 0.45, 0.75].map((sx, i) => (
              <InkedMesh key={i} geometry={res.slatGeo} mat={res.slatMat} inkMat={res.inkMat} position={[sx, 0, 0]} />
            ))}
          </group>
          <group position={[1.95, 0.18, -2.5]}>
            <InkedMesh geometry={res.plantPotGeo} mat={res.potMat} inkMat={res.inkMat} position={[0, 0.9, 0]} />
            <InkedMesh geometry={res.plantLeafGeo} mat={res.leafMat} inkMat={res.inkMat} position={[-0.14, 1.38, 0]} scale={[1.0, 1.2, 0.9]} />
            <InkedMesh geometry={res.plantLeafGeo} mat={res.leafMat} inkMat={res.inkMat} position={[0.16, 1.5, -0.05]} scale={[0.92, 1.25, 0.9]} />
          </group>
        </>
      ) : (
        <>
          {/* Back wall behind Arjun's chair (seen on front reverse shots) */}
          <mesh geometry={res.backWallGeo} material={wallMat} position={[0, 4.5, -5.2]} />
          <mesh position={[0, 0.72, -5.15]} material={res.dadoMat}>
            <boxGeometry args={[22, 1.45, 0.08]} />
          </mesh>
          {/* Far office wall AHEAD of Arjun's desk (seen on back-corner, OTS, and POV shots!) */}
          <mesh geometry={res.backWallGeo} material={wallMat} position={[0, 4.5, 3.6]} rotation={[0, Math.PI, 0]} />
          <mesh position={[0, 0.72, 3.55]} material={res.dadoMat}>
            <boxGeometry args={[22, 1.45, 0.08]} />
          </mesh>
          <group position={[1.75, 2.65, 3.48]} rotation={[0, Math.PI, 0]}>
            <InkedMesh geometry={res.winFrameGeo} mat={res.winFrameMat} inkMat={res.inkMat} />
            <mesh geometry={res.winGlassGeo} material={res.winGlassMat} position={[0, 0, 0.05]} />
            <mesh position={[0, 0, 0.06]} material={res.winFrameMat}>
              <boxGeometry args={[1.68, 0.08, 0.03]} />
            </mesh>
          </group>
          <group position={[-1.95, 0.18, 2.35]}>
            <InkedMesh geometry={res.plantPotGeo} mat={res.potMat} inkMat={res.inkMat} position={[0, 0.9, 0]} />
            <InkedMesh geometry={res.plantLeafGeo} mat={res.leafMat} inkMat={res.inkMat} position={[-0.14, 1.38, 0]} scale={[1.0, 1.2, 0.9]} />
            <InkedMesh geometry={res.plantLeafGeo} mat={res.leafMat} inkMat={res.inkMat} position={[0.16, 1.5, -0.05]} scale={[0.92, 1.25, 0.9]} />
          </group>
        </>
      )}

      {/* Desk / Counter */}
      <group position={[0, 1.12, 0]}>
        <InkedMesh geometry={res.deskTopGeo} mat={deskMat} inkMat={res.inkMat} />
        {[[-1.18, -0.58, -0.45], [1.18, -0.58, -0.45], [-1.18, -0.58, 0.45], [1.18, -0.58, 0.45]].map((lp, i) => (
          <InkedMesh key={i} geometry={res.deskLegGeo} mat={res.darkMetalMat} inkMat={res.inkMat} position={lp as [number, number, number]} />
        ))}
      </group>

      {/* Chair behind desk */}
      <group position={[0, 0, -0.98]}>
        <InkedMesh geometry={res.chairSeatGeo} mat={res.chairMat} inkMat={res.inkMat} position={[0, 0.48, 0]} />
        <InkedMesh geometry={res.chairBackGeo} mat={res.chairMat} inkMat={res.inkMat} position={[0, 0.92, -0.28]} />
      </group>

      {/* === ACT 1 & ACT 3: OFFICE LAPTOP FACING ARJUN (-Z)! === */}
      {!isStudio && (
        <group position={[0, 1.155, 0.08]} rotation={[0, Math.PI, 0]}>
          <InkedMesh geometry={res.laptopBaseGeo} mat={res.laptopMat} inkMat={res.inkMat} />
          <mesh geometry={res.keyboardGeo} material={res.kbMat} position={[0, 0.025, 0.01]} />
          <group position={[0, 0.01, -0.28]} rotation={[-0.22, 0, 0]}>
            <InkedMesh geometry={res.laptopLidGeo} mat={res.darkMetalMat} inkMat={res.inkMat} position={[0, 0.29, 0]} />
            {/* Screen faces local +Z -> world -Z (right at Arjun!) */}
            <mesh
              geometry={res.screenPlaneGeo}
              material={isClean ? res.portalMat : res.excelMat}
              position={[0, 0.29, 0.022]}
            />
            {/* Sleek lid emblem visible from the front reverse angle (world +Z) */}
            <mesh position={[0, 0.29, -0.023]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.085, 20]} />
              <meshBasicMaterial color={isClean ? "#1D6E6B" : "#5B646B"} />
            </mesh>
            <mesh position={[0, 0.29, -0.025]} rotation={[0, Math.PI, 0]}>
              <ringGeometry args={[0.086, 0.1, 20]} />
              <meshBasicMaterial color={isClean ? "#E89A5D" : "#3A4247"} />
            </mesh>
          </group>
        </group>
      )}

      {/* === ACT 1 ONLY: OFFICE CLUTTER ORIENTED TOWARD ARJUN (-Z) === */}
      {isChaos && (
        <group>
          <group position={[0.84, 1.145, -0.14]} rotation={[0, Math.PI - 0.24, 0]}>
            <InkedMesh geometry={res.notebookGeo} mat={res.notebookMat} inkMat={res.inkMat} />
            <mesh geometry={res.notebookPageGeo} material={res.notebookPageMat} position={[0, 0.023, 0]} />
          </group>
          <InkedMesh
            geometry={res.penGeo}
            mat={res.penMat}
            inkMat={res.inkMat}
            position={[0.62, 1.16, -0.34]}
            rotation={[0, Math.PI + 0.52 + Math.sin(timeSec * 9) * 0.04, 0]}
          />
          <InkedMesh geometry={res.stickyGeo} mat={res.stickyYellowMat} inkMat={res.inkMat} position={[0.52, 1.132, -0.46]} rotation={[0, Math.PI - 0.3, 0]} />
          <InkedMesh geometry={res.stickyGeo} mat={res.stickyPinkMat} inkMat={res.inkMat} position={[1.12, 1.132, 0.24]} rotation={[0, Math.PI + 0.22, 0]} />
        </group>
      )}

      {/* === ACT 1 & ACT 3: COFFEE MUG (Cold -> Fresh Steaming Latte) === */}
      {!isStudio && (
        <group position={[-1.08, 1.135, 0.42]}>
          <InkedMesh geometry={res.saucerGeo} mat={res.ceramicMat} inkMat={res.inkMat} position={[0, 0.015, 0]} />
          <InkedMesh geometry={res.mugGeo} mat={isClean ? res.mugAccentMat : res.ceramicMat} inkMat={res.inkMat} position={[0, 0.125, 0]} />
          <InkedMesh geometry={res.handleGeo} mat={isClean ? res.mugAccentMat : res.ceramicMat} inkMat={res.inkMat} position={[0.115, 0.125, 0]} rotation={[0, 0, -Math.PI / 2]} />
          <mesh geometry={res.latteGeo} material={res.latteMat} position={[0, 0.228, 0]} />
          {coffeeSteam > 0.05 &&
            [0, 1, 2].map((i) => {
              const ph = (timeSec * 0.9 + i * 0.33) % 1;
              return (
                <mesh
                  key={i}
                  geometry={res.steamGeo}
                  material={res.steamMat}
                  position={[Math.sin(ph * 6 + i) * 0.045, 0.28 + ph * 0.38, 0]}
                  scale={0.7 + Math.sin(ph * Math.PI) * 0.45 * coffeeSteam}
                />
              );
            })}
        </group>
      )}

      {/* === ACT 1: ROUNDED METALLIC SMARTPHONE FACING ARJUN (-Z) + ANIMATED VERTICAL NOTIFICATION STACK === */}
      {isChaos && (
        <group position={[-0.78 + buzzX, 1.155, 0.18]} rotation={[0, Math.PI + 0.26 + buzzRot, 0]}>
          <InkedMesh geometry={res.phoneBodyGeo} mat={res.phoneChassisMat} inkMat={res.inkMat} />
          <mesh geometry={res.phoneBtnGeo} material={res.darkMetalMat} position={[-0.145, 0, -0.1]} />
          <mesh geometry={res.phoneBtnGeo} material={res.darkMetalMat} position={[-0.145, 0, 0.02]} />
          <mesh geometry={res.phoneScreenGeo} material={res.phoneScreenMat} position={[0, 0.03, 0]} />

          {notifCount > 0 &&
            (() => {
              const active = NOTIFS.slice(0, notifCount);
              const n = active.length;
              const startStep = 0.72 / Math.max(1, n);
              return active.map((_, i) => {
                const arrive = Math.max(0, Math.min(1, (beatProgress - i * startStep) / 0.22));
                if (arrive <= 0.01) return null;
                const pop = easeOutBack(arrive, 1.45);
                let rankBelow = 0;
                for (let j = i + 1; j < n; j++) {
                  const jArrive = Math.max(0, Math.min(1, (beatProgress - j * startStep) / 0.22));
                  rankBelow += easeOutBack(jArrive, 1.2);
                }
                const targetY = 0.28 + rankBelow * 0.245;
                const wobble = Math.sin(timeSec * 12 + i * 2.1) * 0.008 * phoneBuzz;
                return (
                  <group
                    key={i}
                    position={[wobble, targetY, 0.02 - i * 0.005]}
                    rotation={[-0.14, -0.18, Math.sin(i * 1.4) * 0.022]}
                    scale={Math.max(0.05, pop * 0.92)}
                  >
                    <mesh geometry={res.notifCardGeo} material={res.notifMats[i]} renderOrder={10 + i} />
                  </group>
                );
              });
            })()}
        </group>
      )}

      {/* === ACT 2: HERO 3D GLASS BLENDER + DROPPING PHONE + LIQUID VORTEX === */}
      {isStudio && (
        <group position={[0.68, 1.135, 0.24]}>
          {/* Motor Base */}
          <InkedMesh geometry={res.blenderBaseGeo} mat={res.blenderBaseMat} inkMat={res.inkMat} position={[0, 0.17, 0]} />
          {/* Dial + Clickable Start Button */}
          <InkedMesh geometry={res.blenderDialGeo} mat={res.ceramicMat} inkMat={res.inkMat} position={[-0.08, 0.19, 0.24]} />
          <InkedMesh
            geometry={res.blenderBtnGeo}
            mat={res.blenderBtnMat}
            inkMat={res.inkMat}
            position={[0.08, 0.19, 0.245 - buttonPressed * 0.028]}
          />

          {/* Spinning Stainless Cross-Blades */}
          <group position={[0, 0.39, 0]} rotation={[0, bladeAngle, 0]}>
            <InkedMesh geometry={res.bladeGeo} mat={res.bladeMat} inkMat={res.inkMat} />
            <InkedMesh geometry={res.bladeGeo} mat={res.bladeMat} inkMat={res.inkMat} rotation={[0, Math.PI / 2, 0]} />
          </group>

          {/* Swirling Cel-Shaded Liquid Vortex (rises as blades blend the phone!) */}
          {blenderSpin > 0.02 && (
            <group position={[0, 0.37, 0]}>
              <mesh
                geometry={res.liquidCoreGeo}
                material={res.tealLiqMat}
                position={[0, liqScaleY * 0.22, 0]}
                scale={[0.98, liqScaleY, 0.98]}
                renderOrder={3}
              />
              {[0, 1, 2, 3].map((r) => {
                const ry = 0.08 + r * 0.13 * blenderSpin;
                const mat = r % 3 === 0 ? res.amberLiqMat : r % 3 === 1 ? res.creamLiqMat : res.tealLiqMat;
                return (
                  <mesh
                    key={r}
                    geometry={res.vortexRingGeo}
                    material={mat}
                    position={[Math.sin(timeSec * 24 + r) * 0.02, ry, Math.cos(timeSec * 22 + r) * 0.02]}
                    rotation={[Math.PI / 2 + Math.sin(timeSec * 16 + r) * 0.18, 0, timeSec * (10 + r * 4)]}
                    scale={[0.85 + r * 0.08, 0.85 + r * 0.08, 0.8]}
                    renderOrder={4}
                  />
                );
              })}
              {/* Rising comic droplets erupting out near peak spin */}
              {blenderSpin > 0.55 &&
                [0, 1, 2, 3, 4].map((d) => {
                  const ph = (timeSec * 3.8 + d * 0.2) % 1;
                  const ang = d * 1.25 + timeSec * 8;
                  return (
                    <InkedMesh
                      key={d}
                      geometry={res.dropletGeo}
                      mat={d % 2 === 0 ? res.amberLiqMat : res.tealLiqMat}
                      inkMat={res.inkMat}
                      position={[Math.cos(ang) * (0.18 + ph * 0.24), 0.48 + ph * 0.65, Math.sin(ang) * (0.18 + ph * 0.24)]}
                      scale={0.7 + (1 - ph) * 0.6}
                    />
                  );
                })}
            </group>
          )}

          {/* Smartphone dropping into jar */}
          {!blenderPhoneHide && (
            <group
              position={[0, blenderPhoneY, 0]}
              rotation={[
                Math.PI * 0.42 + dropEase * 0.35 + blenderSpin * timeSec * 12,
                0.3 + dropEase * 0.8,
                0.15 + dropEase * 0.25,
              ]}
              scale={0.72}
            >
              <InkedMesh geometry={res.phoneBodyGeo} mat={res.phoneChassisMat} inkMat={res.inkMat} />
              <mesh geometry={res.phoneScreenGeo} material={res.phoneScreenMat} position={[0, 0.03, 0]} />
            </group>
          )}

          {/* Translucent Glass Pitcher + Ink Rim Rings + Glossy Highlight + Handle + Lid */}
          <mesh geometry={res.blenderJarGeo} material={res.glassMat} position={[0, 0.65, 0]} renderOrder={7} />
          <mesh geometry={res.blenderRimTopGeo} material={res.glassRimMat} position={[0, 0.96, 0]} renderOrder={8} />
          <mesh geometry={res.blenderRimBotGeo} material={res.glassRimMat} position={[0, 0.34, 0]} renderOrder={8} />
          <mesh geometry={res.blenderHighlightGeo} material={res.glassHighlightMat} position={[-0.12, 0.66, 0.21]} rotation={[0, -0.35, -0.09]} renderOrder={8} />
          <InkedMesh geometry={res.blenderHandleGeo} mat={res.blenderLidMat} inkMat={res.inkMat} position={[0.26, 0.66, 0]} rotation={[0, 0, -Math.PI / 2]} />
          <group position={[0, 0.99 + (dropE < 0.95 && phoneDrop > 0 ? 0.55 : blenderSpin > 0.85 ? 0.14 : 0), 0]}>
            <InkedMesh geometry={res.blenderLidGeo} mat={res.blenderLidMat} inkMat={res.inkMat} />
            <InkedMesh geometry={res.blenderCapGeo} mat={res.amberLiqMat} inkMat={res.inkMat} position={[0, 0.055, 0]} />
          </group>
        </group>
      )}

      {/* Bright relief glow accent on clean desk */}
      {lightMood > 0.5 && <pointLight position={[0, 2.2, 1.0]} intensity={1.1} color="#FFFDF4" />}
    </group>
  );
};
