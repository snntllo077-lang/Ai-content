import React, { useMemo } from 'react';
import * as THREE from 'three';
import { rng } from './lib';
import { Box, Cap, Cyl, NOW, Sph, T, V3, flatMat } from './toon';

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

/* ---------- ball ---------- */
let ballTex: THREE.Texture | null = null;
const getBallTex = () => ballTex ?? (ballTex = canvasTex(512, 256, (g) => {
  g.fillStyle = '#f07a2a'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#1a1010'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); g.stroke();
  for (const x of [128, 384]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (const x of [0, 256, 512]) { g.beginPath(); g.ellipse(x, 128, 70, 140, 0, 0, Math.PI * 2); g.stroke(); }
}));
export const Ball: React.FC<{ position: V3; spin?: number; r?: number }> = ({ position, spin = 0, r = 0.13 }) => (
  <group position={position} rotation={[spin, spin * 0.3, 0]}>
    <mesh castShadow><sphereGeometry args={[r, 28, 20]} /><meshToonMaterial map={getBallTex()} /></mesh>
    <T g={Sph(r, 28, 20)} c="#000" ol={0.012} shadow={false} op={0} flat s={0.999} />
  </group>
);

/** parabola from a to b peaking h above the higher end */
export const arc = (a: V3, b: V3, h: number, u: number): V3 => {
  const top = Math.max(a[1], b[1]) + h;
  // y(u) = quadratic through a(0), top(~0.5..), b(1) — solve with apex param
  const y0 = a[1], y1 = b[1];
  const s = Math.sqrt(top - y0), e = Math.sqrt(top - y1); const um = s / (s + e);
  const y = u < um ? top - (top - y0) * Math.pow((um - u) / um, 2) : top - (top - y1) * Math.pow((u - um) / (1 - um), 2);
  return [a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u];
};

/* ---------- hoop ---------- */
export const RIM_Y = 2.75;
export const Hoop: React.FC<{ position?: V3; rotY?: number; net?: number; glow?: number }> = ({ position = [0, 0, 0], rotY = 0, net = 0, glow = 0 }) => {
  const board = useMemo(() => canvasTex(256, 160, (g) => {
    g.fillStyle = '#f4f7ff'; g.fillRect(0, 0, 256, 160);
    g.strokeStyle = '#e8413a'; g.lineWidth = 10; g.strokeRect(6, 6, 244, 148); g.strokeRect(88, 70, 80, 64);
  }), []);
  const sway = Math.sin(net * 9) * Math.exp(-net * 2.2) * (net > 0 ? 1 : 0);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <T g={Cyl(0.08, 0.1, 3.3, 14)} c="#2d2a3a" p={[0, 1.65, -0.75]} />
      <T g={Box(0.12, 0.12, 0.6)} c="#2d2a3a" p={[0, 3.1, -0.45]} />
      <mesh position={[0, 3.1, -0.14]} castShadow><boxGeometry args={[1.5, 0.95, 0.05]} /><meshToonMaterial map={board} emissive="#ffffff" emissiveIntensity={glow} /></mesh>
      <T g={Box(1.5, 0.95, 0.05)} c="#000" p={[0, 3.1, -0.14]} ol={0.014} flat op={0} shadow={false} s={0.999} />
      <T g={<torusGeometry args={[0.23, 0.018, 10, 40]} />} c="#ff5a1f" p={[0, RIM_Y, 0.15]} r={[Math.PI / 2, 0, 0]} ol={0.008} />
      <mesh position={[0, RIM_Y - 0.21 - sway * 0.06, 0.15]} scale={[1 + sway * 0.1, 1 - sway * 0.25, 1 + sway * 0.1]}>
        <cylinderGeometry args={[0.22, 0.13, 0.42, 14, 4, true]} />
        <meshBasicMaterial color="#ffffff" wireframe />
      </mesh>
    </group>
  );
};

