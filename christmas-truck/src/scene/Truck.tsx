import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {BULB_COLORS, GlowPoint, makeGlowGeometry, makeGlowMaterial, rng} from './glow';
import {FPS, SHUTTER, TRUCK_SPEED, TRUCK_X, truckDistance, truckZ} from './path';

// Truck local space: metres, ground at y = 0, nose toward -Z, right side +X.
// Long-nose American conventional tractor + plain 53 ft dry-van trailer.

type V3 = [number, number, number];

export const useTruckMaterials = () =>
  useMemo(() => {
    const paint = new THREE.MeshPhysicalMaterial({
      color: '#fbf8f3',
      roughness: 0.16,
      metalness: 0.0,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.15,
    });
    const trailer = new THREE.MeshPhysicalMaterial({
      color: '#f8f6f2',
      roughness: 0.3,
      metalness: 0.0,
      clearcoat: 0.6,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.0,
    });
    const chrome = new THREE.MeshStandardMaterial({color: '#d9dde3', metalness: 1, roughness: 0.12, envMapIntensity: 1.2});
    const glass = new THREE.MeshPhysicalMaterial({color: '#0a0d13', metalness: 0.2, roughness: 0.03, clearcoat: 1, envMapIntensity: 1.8});
    const black = new THREE.MeshStandardMaterial({color: '#121315', roughness: 0.75});
    const rubber = new THREE.MeshStandardMaterial({color: '#151517', roughness: 0.9});
    const grille = new THREE.MeshStandardMaterial({color: '#2a2d33', metalness: 0.9, roughness: 0.3});
    const headlamp = new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#eaf2ff', emissiveIntensity: 3});
    const amber = new THREE.MeshStandardMaterial({color: '#ffaa33', emissive: '#ff9a20', emissiveIntensity: 2.5});
    const red = new THREE.MeshStandardMaterial({color: '#ff2a1a', emissive: '#ff1a0a', emissiveIntensity: 2.5});
    const snow = new THREE.MeshStandardMaterial({color: '#eef2f7', roughness: 0.9});
    return {paint, trailer, chrome, glass, black, rubber, grille, headlamp, amber, red, snow};
  }, []);

const geoCache = new Map<string, THREE.BufferGeometry>();
const rounded = (s: V3, radius: number) => {
  const r = Math.min(radius, Math.min(...s) / 2 - 0.001);
  const key = `${s.join(',')}|${r}`;
  if (!geoCache.has(key)) geoCache.set(key, r > 0.004 ? new RoundedBoxGeometry(s[0], s[1], s[2], 4, r) : new THREE.BoxGeometry(...s));
  return geoCache.get(key)!;
};

/** Box with softly rounded edges (real body panels never have knife edges). */
const Box: React.FC<{p: V3; s: V3; m: THREE.Material; r?: V3; round?: number}> = ({p, s, m, r, round = 0.03}) => (
  <mesh position={p} rotation={r ?? [0, 0, 0]} material={m} geometry={rounded(s, round)} />
);

const Cyl: React.FC<{p: V3; r: number; l: number; m: THREE.Material; axis: 'x' | 'y' | 'z'; seg?: number}> = ({
  p,
  r,
  l,
  m,
  axis,
  seg = 24,
}) => (
  <mesh
    position={p}
    rotation={axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]}
    material={m}
  >
    <cylinderGeometry args={[r, r, l, seg]} />
  </mesh>
);

/** A wheel at local position p; spins with distance travelled. */
const Wheel: React.FC<{p: V3; dual?: boolean; angle: number; mats: ReturnType<typeof useTruckMaterials>}> = ({
  p,
  dual,
  angle,
  mats,
}) => {
  const R = 0.52;
  const w = dual ? 0.62 : 0.32;
  const side = Math.sign(p[0]);
  return (
    <group position={p}>
      <group rotation={[angle, 0, 0]}>
        <Cyl p={[0, 0, 0]} r={R} l={w} m={mats.rubber} axis="x" seg={32} />
        {/* Polished hub with lug nuts so the rotation reads */}
        <Cyl p={[side * (w / 2 + 0.005), 0, 0]} r={0.31} l={0.02} m={mats.chrome} axis="x" seg={32} />
        <Cyl p={[side * (w / 2 + 0.02), 0, 0]} r={0.12} l={0.04} m={mats.chrome} axis="x" />
        {Array.from({length: 10}).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <Cyl
              key={i}
              p={[side * (w / 2 + 0.025), Math.cos(a) * 0.19, Math.sin(a) * 0.19]}
              r={0.022}
              l={0.05}
              m={mats.black}
              axis="x"
              seg={6}
            />
          );
        })}
      </group>
    </group>
  );
};

