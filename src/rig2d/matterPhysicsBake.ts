import Matter from "matter-js";
import type { Vec2 } from "./animeRigTypes";
import { clamp, radToDeg } from "./ikSolver";

/**
 * Baked deterministic Matter.js rigid-body ragdoll sample for the collapse & ground impact.
 * Stepping Matter.js at a fixed 120 Hz step inside `useMemo` guarantees 100% identical frames
 * across Remotion headless Chromium workers, with real gravity, inertia, bounce & floor friction!
 */
export interface RagdollSample {
  hip: Vec2;
  torsoAngleDeg: number;
  headAngleDeg: number;
  footL: Vec2;
  footR: Vec2;
  handL: Vec2;
  handR: Vec2;
}

export interface MatterFallBake {
  startFrame: number;
  samples: RagdollSample[]; // 1 entry per video frame starting at startFrame
}

interface BakeFallOptions {
  startFrame: number;
  durationFrames: number;
  fps: number;
  groundY: number;
  initialHip: Vec2;
  initialTorsoAngleDeg: number;
  targetCenterX: number;
}

/**
 * Bakes Sami losing his `'S'` backrest into a real Matter.js physics world:
 * - Static ground collider at `groundY` (friction + modest restitution bounce)
 * - Dynamic torso & head bodies constrained with a neck joint
 * - Controlled tipping impulse so he tumbles sideways/back across center, bounces once,
 *   and lands flat strictly ABOVE `groundY` (ZERO floor penetration!).
 */
