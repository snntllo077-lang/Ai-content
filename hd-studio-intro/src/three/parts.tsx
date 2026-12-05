import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useVideoConfig } from 'remotion';
import { glowTex, fresnelTex, lensScaleTex, fStopTex, filmTex, stripesTex, slateTex, logoTex } from './textures';
import { hash } from '../lib/anim';

type V3 = [number, number, number];

/* ---------- Muhit: tuman, aks ettirish xaritasi ---------- */
const envCache = new WeakMap<object, THREE.Texture>();
export const Stage: React.FC<{ fog?: [string, number, number]; env?: number; bg?: string }> = ({ fog = ['#06050b', 6, 30], env = 0.35, bg = '#030306' }) => {
  const { scene, gl } = useThree();
  useLayoutEffect(() => {
    if (!envCache.has(gl)) {
      const pm = new THREE.PMREMGenerator(gl);
      envCache.set(gl, pm.fromScene(new RoomEnvironment(), 0.04).texture);
    }
    scene.environment = envCache.get(gl)!;
    (scene as any).environmentIntensity = env;
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.0;
  });
  return null;
};

/* ---------- Kamera: gorizontal ko'rish burchagini saqlaydi ---------- */
export const CameraRig: React.FC<{ pos: V3; target: V3; fov?: number; roll?: number; up?: V3 }> = ({ pos, target, fov = 35, roll = 0, up }) => {
  const { camera } = useThree();
  const { width, height } = useVideoConfig();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = width / height;
    const hfov = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9));
    const vfov = aspect >= 1 ? fov : (2 * Math.atan((Math.tan(hfov / 2) * 0.62) / aspect) * 180) / Math.PI;
    cam.fov = vfov; cam.aspect = aspect; cam.near = 0.01; cam.far = 200;
    cam.position.set(...pos);
    if (up) cam.up.set(...up); else cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(...target);
    cam.updateProjectionMatrix();
  });
  return null;
};