// ------------------------------------------------------------ geometry spec
const CAB = {
  bumper: {p: [0, 0.72, -4.05] as V3, s: [2.55, 0.42, 0.32] as V3},
  hood: {p: [0, 1.55, -2.95] as V3, s: [2.05, 1.05, 2.05] as V3},
  grille: {p: [0, 1.5, -3.99] as V3, s: [1.25, 1.1, 0.08] as V3},
  cab: {p: [0, 2.45, -1.0] as V3, s: [2.5, 1.95, 1.9] as V3},
  sleeper: {p: [0, 2.7, 0.95] as V3, s: [2.5, 2.5, 2.0] as V3},
};

const lineLights = (a: V3, b: V3, spacing: number, start: number, out: GlowPoint[], size = 0.06) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const n = Math.max(1, Math.round(d / spacing));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const idx = start + out.length;
    out.push({
      p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k],
      c: BULB_COLORS[idx % 5],
      size,
      phase: ((idx * 0.113) % 1 + 1) % 1,
    });
  }
};

/** Multicolour string lights on the grille, bumper, roof, mirrors and trailer edges. */
const makeTruckLights = (): GlowPoint[] => {
  const o: GlowPoint[] = [];
  const sp = 0.17;
  // Grille frame
  const gx = 0.66;
  const gy0 = 0.93;
  const gy1 = 2.07;
  const gz = -4.06;
  lineLights([-gx, gy0, gz], [gx, gy0, gz], sp, 0, o);
  lineLights([gx, gy0, gz], [gx, gy1, gz], sp, 0, o);
  lineLights([gx, gy1, gz], [-gx, gy1, gz], sp, 0, o);
  lineLights([-gx, gy1, gz], [-gx, gy0, gz], sp, 0, o);
  // Bumper top edge
  lineLights([-1.27, 0.95, -4.23], [1.27, 0.95, -4.23], sp, 0, o);
  // Hood top side edges
  for (const x of [-1.04, 1.04]) lineLights([x, 2.09, -3.95], [x, 2.09, -1.97], sp, 0, o);
  // Cab roof and sleeper roof outline
  for (const x of [-1.27, 1.27]) {
    lineLights([x, 3.44, -1.95], [x, 3.44, -0.05], sp, 0, o);
    lineLights([x, 3.97, -0.05], [x, 3.97, 1.95], sp, 0, o);
    lineLights([x, 1.45, 1.95], [x, 3.97, 1.95], sp, 0, o);
  }
  lineLights([-1.27, 3.44, -1.97], [1.27, 3.44, -1.97], sp, 0, o);
  lineLights([-1.27, 3.97, -0.05], [1.27, 3.97, -0.05], sp, 0, o);
  // Mirrors
  for (const s of [-1, 1]) {
    const x = s * 1.62;
    lineLights([x, 2.35, -2.02], [x, 3.0, -2.02], 0.13, 0, o);
    lineLights([s * 1.27, 2.95, -2.0], [x, 2.95, -2.02], 0.13, 0, o);
  }
  // Trailer: top and bottom long edges, front and rear frames.
  const tz0 = 2.85;
  const tz1 = 18.85;
  const tx = 1.31;
  const ty0 = 1.22;
  const ty1 = 4.12;
  const tsp = 0.3;
  for (const x of [-tx, tx]) {
    lineLights([x, ty1, tz0], [x, ty1, tz1], tsp, 0, o);
    lineLights([x, ty0, tz0], [x, ty0, tz1], tsp, 0, o);
    lineLights([x, ty0, tz0], [x, ty1, tz0], tsp, 0, o);
    lineLights([x, ty0, tz1], [x, ty1, tz1], tsp, 0, o);
  }
  lineLights([-tx, ty1, tz0], [tx, ty1, tz0], tsp, 0, o);
  lineLights([-tx, ty1, tz1], [tx, ty1, tz1], tsp, 0, o);
  return o;
};

