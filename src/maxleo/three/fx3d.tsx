import React from 'react';
import * as THREE from 'three';
import { V3 } from './stage';

const r1 = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Puffs that rise, grow and fade. dir = drift per second. */
export const Smoke3D: React.FC<{ p: V3; t: number; t0?: number; n?: number; dark?: boolean; dir?: V3; size?: number; life?: number }> = ({ p, t, t0 = 0, n = 8, dark, dir = [-0.6, 0.8, 0], size = 0.35, life = 1.6 }) => {
  const el = t - t0;
  if (el < 0) return null;
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const age = (el + (i / n) * life) % life;
        if (el < (i / n) * life * 0.0) return null;
        const k = age / life;
        return (
          <mesh key={i} position={[dir[0] * age + (r1(i) - 0.5) * 0.4, dir[1] * age + r1(i + 5) * 0.2, dir[2] * age + (r1(i + 9) - 0.5) * 0.4]}>
            <sphereGeometry args={[size * (0.6 + k * 1.6), 14, 10]} />
            <meshStandardMaterial color={dark ? '#5E616B' : '#ECEFF4'} transparent opacity={(1 - k) * 0.85} roughness={1} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** One-shot dust ring on landing. */
export const Dust3D: React.FC<{ p: V3; t: number; t0: number; n?: number; r?: number; color?: string }> = ({ p, t, t0, n = 10, r = 0.8, color = '#D9D2C5' }) => {
  const el = t - t0;
  if (el < 0 || el > 1.2) return null;
  const k = el / 1.2;
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const d = r * (0.4 + (1 - Math.pow(1 - k, 3)) * 1.2);
        return (
          <mesh key={i} position={[Math.cos(a) * d, 0.15 + k * 0.3, Math.sin(a) * d]}>
            <sphereGeometry args={[0.18 + k * 0.25, 12, 8]} />
            <meshStandardMaterial color={color} transparent opacity={(1 - k) * 0.8} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Feathers bursting out and drifting down. */
export const Feathers3D: React.FC<{ p: V3; t: number; t0: number; n?: number; spread?: number }> = ({ p, t, t0, n = 26, spread = 2.4 }) => {
  const el = t - t0;
  if (el < 0) return null;
  const burst = 1 - Math.exp(-el * 5);
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const a = r1(i) * Math.PI * 2;
        const up = 0.4 + r1(i + 3) * 1.4;
        const d = spread * (0.3 + r1(i + 7) * 0.7) * burst;
        return (
          <mesh key={i} position={[Math.cos(a) * d + Math.sin(el * 3 + i) * 0.15, up * burst * 1.6 - el * 0.35, Math.sin(a) * d]} rotation={[el * (2 + r1(i)), el * 3 * (i % 2 ? 1 : -1), i]}>
            <planeGeometry args={[0.08, 0.2]} />
            <meshStandardMaterial color="#FFFDF6" side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Planks/boards flying with gravity. */
export const Debris3D: React.FC<{ p: V3; t: number; t0: number; n?: number; color?: string; power?: number }> = ({ p, t, t0, n = 12, color = '#B5543C', power = 1 }) => {
  const el = t - t0;
  if (el < 0) return null;
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const vx = (r1(i) - 0.5) * 6 * power;
        const vz = (r1(i + 2) - 0.2) * 5 * power;
        const vy = (2 + r1(i + 4) * 4) * power;
        const y = Math.max(0.05, vy * el - 4.9 * el * el);
        const land = vy * el - 4.9 * el * el < 0.05;
        return (
          <mesh key={i} position={[vx * el, y, vz * el]} rotation={land ? [0, i, Math.PI / 2] : [el * 8 * r1(i + 1), el * 5, el * 7 * r1(i + 8)]} castShadow>
            <boxGeometry args={[0.5, 0.06, 0.14]} />
            <meshStandardMaterial color={color} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Splash3D: React.FC<{ p: V3; t: number; t0: number; n?: number }> = ({ p, t, t0, n = 30 }) => {
  const el = t - t0;
  if (el < 0 || el > 1.6) return null;
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const a = r1(i) * Math.PI * 2;
        const v = 2 + r1(i + 1) * 3;
        const vy = 4 + r1(i + 2) * 5;
        const y = vy * el - 4.9 * el * el;
        if (y < -0.2) return null;
        return (
          <mesh key={i} position={[Math.cos(a) * v * el, y, Math.sin(a) * v * el]}>
            <sphereGeometry args={[0.08 + r1(i + 4) * 0.1, 10, 8]} />
            <meshStandardMaterial color="#BFE9FF" transparent opacity={0.85} roughness={0.1} />
          </mesh>
        );
      })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.5 + el * 2.5, 0.7 + el * 2.7, 48]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={Math.max(0, 1 - el)} />
      </mesh>
    </group>
  );
};
