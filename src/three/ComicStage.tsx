import React, { useMemo } from "react";
import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { staticFile } from "remotion";
import type { PropType, StyleConfig } from "../schema/videoManifest";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "./toonMaterials";
import { easeOutBack, windowProgress } from "./easing";

interface ComicPropProps {
  propType: PropType;
  style: StyleConfig;
  timeSec: number;
  globalTimeSec: number;
  position: [number, number, number];
  scale?: number;
}

/**
 * Floating cel-shaded 3D props matching the exact black-ink + cream-sticker
 * die-cut comic style of the hero character.
 */
export const ComicSideProp3D: React.FC<ComicPropProps> = ({
  propType,
  style,
  timeSec,
  globalTimeSec,
  position,
  scale = 1,
}) => {
  const resources = useMemo(() => {
    const icosaGeo = ensureSmoothNormals(new THREE.IcosahedronGeometry(0.68, 1));
    const ringGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.95, 0.065, 10, 32));
    const nodeGeo = ensureSmoothNormals(new THREE.SphereGeometry(0.24, 16, 14));
    const coreGeo = ensureSmoothNormals(new THREE.OctahedronGeometry(0.38, 0));
    const cubeGeo = ensureSmoothNormals(new THREE.BoxGeometry(0.82, 0.82, 0.82));
    const beamGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.045, 0.045, 0.92, 10));

    // 4-point comic spark star
    const starShape = new THREE.Shape();
    const outer = 0.55;
    const inner = 0.16;
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 4;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 1,
    });
    starGeo.center();
    ensureSmoothNormals(starGeo);

    const accentMat = createComicToonMaterial({
      color: style.accentColor,
      shadowColor: style.skinShadow,
      deepShadowColor: "#8A411E",
      lightDir: [0.55, 0.72, 0.85],
    });
    const creamMat = createComicToonMaterial({
      color: style.stickerColor,
      shadowColor: "#D8CEBE",
      deepShadowColor: "#AEA290",
      lightDir: [0.55, 0.72, 0.85],
    });
    const slateMat = createComicToonMaterial({
      color: "#52635D",
      shadowColor: "#33403B",
      deepShadowColor: "#1F2825",
      lightDir: [0.55, 0.72, 0.85],
    });
    const darkMat = createComicToonMaterial({
      color: "#22201E",
      shadowColor: "#11100F",
      deepShadowColor: "#0B0908",
      rimColor: "#5C544B",
      rimStrength: 0.7,
    });
    const inkMat = createInkOutlineMaterial(style.inkColor, 0.035, 0);
    const stickerMat = createInkOutlineMaterial(style.stickerColor, 0.09, 0.0022, THREE.BackSide);

    return {
      icosaGeo,
      ringGeo,
      nodeGeo,
      coreGeo,
      cubeGeo,
      beamGeo,
      starGeo,
      accentMat,
      creamMat,
      slateMat,
      darkMat,
      inkMat,
      stickerMat,
    };
  }, [style]);

  if (propType === "none") return null;

  const enter = easeOutBack(windowProgress(timeSec, 0.18, 0.55), 1.6);
  const bob = Math.sin(globalTimeSec * 2.4) * 0.12;
  const s = Math.max(0.001, scale * enter);

  const renderPart = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number] = [0, 0, 0],
    rot: [number, number, number] | THREE.Quaternion = [0, 0, 0],
    sc: number | [number, number, number] = 1,
    sticker = true
  ) => (
    <group
      position={pos}
      rotation={Array.isArray(rot) ? rot : undefined}
      quaternion={rot instanceof THREE.Quaternion ? rot : undefined}
      scale={sc}
    >
      {sticker && <mesh geometry={geo} material={resources.stickerMat} renderOrder={-6} />}
      <mesh geometry={geo} material={resources.inkMat} renderOrder={0} />
      <mesh geometry={geo} material={mat} renderOrder={2} />
    </group>
  );

  const upVec = new THREE.Vector3(0, 1, 0);

  return (
    <group position={[position[0], position[1] + bob, position[2]]} scale={s}>
      {propType === "3d-globe" && (
        <group rotation={[0.25, globalTimeSec * 0.65, 0.12]}>
          {renderPart(resources.icosaGeo, resources.slateMat)}
          {renderPart(resources.ringGeo, resources.accentMat, [0, 0, 0], [1.15, 0.25, 0])}
          {renderPart(resources.ringGeo, resources.creamMat, [0, 0, 0], [-0.55, 1.0, 0.3], 0.88)}
          {renderPart(
            resources.nodeGeo,
            resources.accentMat,
            [Math.cos(globalTimeSec * 1.4) * 0.95, 0.28, Math.sin(globalTimeSec * 1.4) * 0.95],
            [0, 0, 0],
            0.72
          )}
        </group>
      )}

      {propType === "3d-code-nodes" && (
        <group rotation={[0.18, globalTimeSec * 0.55, 0]}>
          {renderPart(resources.coreGeo, resources.accentMat)}
          {[0, 1, 2].map((i) => {
            const a = (i * Math.PI * 2) / 3 + globalTimeSec * 0.45;
            const nx = Math.cos(a) * 1.05;
            const ny = Math.sin(a * 1.2) * 0.48;
            const nz = Math.sin(a) * 0.72;
            const dir = new THREE.Vector3(nx, ny, nz);
            const len = dir.length();
            const q = new THREE.Quaternion().setFromUnitVectors(upVec, dir.clone().normalize());
            return (
              <React.Fragment key={i}>
                {renderPart(
                  resources.nodeGeo,
                  i === 0 ? resources.creamMat : i === 1 ? resources.slateMat : resources.darkMat,
                  [nx, ny, nz]
                )}
                {renderPart(
                  resources.beamGeo,
                  resources.darkMat,
                  [nx * 0.5, ny * 0.5, nz * 0.5],
                  q,
                  [1, len / 0.92, 1],
                  false
                )}
              </React.Fragment>
            );
          })}
        </group>
      )}

      {propType === "3d-cube" && (
        <group rotation={[globalTimeSec * 0.55, globalTimeSec * 0.78, 0.2]}>
          {renderPart(resources.cubeGeo, resources.accentMat)}
          {renderPart(resources.ringGeo, resources.creamMat, [0, 0, 0], [0.8, 0.6, 0], 0.95)}
        </group>
      )}

      {propType === "3d-spark" && (
        <group>
          {renderPart(
            resources.starGeo,
            resources.accentMat,
            [0, 0.15, 0],
            [0.08, Math.sin(globalTimeSec * 1.4) * 0.35, 0.12 + Math.sin(globalTimeSec * 2.2) * 0.15],
            1.15
          )}
          {renderPart(
            resources.starGeo,
            resources.creamMat,
            [-0.85, -0.5, 0.2],
            [0.05, Math.cos(globalTimeSec * 1.2) * 0.35, 0.35],
            0.58
          )}
          {renderPart(
            resources.starGeo,
            resources.darkMat,
            [0.78, 0.72, -0.15],
            [-0.05, Math.sin(globalTimeSec * 1.1) * 0.3, -0.28],
            0.46
          )}
        </group>
      )}
    </group>
  );
};