/* ---------- courts ---------- */
const courtTex = (wood: boolean) => canvasTex(1024, 1024, (g) => {
  if (wood) {
    for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? '#e0a865' : '#d89b58'; g.fillRect(0, i * 32, 1024, 32); }
    g.fillStyle = 'rgba(40,80,200,0.85)'; g.fillRect(352, 0, 320, 380);
  } else {
    g.fillStyle = '#4d7fc4'; g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = '#e8743a'; g.fillRect(352, 0, 320, 380);
  }
  g.strokeStyle = '#ffffff'; g.lineWidth = 12;
  g.strokeRect(20, 20, 984, 984);
  g.strokeRect(352, 0, 320, 380);
  g.beginPath(); g.arc(512, 380, 160, 0, Math.PI); g.stroke();
  g.beginPath(); g.arc(512, 60, 450, 0.08, Math.PI - 0.08); g.stroke();
  g.beginPath(); g.moveTo(0, 1004); g.lineTo(1024, 1004); g.stroke();
});
export const Court: React.FC<{ wood?: boolean; size?: number; tint?: string }> = ({ wood, size = 12, tint = '#ffffff' }) => {
  const tex = useMemo(() => courtTex(!!wood), [wood]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -size / 2 + 1.2]} receiveShadow><planeGeometry args={[size, size]} /><meshToonMaterial map={tex} color={tint} /></mesh>;
};

export const Ground: React.FC<{ c: string; size?: number; y?: number }> = ({ c, size = 300, y = 0 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshToonMaterial color={c} /></mesh>
);

/* chain-link fence */
export const ChainFence: React.FC<{ z: number; x0: number; x1: number; h?: number }> = ({ z, x0, x1, h = 3 }) => (
  <group>
    {Array.from({ length: Math.floor((x1 - x0) / 2.5) + 1 }, (_, i) => <T key={i} g={Cyl(0.04, 0.04, h, 8)} c="#5a5f6a" p={[x0 + i * 2.5, h / 2, z]} ol={0.008} />)}
    <T g={Cyl(0.03, 0.03, x1 - x0, 8)} c="#5a5f6a" p={[(x0 + x1) / 2, h, z]} r={[0, 0, Math.PI / 2]} ol={0.006} />
    <mesh position={[(x0 + x1) / 2, h / 2, z]}><planeGeometry args={[x1 - x0, h, Math.round((x1 - x0) * 4), h * 4]} /><meshBasicMaterial color="#9aa3b2" wireframe transparent opacity={0.55} /></mesh>
  </group>
);

export const Tree: React.FC<{ position: V3; s?: number; c?: string }> = ({ position, s = 1, c = '#4caf6a' }) => (
  <group position={position} scale={s}>
    <T g={Cyl(0.1, 0.14, 1.4, 10)} c="#8a5a32" p={[0, 0.7, 0]} />
    <T g={Sph(0.75, 20, 16)} c={c} p={[0, 1.8, 0]} />
    <T g={Sph(0.5, 20, 16)} c={c} p={[0.45, 1.5, 0.15]} />
    <T g={Sph(0.45, 20, 16)} c={c} p={[-0.4, 1.55, -0.1]} />
  </group>
);

export const House: React.FC<{ position?: V3; w?: number; h?: number; d?: number; c?: string; seed?: number; lit?: boolean }> = ({ position, w = 2.4, h = 4, d = 2.5, c = '#e88aa0', seed = 1, lit }) => {
  const r = rng(seed);
  const win = Array.from({ length: Math.floor(h / 1.2) * 2 }, (_, i) => ({ x: (i % 2 ? 0.5 : -0.5) * w * 0.55, y: 0.9 + Math.floor(i / 2) * 1.2, on: r() > 0.45 }));
  return (
    <group position={position}>
      <T g={Box(w, h, d)} c={c} p={[0, h / 2, 0]} ol={0.02} />
      <T g={Box(w + 0.2, 0.18, d + 0.2)} c="#f6efe6" p={[0, h + 0.09, 0]} ol={0.015} />
      {win.map((x, i) => <T key={i} g={Box(0.42, 0.55, 0.04)} c={lit && x.on ? '#ffe39a' : '#3b3f6e'} em={lit && x.on ? '#ffcf6a' : undefined} emI={0.9} p={[x.x, x.y, d / 2 + 0.02]} ol={0.01} shadow={false} />)}
    </group>
  );
};

export const Lamp: React.FC<{ position: V3; intensity?: number }> = ({ position, intensity = 9 }) => (
  <group position={position}>
    <T g={Cyl(0.05, 0.07, 4, 12)} c="#2d2a3a" p={[0, 2, 0]} ol={0.012} />
    <T g={Box(0.7, 0.06, 0.06)} c="#2d2a3a" p={[0.3, 3.95, 0]} ol={0.01} />
    <T g={<coneGeometry args={[0.22, 0.2, 16, 1, false]} />} c="#2d2a3a" p={[0.6, 3.86, 0]} ol={0.01} />
    <T g={Sph(0.1)} c="#fff1b0" em="#ffd76a" emI={1.6} p={[0.6, 3.76, 0]} ol={0} shadow={false} />
    <spotLight position={[0.6, 3.75, 0]} target-position={[0.6, 0, 0]} angle={0.75} penumbra={0.6} color="#ffd890" intensity={intensity * 6} distance={14} decay={1.4} castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} />
    {/* light cone */}
    <mesh position={[0.6, 1.9, 0]}><coneGeometry args={[2.2, 3.7, 32, 1, true]} /><primitive object={flatMat('#ffd890', 0.07, true)} attach="material" /></mesh>
  </group>
);