/* ---------- Nur dog'i (additive sprite) ---------- */
export const Glow: React.FC<{ position: V3; scale: number; color: string; opacity?: number }> = ({ position, scale, color, opacity = 1 }) => (
  <sprite position={position} scale={[scale, scale, 1]} renderOrder={10}>
    <spriteMaterial map={glowTex()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
  </sprite>
);

/* ---------- Hajmli nur konusi ---------- */
const beamShader = {
  vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
    void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec3 vN; varying vec3 vV; varying float vY;
    void main(){ float f = pow(abs(dot(vN, vV)), 1.6); float a = f * pow(vY, 1.6) * uOpacity; gl_FragColor = vec4(uColor*a, a); }`,
};
export const Beam: React.FC<{ position: V3; rotation: V3; length: number; radius: number; color: string; opacity: number }> = ({ position, rotation, length, radius, color, opacity }) => {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.42, radius, length, 64, 1, true);
    g.translate(0, -length / 2, 0);
    return g;
  }, [length, radius]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    ...beamShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
  }), [color]);
  mat.uniforms.uOpacity.value = opacity;
  return <mesh geometry={geo} material={mat} position={position} rotation={rotation} renderOrder={5} />;
};

/* ---------- Chang zarrachalari ---------- */
export const Dust: React.FC<{ frame: number; count?: number; box: V3; center?: V3; color?: string; size?: number; opacity?: number; seed?: number }> = ({ frame, count = 500, box, center = [0, 0, 0], color = '#ffffff', size = 0.025, opacity = 0.8, seed = 1 }) => {
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const arr = useMemo(() => new Float32Array(count * 3), [count]);
  const t = frame / 30;
  for (let i = 0; i < count; i++) {
    const s = i * 13.7 + seed * 101;
    arr[i * 3] = center[0] + (((hash(s) + t * 0.01 * (hash(s + 1) - 0.5)) % 1) - 0.5) * box[0] + Math.sin(t * 0.5 + s) * 0.05;
    arr[i * 3 + 1] = center[1] + (((hash(s + 2) + t * 0.012 * (0.3 + hash(s + 3))) % 1) - 0.5) * box[1];
    arr[i * 3 + 2] = center[2] + (hash(s + 4) - 0.5) * box[2] + Math.cos(t * 0.4 + s) * 0.05;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr.slice(), 3));
  return (
    <points geometry={geo} renderOrder={6}>
      <pointsMaterial map={glowTex()} color={color} size={size} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
};

/* ---------- Materiallar ---------- */
export const useMats = () => useMemo(() => ({
  anod: new THREE.MeshStandardMaterial({ color: '#141416', metalness: 0.75, roughness: 0.32 }),
  satin: new THREE.MeshStandardMaterial({ color: '#2a2a30', metalness: 0.9, roughness: 0.28 }),
  rubber: new THREE.MeshStandardMaterial({ color: '#0b0b0c', metalness: 0.1, roughness: 0.85 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#d8d8e0', metalness: 1, roughness: 0.12 }),
  black: new THREE.MeshStandardMaterial({ color: '#09090a', metalness: 0.4, roughness: 0.55 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#05050c', metalness: 0.1, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 600], envMapIntensity: 2.2 }),
}), []);

/* ---------- Obyektiv ---------- */
export const Lens: React.FC<{ focus?: number; position?: V3; rotation?: V3; scale?: number; glowOpacity?: number }> = ({ focus = 0, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, glowOpacity = 0 }) => {
  const m = useMats();
  const { body, grip } = useMemo(() => {
    // profil (radius, uzunlik) — orqadan oldga
    const p: [number, number][] = [
      [0.30, 0], [0.34, 0], [0.34, 0.06], [0.36, 0.06], [0.36, 0.12], [0.40, 0.14], [0.40, 0.42],
      [0.43, 0.44], [0.43, 0.48], [0.40, 0.50], [0.40, 0.92], [0.44, 0.96], [0.46, 1.06], [0.50, 1.12], [0.50, 1.30],
      [0.47, 1.32], [0.44, 1.30],
    ];
    const body = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 96);
    const g: THREE.Vector2[] = [];
    const n = 44;
    for (let i = 0; i <= n; i++) g.push(new THREE.Vector2(i % 2 ? 0.435 : 0.415, 0.56 + (0.32 * i) / n));
    const grip = new THREE.LatheGeometry(g, 96);
    return { body, grip };
  }, []);
  const scaleTex = lensScaleTex();
  scaleTex.wrapS = THREE.RepeatWrapping;
  scaleTex.offset.x = focus;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={body} material={m.anod} />
        <mesh geometry={grip} material={m.rubber} rotation={[0, focus * Math.PI * 2, 0]} />
        <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.345, 0.345, 0.05, 96, 1, true]} /><primitive object={m.chrome} attach="material" /></mesh>
        {/* masofa shkalasi */}
        <mesh position={[0, 0.27, 0]}>
          <cylinderGeometry args={[0.402, 0.402, 0.12, 128, 1, true]} />
          <meshStandardMaterial map={scaleTex} metalness={0.3} roughness={0.5} emissiveMap={scaleTex} emissive="#ffffff" emissiveIntensity={0.08} />
        </mesh>
        {/* qizil halqa */}
        <mesh position={[0, 1.0, 0]}><cylinderGeometry args={[0.452, 0.452, 0.012, 96, 1, true]} /><meshStandardMaterial color="#b3122a" emissive="#5a0612" roughness={0.4} /></mesh>
        {/* old linza */}
        <mesh position={[0, 1.18, 0]}>
          <sphereGeometry args={[0.6, 96, 48, 0, Math.PI * 2, 0, 0.82]} />
          <primitive object={m.glass} attach="material" />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <sphereGeometry args={[0.36, 64, 32, 0, Math.PI * 2, 0, 1.0]} />
          <meshPhysicalMaterial color="#120a2a" metalness={0} roughness={0.05} clearcoat={1} iridescence={1} transparent opacity={0.8} />
        </mesh>
      </group>
      <Glow position={[0, 0, 1.2]} scale={0.9} color="#8f6bff" opacity={glowOpacity} />
    </group>
  );
};

/* ---------- Fresnel studiya sveti ---------- */
export const FresnelLight: React.FC<{ on: number; position?: V3; rotation?: V3; beam?: number }> = ({ on, position = [0, 0, 0], rotation = [0, 0, 0], beam = 1 }) => {
  const m = useMats();
  const fins = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);
  const doors: { r: V3; p: V3; s: V3 }[] = [
    { p: [0, 0.62, 0.72], r: [-0.55, 0, 0], s: [1.1, 0.02, 0.5] },
    { p: [0, -0.62, 0.72], r: [0.55, 0, 0], s: [1.1, 0.02, 0.5] },
    { p: [0.62, 0, 0.72], r: [0, 0, 0], s: [0.02, 1.0, 0.42] },
    { p: [-0.62, 0, 0.72], r: [0, 0, 0], s: [0.02, 1.0, 0.42] },
  ];
  return (
    <group position={position} rotation={rotation}>
      {/* korpus */}
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.55, 0.5, 1.0, 64]} /><primitive object={m.anod} attach="material" /></mesh>
      {fins.map((i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.42 + i * 0.08]}>
          <cylinderGeometry args={[0.6, 0.6, 0.025, 64]} /><primitive object={m.satin} attach="material" />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.5]}><torusGeometry args={[0.55, 0.05, 16, 64]} /><primitive object={m.satin} attach="material" /></mesh>
      {/* Fresnel linza */}
      <mesh position={[0, 0, 0.51]}>
        <circleGeometry args={[0.5, 64]} />
        <meshStandardMaterial map={fresnelTex()} emissiveMap={fresnelTex()} emissive="#ffd8a8" emissiveIntensity={0.05 + on * 3.2} roughness={0.3} metalness={0.2} toneMapped={false} />
      </mesh>
      {/* shtorkalar */}
      {doors.map((d, i) => (
        <mesh key={i} position={d.p} rotation={d.r} scale={d.s}><boxGeometry args={[1, 1, 1]} /><primitive object={m.black} attach="material" /></mesh>
      ))}
      {/* yoke va shtativ */}
      <mesh position={[0.68, -0.3, 0]}><boxGeometry args={[0.05, 0.75, 0.08]} /><primitive object={m.satin} attach="material" /></mesh>
      <mesh position={[-0.68, -0.3, 0]}><boxGeometry args={[0.05, 0.75, 0.08]} /><primitive object={m.satin} attach="material" /></mesh>
      <mesh position={[0, -0.68, 0]}><boxGeometry args={[1.41, 0.05, 0.08]} /><primitive object={m.satin} attach="material" /></mesh>
      <mesh position={[0, -2.2, 0]}><cylinderGeometry args={[0.04, 0.05, 3.0, 16]} /><primitive object={m.chrome} attach="material" /></mesh>
      <mesh position={[-0.2, 0.25, -0.5]} rotation={[0, 0, 0]}><boxGeometry args={[0.25, 0.25, 0.1]} /><primitive object={m.black} attach="material" /></mesh>
      <pointLight position={[0, 0, 1.0]} color="#ffd2a0" intensity={on * 12} distance={14} decay={1.6} />
      <Glow position={[0, 0, 0.62]} scale={2.6} color="#ffd9a8" opacity={on * 0.9} />
      <Glow position={[0, 0, 0.62]} scale={7} color="#b48cff" opacity={on * 0.25} />
      <Beam position={[0, 0, 0.55]} rotation={[-Math.PI / 2, 0, 0]} length={9} radius={2.6} color="#ffe2bb" opacity={on * 0.32 * beam} />
    </group>
  );
};

/* ---------- Shtativ ---------- */
export const Tripod: React.FC<{ position?: V3; height?: number }> = ({ position = [0, 0, 0], height = 2.2 }) => {
  const m = useMats();
  return (
    <group position={position}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        const spread = 0.75;
        const foot = new THREE.Vector3(Math.cos(a) * spread, -height, Math.sin(a) * spread);
        const len = foot.length();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), foot.clone().normalize());
        const mid = foot.clone().multiplyScalar(0.5);
        return (
          <group key={i}>
            <mesh position={mid.toArray()} quaternion={q}><cylinderGeometry args={[0.035, 0.025, len, 12]} /><primitive object={m.satin} attach="material" /></mesh>
            <mesh position={foot.clone().multiplyScalar(0.35).toArray()} quaternion={q}><cylinderGeometry args={[0.05, 0.05, 0.12, 12]} /><primitive object={m.black} attach="material" /></mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.16, 0.14, 0.18, 32]} /><primitive object={m.anod} attach="material" /></mesh>
      <mesh position={[-0.5, 0.12, -0.6]} rotation={[0.9, 0.6, 0]}><cylinderGeometry args={[0.025, 0.025, 1.1, 12]} /><primitive object={m.rubber} attach="material" /></mesh>
    </group>
  );
};

/* ---------- G'altak (reel) ---------- */
export const Reel: React.FC<{ spin: number; radius?: number; position?: V3; rotation?: V3; fill?: number }> = ({ spin, radius = 0.6, position = [0, 0, 0], rotation = [0, 0, 0], fill = 0.7 }) => {
  const m = useMats();
  const plate = useMemo(() => {
    const s = new THREE.Shape(); s.absarc(0, 0, radius, 0, Math.PI * 2, false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const h = new THREE.Path(); h.absarc(Math.cos(a) * radius * 0.58, Math.sin(a) * radius * 0.58, radius * 0.24, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
    const hub = new THREE.Path(); hub.absarc(0, 0, radius * 0.08, 0, Math.PI * 2, true); s.holes.push(hub);
    return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 48 });
  }, [radius]);
  return (
    <group position={position} rotation={rotation}>
      <group rotation={[0, 0, spin]}>
        <mesh geometry={plate} position={[0, 0, 0.07]}><primitive object={m.satin} attach="material" /></mesh>
        <mesh geometry={plate} position={[0, 0, -0.09]}><primitive object={m.satin} attach="material" /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[radius * fill, radius * fill, 0.14, 64]} /><meshStandardMaterial color="#1a120c" roughness={0.45} metalness={0.2} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[radius * 0.14, radius * 0.14, 0.2, 24]} /><primitive object={m.chrome} attach="material" /></mesh>
      </group>
    </group>
  );
};

/* ---------- Kino-kamera (klassik siluet: tepada 2 g'altak) ---------- */
export const CineCamera: React.FC<{ frame: number; position?: V3; rotation?: V3; focus?: number; logo: string }> = ({ frame, position = [0, 0, 0], rotation = [0, 0, 0], focus = 0, logo }) => {
  const m = useMats();
  const body = useMemo(() => {
    const w = 0.9, h = 0.8, r = 0.08;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 16 });
    g.translate(0, 0, -0.65);
    return g;
  }, []);
  const spin = (frame / 30) * 2.4;
  const rec = Math.floor(frame / 15) % 2 === 0 ? 1 : 0.15;
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={body}><primitive object={m.anod} attach="material" /></mesh>
      {/* yon panel va logo */}
      <mesh position={[0.481, 0, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.1, 0.6]} /><primitive object={m.black} attach="material" /></mesh>
      <mesh position={[0.484, 0.12, 0.05]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.8, 0.2]} /><meshBasicMaterial map={logoTex(logo)} transparent toneMapped={false} color="#cfc8e6" /></mesh>
      {[...Array(6)].map((_, i) => (
        <mesh key={i} position={[0.49, -0.18, -0.4 + i * 0.12]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.03, 16]} /><primitive object={m.chrome} attach="material" /></mesh>
      ))}
      {/* g'altak magazin */}
      <Reel spin={spin} position={[0, 0.85, 0.32]} rotation={[0, Math.PI / 2, 0]} radius={0.5} fill={0.55} />
      <Reel spin={spin * 1.3} position={[0, 0.85, -0.55]} rotation={[0, Math.PI / 2, 0]} radius={0.5} fill={0.75} />
      <mesh position={[0, 0.46, -0.1]}><boxGeometry args={[0.24, 0.16, 0.9]} /><primitive object={m.anod} attach="material" /></mesh>
      {/* obyektiv */}
      <Lens position={[0, -0.02, 0.69]} scale={0.62} focus={focus} />
      {/* matte box */}
      <group position={[0, -0.02, 1.62]}>
        {[[0, 0.42, 0, 0.18, 0, 0, 1.15, 0.02, 0.55], [0, -0.42, 0, -0.18, 0, 0, 1.15, 0.02, 0.55], [0.55, 0, 0, 0, -0.18, 0, 0.02, 0.85, 0.55], [-0.55, 0, 0, 0, 0.18, 0, 0.02, 0.85, 0.55]].map((d, i) => (
          <mesh key={i} position={[d[0], d[1], d[2]]} rotation={[-d[3], d[4], 0]} scale={[d[6], d[7], d[8]]}><boxGeometry args={[1, 1, 1]} /><primitive object={m.black} attach="material" /></mesh>
        ))}
      </group>
      {/* vizir */}
      <mesh position={[-0.35, 0.2, -0.85]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.09, 0.12, 0.45, 32]} /><primitive object={m.rubber} attach="material" /></mesh>
      {/* tutqich */}
      <mesh position={[0.62, -0.15, 0.25]}><boxGeometry args={[0.16, 0.5, 0.2]} /><primitive object={m.rubber} attach="material" /></mesh>
      {/* REC chirog'i */}
      <mesh position={[0.3, 0.38, 0.69]}><sphereGeometry args={[0.03, 16, 16]} /><meshBasicMaterial color={new THREE.Color('#ff2a3a').multiplyScalar(0.3 + rec * 2.5)} toneMapped={false} /></mesh>
      <Glow position={[0.3, 0.38, 0.72]} scale={0.35} color="#ff2a3a" opacity={rec * 0.9} />
    </group>
  );
};

/* ---------- Kinoplyonka spirali ---------- */
export const FilmSpiral: React.FC<{ turns?: number; radius?: number; pitch?: number; width?: number; offset?: number }> = ({ turns = 7, radius = 1.6, pitch = 0.9, width = 0.55, offset = 0 }) => {
  const geo = useMemo(() => {
    const seg = turns * 160;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const th = (i / seg) * turns * Math.PI * 2;
      const y = -(th / (Math.PI * 2)) * pitch;
      const c = Math.cos(th), s = Math.sin(th);
      const rIn = radius - width / 2, rOut = radius + width / 2;
      // ozgina qiyalik — zinapoyadek
      pos.push(c * rIn, y + 0.08, s * rIn, c * rOut, y - 0.08, s * rOut);
      const v = (th * radius) / (width * 8.0);
      uv.push(0, v, 1, v);
      if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, [turns, radius, pitch, width]);
  const tex = filmTex();
  tex.wrapT = THREE.RepeatWrapping;
  tex.offset.y = offset;
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.25} metalness={0.15} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.25} />
    </mesh>
  );
};

/* ---------- Diafragma (iris) ---------- */
export const Iris: React.FC<{ open: number; ringSpin?: number; blades?: number }> = ({ open, ringSpin = 0, blades = 9 }) => {
  const m = useMats();
  const bladeGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.4, 0); s.quadraticCurveTo(0, -0.12, 1.4, 0); s.lineTo(1.2, 1.6); s.lineTo(-1.6, 1.6); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 24 });
  }, []);
  const ringTex = fStopTex();
  ringTex.wrapS = THREE.RepeatWrapping; ringTex.offset.x = ringSpin;
  const r = 0.06 + open * 0.98;
  return (
    <group>
      {Array.from({ length: blades }, (_, i) => {
        const a = (i / blades) * Math.PI * 2 + open * 0.9;
        const twist = 0.55 - open * 0.25;
        return (
          <group key={i} rotation={[0, 0, a]}>
            <group position={[0, r, i * 0.014]} rotation={[0.02, 0, -twist]}>
              <mesh geometry={bladeGeo}><primitive object={m.satin} attach="material" /></mesh>
            </group>
          </group>
        );
      })}
      {/* korpus halqasi */}
      <mesh position={[0, 0, 0.06]}><ringGeometry args={[1.32, 2.6, 96]} /><primitive object={m.anod} attach="material" /></mesh>
      <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.45, 1.45, 0.14, 128, 1, true]} />
        <meshStandardMaterial map={ringTex} emissiveMap={ringTex} emissive="#ffffff" emissiveIntensity={0.12} side={THREE.DoubleSide} roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.17]}><torusGeometry args={[1.35, 0.035, 16, 128]} /><primitive object={m.chrome} attach="material" /></mesh>
      <mesh position={[0, 0, 0.17]}><torusGeometry args={[2.6, 0.06, 16, 128]} /><primitive object={m.satin} attach="material" /></mesh>
    </group>
  );
};

/* ---------- Xlopushka ---------- */
export const Clapper: React.FC<{ close: number; prod: string; director: string; cam: string }> = ({ close, prod, director, cam }) => {
  const st = stripesTex();
  const angle = -0.55 * (1 - close);
  return (
    <group>
      <mesh position={[0, 0, 0]}><boxGeometry args={[2.4, 1.8, 0.06]} /><meshStandardMaterial color="#101012" roughness={0.6} /></mesh>
      <mesh position={[0, 0, 0.031]}><planeGeometry args={[2.4, 1.8]} /><meshStandardMaterial map={slateTex(prod, director, cam)} roughness={0.75} emissiveMap={slateTex(prod, director, cam)} emissive="#ffffff" emissiveIntensity={0.12} /></mesh>
      {/* pastki taxtacha */}
      <mesh position={[0, 1.02, 0]}><boxGeometry args={[2.4, 0.24, 0.07]} /><meshStandardMaterial map={st} roughness={0.45} /></mesh>
      {/* yuqori taxtacha (sharnir chapda) */}
      <group position={[-1.2, 1.15, 0.0]} rotation={[0, 0, -angle]}>
        <mesh position={[1.2, 0.12, 0]}><boxGeometry args={[2.4, 0.24, 0.07]} /><meshStandardMaterial map={st} roughness={0.45} /></mesh>
      </group>
      <mesh position={[-1.17, 1.14, 0.05]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.06, 16]} /><meshStandardMaterial color="#cfcfd6" metalness={1} roughness={0.2} /></mesh>
    </group>
  );
};