/** Headlights, amber cab/marker lamps and tail lamps as glow points. */
const makeLampPoints = (): GlowPoint[] => {
  const o: GlowPoint[] = [];
  const W: [number, number, number] = [1.0, 0.97, 0.92];
  for (const s of [-1, 1]) {
    o.push({p: [s * 0.98, 1.17, -4.0], c: W, size: 0.42, phase: 0});
    o.push({p: [s * 0.78, 1.17, -4.0], c: W, size: 0.3, phase: 0});
    o.push({p: [s * 1.12, 0.62, -4.22], c: [1, 0.9, 0.75], size: 0.18, phase: 0}); // fog lamps
    // Tail lamps
    o.push({p: [s * 1.0, 1.05, 18.9], c: [1.0, 0.08, 0.04], size: 0.3, phase: 0});
  }
  // Five amber cab marker lamps on the roof edge.
  for (let i = -2; i <= 2; i++) o.push({p: [i * 0.32, 3.47, -1.98], c: [1, 0.55, 0.1], size: 0.09, phase: 0});
  // Amber side markers along the trailer.
  for (const s of [-1, 1]) for (const z of [3.0, 10.85, 18.7]) o.push({p: [s * 1.32, 1.4, z], c: [1, 0.5, 0.08], size: 0.1, phase: 0});
  return o;
};

/** Soft headlight beams visible in the falling snow. */
const beamMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {},
    vertexShader: `varying float vL; varying vec3 vN; varying vec3 vV;
      void main(){ vL = uv.y; vec4 w = modelMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz);
      gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying float vL; varying vec3 vN; varying vec3 vV;
      void main(){ float edge = pow(abs(dot(normalize(vN), vV)), 1.5);
      float a = pow(vL, 2.2) * edge * 0.085; gl_FragColor = vec4(vec3(1.0,0.96,0.88)*a, 1.0); }`,
  });