export const Stars: React.FC<{ n?: number; r?: number; seed?: number; size?: number }> = ({ n = 600, r = 200, seed = 7, size = 2.6 }) => {
  const geo = useMemo(() => {
    const q = rng(seed); const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = q() * Math.PI * 2, ph = Math.acos(q() * 1.4 - 0.4);
      pos.set([r * Math.sin(ph) * Math.cos(th), Math.abs(r * Math.cos(ph)) + 5, r * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g;
  }, [n, r, seed]);
  return <points geometry={geo}><pointsMaterial color="#ffffff" size={size} sizeAttenuation={false} fog={false} /></points>;
};

/* ---------- weather ---------- */
export const Rain: React.FC<{ t: number; n?: number; area?: number; center?: V3 }> = ({ t, n = 700, area = 9, center = [0, 0, 0] }) => {
  const seeds = useMemo(() => { const q = rng(5); return Array.from({ length: n }, () => [q() - 0.5, q(), q() - 0.5, 0.8 + q() * 0.4]); }, [n]);
  const pos = new Float32Array(n * 6);
  seeds.forEach(([x, y, z, sp], i) => {
    const yy = 6 - (((y * 6 + t * 11 * sp) % 6) + 6) % 6;
    const X = center[0] + x * area, Z = center[2] + z * area;
    pos.set([X, yy, Z, X - 0.03, yy + 0.38, Z], i * 6);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return <lineSegments geometry={g}><lineBasicMaterial color="#cfe2ff" transparent opacity={0.6} /></lineSegments>;
};
export const Snow: React.FC<{ t: number; n?: number; area?: number }> = ({ t, n = 900, area = 10 }) => {
  const seeds = useMemo(() => { const q = rng(9); return Array.from({ length: n }, () => [q() - 0.5, q(), q() - 0.5, 0.6 + q() * 0.6, q() * 6]); }, [n]);
  const pos = new Float32Array(n * 3);
  seeds.forEach(([x, y, z, sp, ph], i) => {
    const yy = 6 - (((y * 6 + t * 0.9 * sp) % 6) + 6) % 6;
    pos.set([x * area + Math.sin(t * 1.3 + ph) * 0.2, yy, z * area + Math.cos(t + ph) * 0.15], i * 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return <points geometry={g}><pointsMaterial color="#ffffff" size={9} sizeAttenuation={false} /></points>;
};

/* ---------- arena ---------- */
export const Scoreboard: React.FC<{ position: V3; time: string; home: number; away: number; scale?: number; flash?: boolean }> = ({ position, time, home, away, scale = 1, flash }) => {
  const tex = useMemo(() => canvasTex(512, 320, (g) => {
    g.fillStyle = '#111018'; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = '#3a3850'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 310);
    g.font = 'bold 34px sans-serif'; g.textAlign = 'center';
    g.fillStyle = '#9ec8ff'; g.fillText('HOME', 105, 50); g.fillStyle = '#ff9a8a'; g.fillText('GUEST', 407, 50);
    g.font = 'bold 92px monospace'; g.fillStyle = '#ffd34d';
    g.fillText(String(home), 105, 140); g.fillText(String(away), 407, 140);
    g.font = 'bold 120px monospace'; g.fillStyle = flash ? '#ffffff' : '#ff4a3a'; g.fillText(time, 256, 285);
  }), [time, home, away, flash]);
  return (
    <group position={position} scale={scale}>
      <mesh><planeGeometry args={[2.6, 1.625]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <T g={Box(2.75, 1.78, 0.12)} c="#2a2836" p={[0, 0, -0.08]} ol={0.02} />
    </group>
  );
};

const FAN_COLORS = ['#e8413a', '#2f6fd6', '#ffd34d', '#3fae6a', '#f08aa0', '#8a6fd6', '#f08a3c', '#4fb3e8', '#ffffff'];
/** cheap crowd: bean + head, bobbing when cheering */
export const Crowd: React.FC<{ rows?: number; cols?: number; z0?: number; cheer?: number; seed?: number; x0?: number; dx?: number }> = ({ rows = 4, cols = 16, z0 = -7, cheer = 0, seed = 3, x0, dx = 0.62 }) => {
  const fans = useMemo(() => {
    const q = rng(seed); const out: { p: V3; c: string; ph: number }[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (q() < 0.08) continue;
      out.push({ p: [(x0 ?? -(cols - 1) * dx / 2) + c * dx + (r % 2) * dx / 2, 0.55 + r * 0.6, z0 - r * 0.75], c: FAN_COLORS[Math.floor(q() * FAN_COLORS.length)], ph: q() * 6 });
    }
    return out;
  }, [rows, cols, z0, seed, x0, dx]);
  const t = NOW.t;
  return (
    <group>
      {Array.from({ length: rows }, (_, r) => <T key={'s' + r} g={Box(cols * dx + 1.5, 0.6, 0.75)} c={r % 2 ? '#3a3f66' : '#454b78'} p={[0, 0.3 + r * 0.6, z0 - r * 0.75 - 0.1]} ol={0} />)}
      {fans.map((f, i) => {
        const b = cheer * Math.abs(Math.sin(t * 9 + f.ph)) * 0.18;
        return (
          <group key={i} position={[f.p[0], f.p[1] + b, f.p[2]]}>
            <T g={Cap(0.13, 0.2)} c={f.c} p={[0, 0.25, 0]} ol={0.01} shadow={false} />
            <T g={Sph(0.15, 16, 12)} c="#f7f2e8" p={[0, 0.58, 0]} ol={0.01} shadow={false} />
            {cheer > 0.2 && [-1, 1].map((k) => <T key={k} g={Cyl(0.015, 0.015, 0.3, 6)} c="#141018" p={[k * 0.15, 0.6, 0]} r={[0, 0, k * -0.4 + Math.sin(t * 9 + f.ph) * 0.2 * k]} ol={0} shadow={false} />)}
          </group>
        );
      })}
    </group>
  );
};

/** confetti burst from above */
export const Confetti: React.FC<{ t: number; start: number; n?: number; area?: number; center?: V3 }> = ({ t, start, n = 160, area = 6, center = [0, 0, 0] }) => {
  const ps = useMemo(() => { const q = rng(17); return Array.from({ length: n }, () => ({ x: (q() - 0.5) * area, z: (q() - 0.5) * area * 0.6, y0: 5 + q() * 3, sp: 0.9 + q() * 0.9, ph: q() * 6, c: FAN_COLORS[Math.floor(q() * 8)] })); }, [n, area]);
  const tt = t - start;
  if (tt < 0) return null;
  return (
    <group position={center}>
      {ps.map((p, i) => {
        const y = p.y0 - tt * p.sp * 1.4;
        if (y < 0) return null;
        return <mesh key={i} position={[p.x + Math.sin(tt * 3 + p.ph) * 0.3, y, p.z]} rotation={[tt * 5 + p.ph, tt * 3, p.ph]}><planeGeometry args={[0.09, 0.05]} /><primitive object={flatMat(p.c)} attach="material" /></mesh>;
      })}
    </group>
  );
};
