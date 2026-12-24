import * as THREE from "three";

/**
 * Computes averaged vertex normals grouped by rounded position and stores them
 * in a custom `aSmoothNormal` attribute so inverted-hull comic ink & die-cut
 * sticker outlines never split open at hard edges.
 */
export function ensureSmoothNormals(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  if (geometry.getAttribute("aSmoothNormal")) {
    return geometry;
  }
  const pos = geometry.getAttribute("position");
  const norm = geometry.getAttribute("normal");
  if (!pos || !norm) {
    geometry.computeVertexNormals();
  }
  const p = geometry.getAttribute("position");
  const n = geometry.getAttribute("normal");

  const accum = new Map<string, THREE.Vector3>();
  const v = new THREE.Vector3();
  const vn = new THREE.Vector3();

  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    vn.fromBufferAttribute(n, i);
    const key = `${Math.round(v.x * 1000)}_${Math.round(v.y * 1000)}_${Math.round(v.z * 1000)}`;
    let sum = accum.get(key);
    if (!sum) {
      sum = new THREE.Vector3();
      accum.set(key, sum);
    }
    sum.add(vn);
  }

  const smoothArr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const key = `${Math.round(v.x * 1000)}_${Math.round(v.y * 1000)}_${Math.round(v.z * 1000)}`;
    const avg = accum.get(key)!.clone().normalize();
    if (avg.lengthSq() < 0.0001) {
      avg.fromBufferAttribute(n, i).normalize();
    }
    smoothArr[i * 3] = avg.x;
    smoothArr[i * 3 + 1] = avg.y;
    smoothArr[i * 3 + 2] = avg.z;
  }

  geometry.setAttribute("aSmoothNormal", new THREE.BufferAttribute(smoothArr, 3));
  return geometry;
}

export interface ComicToonMaterialOptions {
  color: string;
  shadowColor?: string;
  deepShadowColor?: string;
  rimColor?: string;
  rimStrength?: number;
  lightDir?: [number, number, number];
  shadowThreshold?: number;
  deepThreshold?: number;
  rimThreshold?: number;
  side?: THREE.Side;
}

/**
 * Crisp 3-band cel-shaded GLSL ShaderMaterial tailored to the reference comic style.
 * Leaves `glslVersion` unset per Three.js r180+ WebGLRenderer rules.
 */
export function createComicToonMaterial(opts: ComicToonMaterialOptions): THREE.ShaderMaterial {
  const base = new THREE.Color(opts.color);
  const shadow = opts.shadowColor
    ? new THREE.Color(opts.shadowColor)
    : base.clone().multiplyScalar(0.76);
  const deep = opts.deepShadowColor
    ? new THREE.Color(opts.deepShadowColor)
    : base.clone().multiplyScalar(0.45);
  const rim = opts.rimColor ? new THREE.Color(opts.rimColor) : new THREE.Color("#FFE9D2");
  const ld = new THREE.Vector3(...(opts.lightDir ?? [0.45, 0.72, 0.85])).normalize();

  return new THREE.ShaderMaterial({
    side: opts.side ?? THREE.FrontSide,
    uniforms: {
      uBaseColor: { value: base },
      uShadowColor: { value: shadow },
      uDeepShadowColor: { value: deep },
      uRimColor: { value: rim },
      uRimStrength: { value: opts.rimStrength ?? 0.0 },
      uLightDir: { value: ld },
      uShadowThreshold: { value: opts.shadowThreshold ?? 0.14 },
      uDeepThreshold: { value: opts.deepThreshold ?? -0.45 },
      uRimThreshold: { value: opts.rimThreshold ?? 0.68 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uShadowColor;
      uniform vec3 uDeepShadowColor;
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform vec3 uLightDir;
      uniform float uShadowThreshold;
      uniform float uDeepThreshold;
      uniform float uRimThreshold;

      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uLightDir);
        vec3 V = normalize(vViewDir);

        float ndl = dot(N, L);
        float midMask = smoothstep(uShadowThreshold - 0.025, uShadowThreshold + 0.025, ndl);
        float deepMask = smoothstep(uDeepThreshold - 0.025, uDeepThreshold + 0.025, ndl);

        vec3 col = mix(uDeepShadowColor, uShadowColor, deepMask);
        col = mix(col, uBaseColor, midMask);

        if (uRimStrength > 0.01) {
          float fresnel = 1.0 - max(dot(N, V), 0.0);
          float rimMask = smoothstep(uRimThreshold - 0.04, uRimThreshold + 0.04, fresnel) * step(0.0, ndl + 0.35);
          col = mix(col, uRimColor, rimMask * uRimStrength);
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Inverted-hull ink outline shader. Uses smoothed normals to eliminate corner gaps.
 */
export function createInkOutlineMaterial(
  color = "#0B0908",
  thickness = 0.032,
  depthBias = 0.0,
  side: THREE.Side = THREE.BackSide
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side,
    depthWrite: depthBias === 0,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uThickness: { value: thickness },
      uDepthBias: { value: depthBias },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSmoothNormal;
      uniform float uThickness;
      uniform float uDepthBias;

      void main() {
        vec3 n = length(aSmoothNormal) > 0.001 ? normalize(aSmoothNormal) : normalize(normal);
        vec3 extruded = position + n * uThickness;
        vec4 clipPos = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
        // Push gently behind in depth buffer without clipping past far plane or shifting X/Y
        clipPos.z = min(clipPos.w * 0.999, clipPos.z + uDepthBias * clipPos.w);
        gl_Position = clipPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;

      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