export const Truck: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const mats = useTruckMaterials();
  const lights = useMemo(makeTruckLights, []);
  const lamps = useMemo(makeLampPoints, []);
  const vel: [number, number, number] = [0, 0, (-TRUCK_SPEED * SHUTTER) / FPS];
  const g = useMemo(() => {
    const lightGeo = makeGlowGeometry(lights);
    const lampGeo = makeGlowGeometry(lamps);
    return {
      lightGeo,
      lampGeo,
      lightMat: makeGlowMaterial({vel, twinkle: 0.35, intensity: 1.35, halo: 0.5, maxSize: 60}),
      lightMirror: makeGlowMaterial({vel, twinkle: 0.35, intensity: 1.0, halo: 0.7, maxSize: 60, mirror: true}),
      lampMat: makeGlowMaterial({vel, intensity: 1.6, halo: 0.9, maxSize: 260}),
      lampMirror: makeGlowMaterial({vel, intensity: 1.3, halo: 1.0, maxSize: 260, mirror: true}),
      beam: beamMaterial(),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lights, lamps]);

  const spin = -truckDistance(t) / 0.52;
  const headTargetL = useMemo(() => new THREE.Object3D(), []);
  const headTargetR = useMemo(() => new THREE.Object3D(), []);
  const bounce = 0.012 * Math.sin(t * 9.1) + 0.006 * Math.sin(t * 15.7 + 1);

  return (
    <group position={[TRUCK_X, 0, truckZ(t)]}>
      {/* --- tractor body, sprung --- */}
      <group position={[0, bounce, 0]}>
        <Box {...CAB.bumper} m={mats.chrome} />
        <Box {...CAB.hood} m={mats.paint} round={0.18} />
        {/* Hood taper toward the grille */}
        <Box p={[0, 2.02, -3.6]} s={[1.75, 0.16, 0.8]} r={[0.18, 0, 0]} m={mats.paint} />
        <Box {...CAB.grille} m={mats.chrome} />
        {Array.from({length: 9}).map((_, i) => (
          <Box key={i} p={[0, 1.04 + i * 0.12, -4.035]} s={[1.08, 0.045, 0.04]} m={mats.grille} />
        ))}
        {/* Headlamp housings */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <Box p={[s * 0.89, 1.17, -3.97]} s={[0.42, 0.2, 0.06]} m={mats.headlamp} />
            <Box p={[s * 1.12, 0.62, -4.21]} s={[0.16, 0.1, 0.04]} m={mats.headlamp} />
            {/* Front fenders */}
            <Box p={[s * 1.1, 1.1, -2.85]} s={[0.4, 0.22, 1.5]} m={mats.paint} />
            <Box p={[s * 1.1, 0.92, -3.55]} s={[0.4, 0.5, 0.15]} m={mats.paint} />
            {/* Mirrors */}
            <Box p={[s * 1.45, 2.95, -2.0]} s={[0.4, 0.04, 0.04]} m={mats.chrome} />
            <Box p={[s * 1.66, 2.67, -2.02]} s={[0.1, 0.66, 0.24]} m={mats.paint} />
            {/* Fuel tanks + steps */}
            <Cyl p={[s * 1.18, 0.88, -0.75]} r={0.34} l={1.35} m={mats.chrome} axis="z" />
            {/* Exhaust stacks */}
            <Cyl p={[s * 1.33, 3.05, -0.02]} r={0.1} l={2.9} m={mats.chrome} axis="y" />
            {/* Side windows */}
            <Box p={[s * 1.252, 2.85, -1.05]} s={[0.02, 0.72, 1.3]} m={mats.glass} />
            {/* Rear fenders over the drive axles */}
            <Box p={[s * 1.05, 1.2, 2.25]} s={[0.66, 0.06, 2.1]} m={mats.black} />
          </group>
        ))}
        <Box {...CAB.cab} m={mats.paint} round={0.14} />
        {/* Windshield: split, raked */}
        <Box p={[0, 2.92, -1.97]} s={[2.25, 0.82, 0.04]} r={[-0.2, 0, 0]} m={mats.glass} />
        {/* Sun visor */}
        <Box p={[0, 3.38, -2.08]} s={[2.4, 0.12, 0.28]} r={[0.15, 0, 0]} m={mats.paint} />
        <Box {...CAB.sleeper} m={mats.paint} round={0.14} />
        {/* Roof fairing */}
        <Box p={[0, 3.7, -1.0]} s={[2.48, 0.5, 1.8]} m={mats.paint} round={0.12} />
        <Box p={[0, 3.62, -1.82]} s={[2.48, 0.2, 0.4]} r={[-0.55, 0, 0]} m={mats.paint} />
        {/* Light snow dusting on the roof fairing */}
        <Box p={[0, 3.96, 0.95]} s={[2.4, 0.03, 1.9]} m={mats.snow} />
        {/* Cab marker lamps */}
        {Array.from({length: 5}).map((_, i) => (
          <Box key={i} p={[(i - 2) * 0.32, 3.47, -1.98]} s={[0.1, 0.05, 0.05]} m={mats.amber} />
        ))}
        {/* Chassis */}
        <Box p={[0, 0.85, 0.4]} s={[1.0, 0.3, 7.6]} m={mats.black} />
        {/* Fifth wheel */}
        <Box p={[0, 1.12, 2.3]} s={[1.5, 0.12, 1.3]} m={mats.black} />
      </group>

      {/* --- wheels --- */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Wheel p={[s * 1.05, 0.52, -2.85]} angle={spin} mats={mats} />
          <Wheel p={[s * 0.97, 0.52, 1.65]} dual angle={spin} mats={mats} />
          <Wheel p={[s * 0.97, 0.52, 2.95]} dual angle={spin} mats={mats} />
          <Wheel p={[s * 0.97, 0.52, 15.6]} dual angle={spin} mats={mats} />
          <Wheel p={[s * 0.97, 0.52, 16.9]} dual angle={spin} mats={mats} />
          {/* Mud flaps */}
          <Box p={[s * 0.97, 0.55, 3.75]} s={[0.62, 0.7, 0.02]} m={mats.black} />
          <Box p={[s * 0.97, 0.55, 17.7]} s={[0.62, 0.7, 0.02]} m={mats.black} />
          {/* Trailer side skirt (aero) */}
          <Box p={[s * 1.27, 0.8, 9.6]} s={[0.03, 0.72, 9.0]} m={mats.trailer} />
          {/* Landing gear */}
          <Box p={[s * 0.85, 0.75, 5.0]} s={[0.12, 0.9, 0.12]} m={mats.black} />
        </group>
      ))}

      {/* --- trailer: plain, unmarked white dry van --- */}
      <Box p={[0, 2.67, 10.85]} s={[2.6, 2.9, 16]} m={mats.trailer} round={0.06} />
      <Box p={[0, 4.135, 10.85]} s={[2.56, 0.03, 15.9]} m={mats.snow} />
      {/* Bottom rail and rear frame */}
      <Box p={[0, 1.2, 10.85]} s={[2.62, 0.08, 16.02]} m={mats.chrome} />
      <Box p={[0, 2.67, 18.86]} s={[2.62, 2.94, 0.04]} m={mats.chrome} />
      <Box p={[0, 2.67, 18.89]} s={[2.48, 2.8, 0.02]} m={mats.trailer} />
      <Box p={[0, 1.05, 18.88]} s={[0.08, 0.2, 0.06]} m={mats.black} />
      {[-1, 1].map((s) => (
        <Box key={s} p={[s * 1.0, 1.05, 18.9]} s={[0.3, 0.12, 0.04]} m={mats.red} />
      ))}

      {/* --- light sources --- */}
      <primitive object={headTargetL} position={[-0.9, 0, -32]} />
      <primitive object={headTargetR} position={[0.9, 0, -32]} />
      <spotLight position={[-0.9, 1.17, -4.1]} target={headTargetL} angle={0.42} penumbra={0.7} intensity={260} distance={80} decay={1.6} color="#fff3e2" />
      <spotLight position={[0.9, 1.17, -4.1]} target={headTargetR} angle={0.42} penumbra={0.7} intensity={260} distance={80} decay={1.6} color="#fff3e2" />
      {/* Coloured spill from the string lights onto the paint */}
      <pointLight position={[0, 1.6, -4.8]} intensity={1.6} distance={3.5} color="#ffb08a" />

      {/* Beams in the snow */}
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} material={g.beam} position={[x, 1.1, -4.1 - 11]} rotation={[Math.PI / 2 + 0.03, 0, 0]}>
          <cylinderGeometry args={[0.15, 3.2, 22, 24, 1, true]} />
        </mesh>
      ))}

      <points geometry={g.lightGeo} material={g.lightMat} frustumCulled={false} />
      <points geometry={g.lightGeo} material={g.lightMirror} frustumCulled={false} />
      <points geometry={g.lampGeo} material={g.lampMat} frustumCulled={false} />
      <points geometry={g.lampGeo} material={g.lampMirror} frustumCulled={false} />
    </group>
  );
};