interface DieCutImageCardProps {
  imagePath: string;
  style: StyleConfig;
  position: [number, number, number];
  timeSec: number;
  globalTimeSec: number;
}

/**
 * Optional 3D parallax die-cut card for user-supplied PNG illustrations.
 */
export const DieCutImageCard3D: React.FC<DieCutImageCardProps> = ({
  imagePath,
  style,
  position,
  timeSec,
  globalTimeSec,
}) => {
  const src = imagePath.startsWith("http") ? imagePath : staticFile(imagePath);
  const texture = useLoader(THREE.TextureLoader, src);
  texture.colorSpace = THREE.SRGBColorSpace;

  const enter = easeOutBack(windowProgress(timeSec, 0.2, 0.5), 1.5);
  const tiltY = Math.sin(globalTimeSec * 1.2) * 0.12 - 0.16;

  return (
    <group
      position={[position[0], position[1] + Math.sin(globalTimeSec * 2.0) * 0.06, position[2]]}
      rotation={[0.04, tiltY, -0.04]}
      scale={Math.max(0.001, enter)}
    >
      {/* Hard comic shadow plane */}
      <mesh position={[0.14, -0.14, -0.08]}>
        <planeGeometry args={[2.15, 2.15]} />
        <meshBasicMaterial color={style.inkColor} />
      </mesh>
      {/* Thick ink border */}
      <mesh position={[0, 0, -0.03]}>
        <planeGeometry args={[2.22, 2.22]} />
        <meshBasicMaterial color={style.inkColor} />
      </mesh>
      {/* Cream die-cut matte frame */}
      <mesh position={[0, 0, -0.015]}>
        <planeGeometry args={[2.08, 2.08]} />
        <meshBasicMaterial color={style.stickerColor} />
      </mesh>
      {/* Artwork texture */}
      <mesh>
        <planeGeometry args={[1.9, 1.9]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  );
};