export function bakeMatterFall({
  startFrame,
  durationFrames,
  fps,
  groundY,
  initialHip,
  initialTorsoAngleDeg,
  targetCenterX,
}: BakeFallOptions): MatterFallBake {
  const engine = Matter.Engine.create({
    gravity: { x: 0, y: 2.35, scale: 0.001 },
    positionIterations: 10,
    velocityIterations: 8,
  });

  // Solid ground plane strictly at groundY (top face of box = groundY)
  const floorThickness = 200;
  const floor = Matter.Bodies.rectangle(
    targetCenterX,
    groundY + floorThickness / 2,
    3600,
    floorThickness,
    {
      isStatic: true,
      friction: 0.85,
      restitution: 0.24,
      label: "ground",
    }
  );

  // Sami's torso rigid body (rounded capsule approximated as chamfered rect)
  const torsoHalfH = 42;
  const torsoStartY = initialHip.y - 34;
  const torso = Matter.Bodies.rectangle(initialHip.x, torsoStartY, 82, torsoHalfH * 2, {
    chamfer: { radius: 28 },
    density: 0.0022,
    friction: 0.72,
    frictionAir: 0.012,
    restitution: 0.28,
    angle: (initialTorsoAngleDeg * Math.PI) / 180,
    collisionFilter: { group: -1 },
  });

  // Head rigid body attached to top of torso with compliant neck constraint
  const headRadius = 54;
  const head = Matter.Bodies.circle(
    initialHip.x + Math.sin((initialTorsoAngleDeg * Math.PI) / 180) * 90,
    torsoStartY - 82,
    headRadius,
    {
      density: 0.0014,
      friction: 0.7,
      frictionAir: 0.015,
      restitution: 0.22,
      collisionFilter: { group: -1 },
    }
  );

  const neckJoint = Matter.Constraint.create({
    bodyA: torso,
    pointA: { x: 0, y: -44 },
    bodyB: head,
    pointB: { x: 0, y: 40 },
    stiffness: 0.9,
    damping: 0.25,
    length: 4,
  });

  Matter.Composite.add(engine.world, [floor, torso, head, neckJoint]);

  // Initial comedic "lost backrest!" backward-right tip impulse so he lands horizontally in center
  // (head left, feet right? No — let's tip cleanly toward +X / right so he arcs toward center!)
  Matter.Body.setVelocity(torso, { x: 5.2, y: -2.6 });
  Matter.Body.setAngularVelocity(torso, 0.095);
  Matter.Body.setVelocity(head, { x: 3.4, y: -3.2 });

  const substeps = 4; // 120 Hz fixed physics step at 30 fps
  const stepMs = 1000 / (fps * substeps);
  const samples: RagdollSample[] = [];

  for (let f = 0; f < durationFrames; f++) {
    // Gentle rotational guide on frames 0..18 so he lands cleanly sideways near center
    const tNorm = f / Math.max(1, durationFrames - 1);
    if (f < 22) {
      const dxToCenter = targetCenterX - torso.position.x;
      Matter.Body.applyForce(torso, torso.position, { x: dxToCenter * 0.000018, y: 0 });
    }

    const angleDeg = clamp(radToDeg(torso.angle), -110, 102);
    const rad = (angleDeg * Math.PI) / 180;
    const sinA = Math.sin(rad);
    const cosA = Math.cos(rad);

    // Derive hip bottom from torso rigid body (hip sits 34px toward +Y local of torso center)
    const rawHip: Vec2 = {
      x: torso.position.x - sinA * 34,
      y: torso.position.y + cosA * 34,
    };
    // Hard floor clamp safety guard so rendered sprites never slip a pixel below groundY
    const hip: Vec2 = { x: rawHip.x, y: Math.min(groundY - 22, rawHip.y) };

    // Secondary limb windmill & flop driven deterministically by angular velocity & air time
    const tSec = f / fps;
    const airborne = clamp((groundY - 38 - torso.position.y) / 90, 0, 1);
    const flail = Math.sin(tSec * 22) * (0.35 + airborne * 0.65);

    const shoulderL: Vec2 = {
      x: hip.x - cosA * 44 + sinA * 66,
      y: hip.y - sinA * 44 - cosA * 66,
    };
    const shoulderR: Vec2 = {
      x: hip.x + cosA * 44 + sinA * 66,
      y: hip.y + sinA * 44 - cosA * 66,
    };
    const hipL: Vec2 = { x: hip.x - cosA * 22, y: hip.y - sinA * 22 };
    const hipR: Vec2 = { x: hip.x + cosA * 22, y: hip.y + sinA * 22 };

    // Limbs drag behind velocity & stay strictly above groundY
    const clampFloor = (p: Vec2, r: number): Vec2 => ({
      x: p.x,
      y: Math.min(groundY - r, p.y),
    });

    const handL = clampFloor(
      {
        x: shoulderL.x - 58 * cosA - 36 * sinA + flail * 22,
        y: shoulderL.y - 58 * sinA - 42 * cosA + Math.abs(flail) * 16,
      },
      13
    );
    const handR = clampFloor(
      {
        x: shoulderR.x + 58 * cosA - 30 * sinA - flail * 22,
        y: shoulderR.y + 58 * sinA - 40 * cosA - flail * 16,
      },
      13
    );
    const footL = clampFloor(
      {
        x: hipL.x - sinA * 62 - cosA * 8 + flail * 20 * (1 - tNorm * 0.6),
        y: hipL.y + cosA * 62 + sinA * 6,
      },
      14
    );
    const footR = clampFloor(
      {
        x: hipR.x - sinA * 62 + cosA * 10 - flail * 20 * (1 - tNorm * 0.6),
        y: hipR.y + cosA * 62 - sinA * 4,
      },
      14
    );

    const headRelDeg = clamp(radToDeg(Math.atan2(head.position.y - torso.position.y, head.position.x - torso.position.x)) + 90, -108, 108);

    samples.push({
      hip,
      torsoAngleDeg: angleDeg,
      headAngleDeg: headRelDeg,
      footL,
      footR,
      handL,
      handR,
    });

    for (let s = 0; s < substeps; s++) {
      Matter.Engine.update(engine, stepMs);
    }
  }

  return { startFrame, samples };
}

/**
 * Bake deterministic Verlet particle rope chains for Sami's two white hoodie drawstrings
 * and spring-damped hair follow-through.
 * Because they integrate TRUE world-space gravity `(0, +1600)`, drawstrings ALWAYS hang
 * straight downward toward the floor — standing, leaning on 'S', tumbling, OR lying flat!
 */
export interface SecondaryChainBake {
  drawstringL: Vec2[][];
  drawstringR: Vec2[][];
  hairOffset: Vec2[];
  hairTiltDeg: number[];
}

