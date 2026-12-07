import * as THREE from 'three';

// One shader for every point light source (bulbs, headlights, tail lights)
// and for the snow. It does three things a plain PointsMaterial cannot:
//  1. Motion blur: each sprite is drawn as a streak from where the point was
//     when the shutter opened to where it is now (180 degree shutter).
//  2. Wet-road reflections: with uMirror = 1 the point is mirrored below the
//     road plane and only drawn where the reflection lands on asphalt.
//  3. Frame-driven twinkle and distance fog.

export const globalUniforms = {
  uTime: {value: 0},
  uPrevViewProj: {value: new THREE.Matrix4()},
  uRes: {value: new THREE.Vector2(1920, 1080)},
  uScale: {value: 1000},
  /** Output height / 1080: pixel-space limits scale with resolution. */
  uPx: {value: 1},
  uFogColor: {value: new THREE.Color('#8f7d8e')},
  uFogDensity: {value: 0.0052},
  uSnowCenter: {value: new THREE.Vector3()},
};

const vertex = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
attribute float aPhase;

uniform float uTime;
uniform mat4 uPrevViewProj;
uniform vec2 uRes;
uniform float uScale;
uniform float uPx;
uniform float uFogDensity;
uniform vec3 uSnowCenter;

uniform vec3 uVel;        // world displacement during the shutter interval
uniform float uMirror;
uniform float uTwinkle;
uniform float uMaxSize;
uniform float uSnow;
uniform float uStreak;
uniform vec3 uSnowBox;
uniform vec3 uSnowDrift;  // m/s

varying vec3 vColor;
varying float vAlpha;
varying vec2 vSeg;        // half streak vector in pixels
varying float vRad;       // core radius in pixels
varying float vSpriteSize;
varying float vFog;

void main() {
  vec3 p = position;
  vec4 wp;
  if (uSnow > 0.5 && uSnow < 1.5) {
    // Flakes drift in world space; the volume wraps around the camera.
    vec3 sway = vec3(sin(uTime * 1.3 + aPhase * 6.283) * 0.35, 0.0, cos(uTime * 0.9 + aPhase * 4.0) * 0.3);
    vec3 w = p + uSnowDrift * uTime + sway;
    vec3 rel = mod(w - uSnowCenter + 0.5 * uSnowBox, uSnowBox) - 0.5 * uSnowBox;
    wp = vec4(uSnowCenter + rel, 1.0);
  } else if (uSnow > 1.5) {
    wp = vec4(p, 1.0); // CPU-simulated particles, already in world space
  } else {
    wp = modelMatrix * vec4(p, 1.0);
  }

  float vis = 1.0;
  if (uMirror > 0.5) {
    wp.y = -wp.y;
    vec3 c = cameraPosition;
    float k = c.y / max(c.y - wp.y, 1e-3);
    vec3 h = c + (wp.xyz - c) * k;
    float onRoad = (abs(h.x) < 6.2 || (h.x > -24.2 && h.x < -13.8)) ? 1.0 : 0.0;
    // Wet asphalt reflects more at grazing angles.
    float graze = clamp(1.0 - c.y / max(length(h - c), 1e-3) * 2.0, 0.25, 1.0);
    vis = onRoad * 0.55 * graze;
  }

  vec4 mv = viewMatrix * wp;
  vec4 clip = projectionMatrix * mv;

  vec3 prevW = wp.xyz - vec3(uVel.x, uMirror > 0.5 ? -uVel.y : uVel.y, uVel.z);
  vec4 pclip = uPrevViewProj * vec4(prevW, 1.0);

  vec2 s1 = clip.xy / clip.w * 0.5 * uRes;
  vec2 s0 = (pclip.w > 0.05) ? pclip.xy / pclip.w * 0.5 * uRes : s1;
  vec2 seg = (s1 - s0) * 0.5 * uStreak;
  float segLen = length(seg);
  if (segLen > 160.0 * uPx) seg *= 160.0 * uPx / segLen;

  float size = clamp(aSize * uScale / max(-mv.z, 0.05), 1.2 * uPx, uMaxSize * uPx);
  vRad = size * 0.5;
  vSeg = seg;
  vSpriteSize = size + 2.0 * length(seg) + 2.0;
  gl_PointSize = vSpriteSize;

  // Centre the sprite on the middle of the streak.
  vec2 mid = s1 - seg;
  clip.xy = mid / (0.5 * uRes) * clip.w;
  gl_Position = clip;

  float tw = 1.0;
  if (uTwinkle > 0.0) {
    float s = 0.5 + 0.5 * sin(uTime * (1.6 + aPhase * 2.2) + aPhase * 40.0);
    tw = mix(1.0, 0.45 + 0.75 * s * s, uTwinkle);
  }

  float d = -mv.z;
  vFog = 1.0 - exp(-(uFogDensity * d) * (uFogDensity * d));
  vColor = aColor;
  vAlpha = vis * tw * ((mv.z < -0.05) ? 1.0 : 0.0);
}
`;

const fragment = /* glsl */ `
uniform float uSnow;
uniform float uIntensity;
uniform float uHalo;
uniform vec3 uFogColor;

