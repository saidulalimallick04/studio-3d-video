import React, { useMemo } from "react";
import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { staticFile } from "remotion";
import type { PropType, StyleConfig } from "../schema/videoManifest";
import { createComicToonMaterial, createInkOutlineMaterial, ensureSmoothNormals } from "../materials/toonMaterials";
import { easeOutBack, windowProgress } from "../../../shared/easing";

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

    // Chai cup geometries (kulhad/ceramic mug + handle + saucer + tea liquid + steam wisps)
    const cupBodyGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.58, 0.44, 0.98, 24));
    const cupRimGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.57, 0.055, 10, 24));
    const cupHandleGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.32, 0.075, 10, 20, Math.PI * 1.15));
    const saucerGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.86, 0.72, 0.12, 24));
    const teaDiscGeo = ensureSmoothNormals(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 24));
    const steamWispGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.075, 0.34, 6, 10));

    // Loader segmented pill geometry
    const loaderPillGeo = ensureSmoothNormals(new THREE.CapsuleGeometry(0.11, 0.28, 6, 10));

    // Laptop geometries
    const laptopBaseGeo = ensureSmoothNormals(new THREE.BoxGeometry(1.75, 0.12, 1.12));
    const laptopLidGeo = ensureSmoothNormals(new THREE.BoxGeometry(1.75, 1.18, 0.1));
    const laptopScreenGeo = new THREE.PlaneGeometry(1.52, 0.96);
    const uiBarWideGeo = new THREE.PlaneGeometry(1.18, 0.22);
    const uiCardGeo = new THREE.PlaneGeometry(0.36, 0.42);
    const checkStemGeo = new THREE.BoxGeometry(0.11, 0.3, 0.04);
    const checkLongGeo = new THREE.BoxGeometry(0.11, 0.52, 0.04);
    const miniRingGeo = ensureSmoothNormals(new THREE.TorusGeometry(0.24, 0.055, 8, 20, Math.PI * 1.45));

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
    const chaiLiquidMat = createComicToonMaterial({
      color: "#C8874B",
      shadowColor: "#9A602D",
      deepShadowColor: "#6B3D18",
      lightDir: [0.5, 0.8, 0.6],
    });
    const terracottaMat = createComicToonMaterial({
      color: "#B86035",
      shadowColor: "#8C421E",
      deepShadowColor: "#5C2610",
      lightDir: [0.55, 0.72, 0.85],
    });
    const slateMat = createComicToonMaterial({
      color: "#52635D",
      shadowColor: "#33403B",
      deepShadowColor: "#1F2825",
      lightDir: [0.55, 0.72, 0.85],
    });
    const greenMat = createComicToonMaterial({
      color: "#5CA36F",
      shadowColor: "#3A7A4C",
      deepShadowColor: "#245431",
      lightDir: [0.55, 0.72, 0.85],
    });
    const darkMat = createComicToonMaterial({
      color: "#22201E",
      shadowColor: "#11100F",
      deepShadowColor: "#0B0908",
      rimColor: "#5C544B",
      rimStrength: 0.7,
    });
    const screenDarkMat = new THREE.MeshBasicMaterial({ color: "#1A191B" });
    const screenFastMat = new THREE.MeshBasicMaterial({ color: "#EEF5EC" });
    const steamMat = new THREE.MeshBasicMaterial({ color: "#FAF5EE" });
    const greenFlatMat = new THREE.MeshBasicMaterial({ color: "#3A9455" });
    const accentFlatMat = new THREE.MeshBasicMaterial({ color: style.accentColor });
    const cardMutedMat = new THREE.MeshBasicMaterial({ color: "#C9DCC7" });

    const inkMat = createInkOutlineMaterial(style.inkColor, 0.035, 0);
    const stickerMat = createInkOutlineMaterial(style.stickerColor, 0.09, 0.0022, THREE.BackSide);

    return {
      icosaGeo,
      ringGeo,
      nodeGeo,
      coreGeo,
      cubeGeo,
      beamGeo,
      cupBodyGeo,
      cupRimGeo,
      cupHandleGeo,
      saucerGeo,
      teaDiscGeo,
      steamWispGeo,
      loaderPillGeo,
      laptopBaseGeo,
      laptopLidGeo,
      laptopScreenGeo,
      uiBarWideGeo,
      uiCardGeo,
      checkStemGeo,
      checkLongGeo,
      miniRingGeo,
      starGeo,
      accentMat,
      creamMat,
      chaiLiquidMat,
      terracottaMat,
      slateMat,
      greenMat,
      darkMat,
      screenDarkMat,
      screenFastMat,
      steamMat,
      greenFlatMat,
      accentFlatMat,
      cardMutedMat,
      inkMat,
      stickerMat,
    };
  }, [style]);

  if (propType === "none") return null;

  const enter = easeOutBack(windowProgress(timeSec, 0.14, 0.5), 1.55);
  const bob = Math.sin(globalTimeSec * 2.4) * 0.1;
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
      {propType === "3d-chai-cup" && (
        <group rotation={[0.24, Math.sin(globalTimeSec * 0.9) * 0.18 - 0.15, -0.04]} scale={0.9}>
          {/* Saucer */}
          {renderPart(resources.saucerGeo, resources.creamMat, [0, -0.54, 0])}
          {/* Terracotta kulhad / mug body */}
          {renderPart(resources.cupBodyGeo, resources.terracottaMat, [0, 0, 0])}
          {/* Cream lip rim */}
          {renderPart(resources.cupRimGeo, resources.creamMat, [0, 0.49, 0], [Math.PI / 2, 0, 0], 1, false)}
          {/* Warm milky chai surface */}
          {renderPart(resources.teaDiscGeo, resources.chaiLiquidMat, [0, 0.45, 0], [0, 0, 0], 1, false)}
          {/* Handle */}
          {renderPart(resources.cupHandleGeo, resources.terracottaMat, [0.54, 0.04, 0], [0, 0, -Math.PI * 0.56])}
          {/* Rising animated cel-shaded steam wisps kept neatly inside frame */}
          {[-0.22, 0.02, 0.24].map((sx, i) => {
            const cycle = (globalTimeSec * 0.85 + i * 0.34) % 1;
            const sy = 0.64 + cycle * 0.46;
            const sway = Math.sin(globalTimeSec * 3.5 + i * 1.9) * 0.08;
            const sc = Math.sin(cycle * Math.PI) * 0.68 + 0.12;
            return renderPart(
              resources.steamWispGeo,
              resources.steamMat,
              [sx + sway, sy, 0.05],
              [0, 0, sway * 1.4],
              [sc * 0.85, sc, sc * 0.85],
              false
            );
          })}
        </group>
      )}

      {propType === "3d-loader" && (
        <group rotation={[0.08, Math.sin(globalTimeSec * 0.8) * 0.14, 0]} scale={0.76}>
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i * Math.PI * 2) / 8;
            const radius = 0.82;
            const activeIdx = Math.floor(globalTimeSec * 3.2) % 8;
            const dist = (i - activeIdx + 8) % 8;
            const mat =
              dist === 0
                ? resources.accentMat
                : dist === 1
                ? resources.creamMat
                : resources.darkMat;
            return renderPart(
              resources.loaderPillGeo,
              mat,
              [Math.sin(angle) * radius, Math.cos(angle) * radius, 0],
              [0, 0, -angle],
              dist === 0 ? 1.18 : 0.94
            );
          })}
        </group>
      )}

      {propType === "3d-laptop" && (
        <group rotation={[0.24, Math.sin(globalTimeSec * 0.75) * 0.16 - 0.18, 0.02]} scale={0.92}>
          {renderPart(resources.laptopBaseGeo, resources.darkMat, [0, -0.52, 0.36])}
          <group position={[0, 0.05, -0.18]} rotation={[-0.14, 0, 0]}>
            {renderPart(resources.laptopLidGeo, resources.slateMat, [0, 0, 0])}
            <mesh geometry={resources.laptopScreenGeo} material={resources.screenDarkMat} position={[0, 0, 0.06]} renderOrder={3} />
            <group position={[0, 0.02, 0.095]} rotation={[0, 0, -globalTimeSec * 2.6]}>
              {renderPart(resources.miniRingGeo, resources.accentMat, [0, 0, 0], [0, 0, 0], 1.15, false)}
            </group>
          </group>
        </group>
      )}

      {propType === "3d-fast-site" && (
        <group rotation={[0.16, Math.sin(globalTimeSec * 0.9) * 0.16 - 0.14, 0.02]} scale={0.92}>
          {renderPart(resources.laptopBaseGeo, resources.creamMat, [0, -0.52, 0.36])}
          <group position={[0, 0.05, -0.18]} rotation={[-0.12, 0, 0]}>
            {renderPart(resources.laptopLidGeo, resources.darkMat, [0, 0, 0])}
            <mesh geometry={resources.laptopScreenGeo} material={resources.screenFastMat} position={[0, 0, 0.06]} renderOrder={3} />
            <mesh geometry={resources.uiBarWideGeo} material={resources.accentFlatMat} position={[0, 0.24, 0.075]} renderOrder={4} />
            <mesh geometry={resources.uiCardGeo} material={resources.cardMutedMat} position={[-0.4, -0.16, 0.075]} renderOrder={4} />
            <mesh geometry={resources.uiCardGeo} material={resources.cardMutedMat} position={[0, -0.16, 0.075]} renderOrder={4} />
            <mesh geometry={resources.uiCardGeo} material={resources.greenFlatMat} position={[0.4, -0.16, 0.075]} renderOrder={4} />
            {/* Centered speed checkmark badge */}
            <group position={[0.72, 0.48, 0.22]} scale={easeOutBack(windowProgress(timeSec, 0.35, 0.45), 1.8)}>
              {renderPart(resources.nodeGeo, resources.greenMat, [0, 0, 0], [0, 0, 0], 1.45)}
              <mesh geometry={resources.checkStemGeo} material={resources.steamMat} position={[-0.11, -0.07, 0.37]} rotation={[0, 0, 0.72]} scale={[0.78, 0.78, 1]} renderOrder={4} />
              <mesh geometry={resources.checkLongGeo} material={resources.steamMat} position={[0.06, -0.02, 0.37]} rotation={[0, 0, -0.68]} scale={[0.78, 0.78, 1]} renderOrder={4} />
            </group>
          </group>
        </group>
      )}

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
      <mesh position={[0.14, -0.14, -0.08]}>
        <planeGeometry args={[2.15, 2.15]} />
        <meshBasicMaterial color={style.inkColor} />
      </mesh>
      <mesh position={[0, 0, -0.03]}>
        <planeGeometry args={[2.22, 2.22]} />
        <meshBasicMaterial color={style.inkColor} />
      </mesh>
      <mesh position={[0, 0, -0.015]}>
        <planeGeometry args={[2.08, 2.08]} />
        <meshBasicMaterial color={style.stickerColor} />
      </mesh>
      <mesh>
        <planeGeometry args={[1.9, 1.9]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  );
};
