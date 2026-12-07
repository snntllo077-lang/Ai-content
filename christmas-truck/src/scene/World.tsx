import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {globalUniforms, rng} from './glow';

/** Low sun behind the tree line, to the right of the road and slightly behind the truck. */
export const SUN_DIR = new THREE.Vector3(0.85, 0.045, 0.52).normalize();
export const FOG_COLOR = '#a98a88';

// ---------------------------------------------------------------- sky
const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + vDir * 900.0, 1.0);
  gl_Position = p.xyww;
}`;

const skyFragment = /* glsl */ `
uniform vec3 uSun;
uniform float uTime;
uniform vec3 uFogColor;
varying vec3 vDir;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float e = d.y;
  float s = max(dot(d, uSun), 0.0);
  float sunSide = pow(s, 2.5);

  vec3 horizon = mix(vec3(1.0, 0.62, 0.5), vec3(1.0, 0.72, 0.34), sunSide);
  vec3 low = mix(vec3(0.95, 0.5, 0.5), vec3(1.0, 0.55, 0.3), sunSide);
  vec3 mid = vec3(0.26, 0.3, 0.58);
  vec3 zenith = vec3(0.04, 0.08, 0.24);

  vec3 col = mix(horizon, low, smoothstep(0.0, 0.08, e));
  col = mix(col, mid, smoothstep(0.06, 0.32, e));
  col = mix(col, zenith, smoothstep(0.3, 0.95, e));

  // Sun glow and disc, low on the horizon.
  col += vec3(1.0, 0.6, 0.28) * (pow(s, 6.0) * 0.55 + pow(s, 60.0) * 1.2);
  col += vec3(1.6, 1.25, 0.85) * smoothstep(0.99935, 0.99975, s);

  // Snow squall breaking up: a dark cloud deck with a clear band at the
  // horizon where the sun cuts under it and lights the undersides.
  vec2 uv = d.xz / (e + 0.14) * 0.75;
  float n = fbm(uv * 1.15 + vec2(uTime * 0.012, uTime * 0.004));
  float n2 = fbm(uv * 3.1 - vec2(uTime * 0.02, 0.0));
  float cover = smoothstep(0.42, 0.72, n * 0.8 + n2 * 0.3);
  cover *= smoothstep(0.035, 0.12, e);
  cover *= 1.0 - 0.45 * smoothstep(0.45, 0.95, e);
  float under = pow(s, 3.0) * (1.0 - smoothstep(0.05, 0.4, e));
  vec3 cloudDark = mix(vec3(0.22, 0.2, 0.33), vec3(0.42, 0.33, 0.45), smoothstep(0.2, 0.0, e));
  vec3 cloudLit = vec3(1.0, 0.58, 0.36) * 1.15;
  vec3 cloud = mix(cloudDark, cloudLit, clamp(under * (0.6 + 0.6 * n2), 0.0, 1.0));
  col = mix(col, cloud, cover * 0.88);

  // Melt into the fogged ground at the horizon.
  col = mix(uFogColor, col, smoothstep(-0.01, 0.025, e));
  gl_FragColor = vec4(col, 1.0);
}`;

export const Sky: React.FC = () => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {uSun: {value: SUN_DIR}, uTime: globalUniforms.uTime, uFogColor: {value: new THREE.Color(FOG_COLOR)}},
      }),
    [],
  );
  return (
    <mesh material={mat} renderOrder={-100} frustumCulled={false}>
      <sphereGeometry args={[10, 32, 16]} />
    </mesh>
  );
};

// ---------------------------------------------------------- environment
/** Equirect environment matching the sky, with bokeh of the tree lights near the horizon. */
const makeEnvTexture = () => {
  const W = 1024;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const sunAz = Math.atan2(SUN_DIR.x, SUN_DIR.z); // azimuth used by three's equirect mapping
  for (let y = 0; y < H; y++) {
    const e = Math.sin((0.5 - y / H) * Math.PI);
    for (let x = 0; x < W; x += 4) {
      const az = (x / W - 0.5) * Math.PI * 2;
      let da = Math.abs(az - sunAz);
      da = Math.min(da, Math.PI * 2 - da);
      const sun = Math.max(0, Math.cos(da)) ** 3 * Math.max(0, 1 - Math.abs(e) * 4);
      let r: number, gg: number, b: number;
      if (e >= 0) {
        const k = Math.min(1, e / 0.35);
        r = 0.95 * (1 - k) + 0.12 * k;
        gg = 0.58 * (1 - k) + 0.16 * k;
        b = 0.6 * (1 - k) + 0.38 * k;
      } else {
        // snow field and the tree line
        const k = Math.min(1, -e / 0.2);
        r = 0.55 * (1 - k) + 0.62 * k;
        gg = 0.47 * (1 - k) + 0.6 * k;
        b = 0.55 * (1 - k) + 0.7 * k;
      }
      r += sun * 0.9;
      gg += sun * 0.45;
      b += sun * 0.1;
      g.fillStyle = `rgb(${Math.min(255, r * 255) | 0},${Math.min(255, gg * 255) | 0},${Math.min(255, b * 255) | 0})`;
      g.fillRect(x, y, 4, 1);
    }
  }
  // Dark tree line band with coloured bulbs, so glossy paint reflects them.
  g.fillStyle = 'rgba(20,28,26,0.85)';
  g.fillRect(0, H * 0.47, W, H * 0.06);
  const rand = rng(99);
  const cols = ['#ff3322', '#33ff66', '#3377ff', '#ffbb33', '#ffe2b0', '#ff44bb'];
  for (let i = 0; i < 260; i++) {
    const x = rand() * W;
    const y = H * (0.465 + rand() * 0.07);
    const rr = 0.6 + rand() * 1.1;
    g.fillStyle = cols[i % cols.length];
    g.globalAlpha = 0.55;
    g.beginPath();
    g.arc(x, y, rr, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export const Environment: React.FC = () => {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    const tex = makeEnvTexture();
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromEquirectangular(tex).texture;
    scene.environment = env;
    scene.fog = new THREE.FogExp2(FOG_COLOR, globalUniforms.uFogDensity.value);
    tex.dispose();
    pmrem.dispose();
  }, [scene, gl]);
  return null;
};

// ------------------------------------------------------------- ground
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const ROAD_W = 12.4; // metres across the texture (lanes + shoulders)
const ROAD_TILE = 12; // metres along the texture (3 m dash + 9 m gap)

/** Wet asphalt with tyre tracks, slush between them and packed snow on the shoulders. */
const makeRoadTextures = () => {
  const W = 1024;
  const H = 1024;
  const xpx = (m: number) => ((m + ROAD_W / 2) / ROAD_W) * W;
  const lanes = [-1.85, 1.85];
  const snowAmount = (m: number) => {
    const a = Math.abs(m);
    let s = 0.18; // dusting
    if (a > 3.9) s = 0.6 + Math.min(0.35, (a - 3.9) * 0.25); // shoulders
    for (const l of lanes)
      for (const o of [-0.92, 0.92]) {
        const d = Math.abs(m - (l + o));
        if (d < 0.38) s *= 0.15 + 0.85 * (d / 0.38) ** 2; // tyre tracks: bare wet asphalt
      }
    return s;
  };
  const rand = rng(7);
  const noise = new Float32Array(W * 2);
  for (let i = 0; i < noise.length; i++) noise[i] = rand();

  const color = canvasTex(W, H, (g) => {
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const m = (x / W) * ROAD_W - ROAD_W / 2;
        const grain = rand();
        let s = snowAmount(m) * (0.75 + 0.5 * noise[(x * 7 + y * 3) % noise.length]);
        s = Math.min(1, s * (0.8 + 0.4 * grain));
        const asphalt = 34 + grain * 16;
        const v = asphalt * (1 - s) + (205 + grain * 30) * s;
        const i = (y * W + x) * 4;
        img.data[i] = v;
        img.data[i + 1] = v + 2 * s;
        img.data[i + 2] = v + 8 * s + 3;
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    const line = (m: number, col: string, dashed: boolean) => {
      g.fillStyle = col;
      g.globalAlpha = 0.82;
      const w = (0.15 / ROAD_W) * W;
      if (dashed) g.fillRect(xpx(m) - w / 2, 0, w, H * (3 / ROAD_TILE));
      else g.fillRect(xpx(m) - w / 2, 0, w, H);
      g.globalAlpha = 1;
    };
    line(0, '#e9e9e2', true);
    line(3.75, '#e9e9e2', false);
    line(-3.75, '#e6b830', false);
  });

  const rough = canvasTex(
    256,
    256,
    (g) => {
      const img = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 256; x++) {
          const m = (x / 256) * ROAD_W - ROAD_W / 2;
          const s = snowAmount(m);
          const r = 0.12 + s * 0.8 + rand() * 0.06; // wet tracks are glossy
          const i = (y * 256 + x) * 4;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.min(255, r * 255);
          img.data[i + 3] = 255;
        }
      g.putImageData(img, 0, 0);
    },
    false,
  );
  return {color, rough};
};

const makeSnowTexture = () =>
  canvasTex(512, 512, (g) => {
    const rand = rng(21);
    g.fillStyle = '#dfe5ee';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6000; i++) {
      const v = 200 + rand() * 55;
      g.fillStyle = `rgba(${v},${v + 3},${Math.min(255, v + 10)},0.35)`;
      g.fillRect(rand() * 512, rand() * 512, 1 + rand() * 3, 1 + rand() * 3);
    }
  });

const ROAD_Z0 = 360;
const ROAD_LEN = 900;

export const Ground: React.FC = () => {
  const {road, snow} = useMemo(() => {
    const {color, rough} = makeRoadTextures();
    color.repeat.set(1, ROAD_LEN / ROAD_TILE);
    rough.repeat.set(1, ROAD_LEN / ROAD_TILE);
    const road = new THREE.MeshStandardMaterial({
      map: color,
      roughnessMap: rough,
      roughness: 1,
      metalness: 0.0,
      envMapIntensity: 1.25,
      depthWrite: false,
    });
    const st = makeSnowTexture();
    st.repeat.set(160, 160);
    const snow = new THREE.MeshStandardMaterial({map: st, roughness: 0.92, color: '#f4f7fb', depthWrite: false});
    return {road, snow};
  }, []);

  const zc = ROAD_Z0 - ROAD_LEN / 2;
  return (
    <group>
      {/* Snow field: drawn first, writes no depth so wet-road reflections can sit "below" it. */}
      <mesh material={snow} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, zc]} renderOrder={-30}>
        <planeGeometry args={[3000, 3000]} />
      </mesh>
      {/* Our carriageway */}
      <mesh material={road} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, zc]} renderOrder={-20}>
        <planeGeometry args={[ROAD_W, ROAD_LEN]} />
      </mesh>
      {/* Opposing carriageway, across the snowy median */}
      <mesh material={road} rotation={[-Math.PI / 2, 0, Math.PI]} position={[-19, 0, zc]} renderOrder={-20}>
        <planeGeometry args={[ROAD_W, ROAD_LEN]} />
      </mesh>
      <SnowBanks />
    </group>
  );
};

/** Low ploughed snow ridges along the outer shoulders and the median. */
const SnowBanks: React.FC = () => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color: '#eef2f8', roughness: 0.95}), []);
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, ROAD_LEN, 12, 1, true, 0, Math.PI);
    g.rotateX(Math.PI / 2);
    g.rotateZ(Math.PI / 2);
    return g;
  }, []);
  const zc = ROAD_Z0 - ROAD_LEN / 2;
  const banks: [number, number, number][] = [
    [7.4, 1.1, 0.45],
    [-7.3, 1.0, 0.4],
    [-11.7, 1.0, 0.4],
    [-26.4, 1.1, 0.45],
  ];
  return (
    <>
      {banks.map(([x, w, h], i) => (
        <mesh key={i} geometry={geo} material={mat} position={[x, -0.05, zc]} scale={[w, h, 1]} />
      ))}
    </>
  );
};