// ---------------------------------------------------------- wheel spray
/** Powder snow kicked up behind the drive and trailer axles (CPU particles, deterministic). */
export const useSprayGeometry = () => useMemo(() => {
  const N = 2600;
  const rand = rng(77);
  const seeds = Array.from({length: N}, () => ({
    phase: rand(),
    life: 0.9 + rand() * 0.9,
    axle: [1.9, 2.9, 15.8, 16.9][Math.floor(rand() * 4)],
    side: rand() < 0.5 ? -1 : 1,
    vx: (rand() - 0.5) * 2.4,
    vy: 0.6 + rand() * 2.4,
    vz: 3 + rand() * 8, // relative to the truck it falls behind fast
    size: 0.08 + rand() * 0.22,
  }));
  const pts: GlowPoint[] = seeds.map((s) => ({p: [0, -100, 0], c: [0.93, 0.95, 1.0], size: s.size, phase: s.phase}));
  const geo = makeGlowGeometry(pts);
  return {seeds, geo};
}, []);

export const WheelSpray: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const {seeds, geo} = useSprayGeometry();
  const mat = useMemo(
    () => makeGlowMaterial({spray: true, intensity: 0.22, maxSize: 90, vel: [0, 0, (-TRUCK_SPEED * 0.5 * SHUTTER) / FPS]}),
    [],
  );
  const pos = geo.attributes.position as THREE.BufferAttribute;
  seeds.forEach((s, i) => {
    const age = (((t / s.life + s.phase) % 1) + 1) % 1 * s.life;
    const t0 = t - age; // emission time
    const ex = TRUCK_X + s.side * 1.0;
    const ez = truckZ(t0) + s.axle;
    const fade = age / s.life;
    pos.setXYZ(
      i,
      ex + s.vx * age + s.side * 0.4 * age,
      Math.max(0.05, 0.25 + s.vy * age - 4.9 * age * age * 0.5),
      ez + (-TRUCK_SPEED * 0.25 + s.vz * 0.1) * age,
    );
    (geo.attributes.aSize as THREE.BufferAttribute).setX(i, s.size * (0.6 + fade * 2.2));
  });
  pos.needsUpdate = true;
  geo.attributes.aSize.needsUpdate = true;
  return <points geometry={geo} material={mat} frustumCulled={false} />;
};