varying vec3 vColor;
varying float vAlpha;
varying vec2 vSeg;
varying float vRad;
varying float vSpriteSize;
varying float vFog;

void main() {
  vec2 q = (gl_PointCoord - 0.5) * vSpriteSize;
  q.y = -q.y;
  // Distance to the streak segment.
  float l2 = dot(vSeg, vSeg);
  float h = l2 > 1e-4 ? clamp(dot(q + vSeg, 2.0 * vSeg) / (4.0 * l2), 0.0, 1.0) : 0.5;
  vec2 closest = -vSeg + 2.0 * vSeg * h;
  float r = length(q - closest) / max(vRad, 0.5);
  // Energy spreads along the streak.
  float spread = vRad / (vRad + length(vSeg));

  if (uSnow > 0.5) {
    float a = smoothstep(1.0, 0.35, r) * vAlpha * spread * 1.6 * uIntensity;
    if (a < 0.003) discard;
    vec3 col = mix(vColor, uFogColor, vFog * 0.85);
    gl_FragColor = vec4(col, a);
    return;
  }

  float core = exp(-r * r * 3.2);
  float halo = exp(-r * 1.6) * uHalo;
  float i = (core + halo) * vAlpha * spread * uIntensity * (1.0 - vFog * 0.9);
  if (i < 0.002) discard;
  // White-hot centre, coloured falloff, like a real bulb.
  vec3 col = mix(vColor, vec3(1.0), clamp(core * 0.55, 0.0, 1.0));
  gl_FragColor = vec4(col * i, 1.0);
}
`;

export type GlowOpts = {
  vel?: [number, number, number];
  mirror?: boolean;
  twinkle?: number;
  maxSize?: number;
  intensity?: number;
  halo?: number;
  snow?: {box: [number, number, number]; drift: [number, number, number]};
  /** Snow-styled sprites at CPU-provided world positions (wheel spray). */
  spray?: boolean;
  /** Multiplier on streak length (1 = 180 degree shutter). */
  streak?: number;
};

export const makeGlowMaterial = (o: GlowOpts) =>
  new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: o.snow || o.spray ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: {
      ...globalUniforms,
      uVel: {value: new THREE.Vector3(...(o.vel ?? [0, 0, 0]))},
      uMirror: {value: o.mirror ? 1 : 0},
      uTwinkle: {value: o.twinkle ?? 0},
      uMaxSize: {value: o.maxSize ?? 90},
      uIntensity: {value: o.intensity ?? 1},
      uHalo: {value: o.halo ?? 0.35},
      uSnow: {value: o.spray ? 2 : o.snow ? 1 : 0},
      uStreak: {value: o.streak ?? 1},
      uSnowBox: {value: new THREE.Vector3(...(o.snow?.box ?? [1, 1, 1]))},
      uSnowDrift: {value: new THREE.Vector3(...(o.snow?.drift ?? [0, 0, 0]))},
    },
  });

export type GlowPoint = {p: [number, number, number]; c: [number, number, number]; size: number; phase: number};

export const makeGlowGeometry = (pts: GlowPoint[]) => {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(pts.length * 3);
  const col = new Float32Array(pts.length * 3);
  const size = new Float32Array(pts.length);
  const phase = new Float32Array(pts.length);
  pts.forEach((pt, i) => {
    pos.set(pt.p, i * 3);
    col.set(pt.c, i * 3);
    size[i] = pt.size;
    phase[i] = pt.phase;
  });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  // Points are moved in the shader; never cull them on the CPU.
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  return g;
};

/** Christmas palette in display space, slightly over 1 for HDR-ish bulbs. */
export const BULB_COLORS: [number, number, number][] = [
  [1.0, 0.16, 0.12], // red
  [0.15, 0.95, 0.3], // green
  [0.2, 0.45, 1.0], // blue
  [1.0, 0.7, 0.2], // amber
  [1.0, 0.86, 0.62], // warm white
  [0.95, 0.25, 0.75], // magenta
];

/** Deterministic PRNG (mulberry32). */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