export function bakeSecondaryPhysics(
  totalFrames: number,
  fps: number,
  groundY: number,
  anchors: Array<{
    strL: Vec2;
    strR: Vec2;
    head: Vec2;
    torsoAngleDeg: number;
  }>,
  segCount = 5,
  segLen = 9.5
): SecondaryChainBake {
  const dt = 1 / fps;
  const substeps = 4;
  const subDt = dt / substeps;
  const gravityY = 1750;
  const damping = 0.94;

  const initChain = (anchor: Vec2): { cur: Vec2[]; prev: Vec2[] } => {
    const cur: Vec2[] = [];
    const prev: Vec2[] = [];
    for (let i = 0; i < segCount; i++) {
      const p = { x: anchor.x, y: anchor.y + i * segLen };
      cur.push({ ...p });
      prev.push({ ...p });
    }
    return { cur, prev };
  };

  const cL = initChain(anchors[0].strL);
  const cR = initChain(anchors[0].strR);

  const stepChain = (chain: { cur: Vec2[]; prev: Vec2[] }, anchor: Vec2, windX: number) => {
    // Pin root node strictly to hoodie collar eyelet
    chain.cur[0].x = anchor.x;
    chain.cur[0].y = anchor.y;
    chain.prev[0].x = anchor.x;
    chain.prev[0].y = anchor.y;

    for (let i = 1; i < segCount; i++) {
      const vx = (chain.cur[i].x - chain.prev[i].x) * damping;
      const vy = (chain.cur[i].y - chain.prev[i].y) * damping;
      chain.prev[i].x = chain.cur[i].x;
      chain.prev[i].y = chain.cur[i].y;
      chain.cur[i].x += vx + windX * subDt * subDt;
      chain.cur[i].y += vy + gravityY * subDt * subDt;
    }

    // Distance constraints + floor collision clamp (5 relax passes)
    for (let iter = 0; iter < 5; iter++) {
      chain.cur[0].x = anchor.x;
      chain.cur[0].y = anchor.y;
      for (let i = 0; i < segCount - 1; i++) {
        const a = chain.cur[i];
        const b = chain.cur[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = (d - segLen) / d;
        if (i === 0) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.5;
          a.y += dy * diff * 0.5;
          b.x -= dx * diff * 0.5;
          b.y -= dy * diff * 0.5;
        }
        // Never allow hoodie drawstrings to pass through the floor!
        if (b.y > groundY - 3) b.y = groundY - 3;
      }
    }
  };

  // Hair follow-through damped harmonic oscillator
  let hairPos = { x: 0, y: 0 };
  let hairVel = { x: 0, y: 0 };
  let prevHead = { ...anchors[0].head };

  const drawstringL: Vec2[][] = [];
  const drawstringR: Vec2[][] = [];
  const hairOffset: Vec2[] = [];
  const hairTiltDeg: number[] = [];

  for (let f = 0; f < totalFrames; f++) {
    const a = anchors[f];
    const windX = Math.sin((f / fps) * 2.4) * 85;
    for (let s = 0; s < substeps; s++) {
      stepChain(cL, a.strL, windX);
      stepChain(cR, a.strR, windX * 0.85);
    }

    // Hair inertia lags behind head acceleration!
    const headVelX = (a.head.x - prevHead.x) / dt;
    const headVelY = (a.head.y - prevHead.y) / dt;
    prevHead = { ...a.head };

    const targetHx = clamp(-headVelX * 0.012, -10, 10);
    const targetHy = clamp(-headVelY * 0.012, -9, 9);
    const stiffness = 190;
    const damp = 14;
    hairVel.x += ((targetHx - hairPos.x) * stiffness - hairVel.x * damp) * dt;
    hairVel.y += ((targetHy - hairPos.y) * stiffness - hairVel.y * damp) * dt;
    hairPos.x += hairVel.x * dt;
    hairPos.y += hairVel.y * dt;

    drawstringL.push(cL.cur.map((p) => ({ x: p.x, y: p.y })));
    drawstringR.push(cR.cur.map((p) => ({ x: p.x, y: p.y })));
    hairOffset.push({ x: hairPos.x, y: hairPos.y });
    hairTiltDeg.push(clamp(hairPos.x * 0.8, -8, 8));
  }

  return { drawstringL, drawstringR, hairOffset, hairTiltDeg };
}
