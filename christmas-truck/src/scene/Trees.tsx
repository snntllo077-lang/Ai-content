import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BULB_COLORS, GlowPoint, makeGlowGeometry, makeGlowMaterial, rng} from './glow';

type Tree = {x: number; z: number; h: number; r: number; rot: number; lights: number; scheme: number};

const Z_MAX = 340;
const Z_MIN = -500;

/** Roadside spruce rows. Near rows are fully decorated; deeper rows thin out into the fog. */
export const makeTrees = (): Tree[] => {
  const rand = rng(1234);
  const trees: Tree[] = [];
  const row = (x0: number, xj: number, spacing: number, lightChance: number, bulbs: number, side: number) => {
    for (let z = Z_MAX; z > Z_MIN; z -= spacing * (0.75 + rand() * 0.5)) {
      const h = 8 + rand() * 7;
      trees.push({
        x: side * (Math.abs(x0) + rand() * xj),
        z,
        h,
        r: h * (0.3 + rand() * 0.06),
        rot: rand() * Math.PI * 2,
        lights: rand() < lightChance ? bulbs : 0,
        scheme: rand() < 0.2 ? 1 : rand() < 0.08 ? 2 : 0,
      });
    }
  };
  // Right side (sunset side, background of the side-follow shot).
  row(11.5, 1.5, 7, 1, 170, 1);
  row(16.5, 2.5, 6.5, 0.95, 120, 1);
  row(21, 14, 5, 0.3, 45, 1);
  // Left side, beyond the median and the opposing carriageway.
  row(29, 1.5, 7, 1, 170, -1);
  row(34, 3, 6.5, 0.9, 110, -1);
  row(39, 16, 5.5, 0.25, 40, -1);
  return trees;
};

/** Needle + snow texture. Alpha makes the lower edge of every tier ragged like real branch tips. */
const makeNeedleTexture = () => {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const rand = rng(808);
  g.clearRect(0, 0, W, H);
  // Body of the tier (v = 0 at the bottom edge = canvas bottom).
  g.fillStyle = '#132a1b';
  g.fillRect(0, 0, W, H * 0.86);
  // Ragged hanging tips along the bottom.
  for (let x = 0; x < W; x += 3) {
    const len = H * (0.06 + rand() * 0.1);
    g.fillStyle = rand() < 0.5 ? '#173320' : '#1f3d27';
    g.fillRect(x, H * 0.84, 3 + rand() * 3, len);
  }
  // Needle strokes.
  for (let i = 0; i < 9000; i++) {
    const x = rand() * W;
    const y = rand() * H * 0.95;
    const l = 4 + rand() * 9;
    const shade = 30 + rand() * 45;
    g.strokeStyle = `rgb(${shade * 0.45 | 0},${shade | 0},${shade * 0.6 | 0})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rand() - 0.5) * 4, y + l);
    g.stroke();
  }
  // Snow resting on the branches: clumps, denser toward the top of the tier.
  for (let i = 0; i < 700; i++) {
    const y = H * Math.pow(rand(), 1.6) * 0.8;
    const x = rand() * W;
    const rx = 4 + rand() * 12;
    const ry = 2 + rand() * 4;
    const v = 215 + rand() * 40;
    g.fillStyle = `rgba(${v | 0},${(v + 4) | 0},${Math.min(255, v + 12) | 0},${0.55 + rand() * 0.4})`;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** Unit spruce: tiered cones with snow on the upper branch surfaces. */
const makeTreeGeometry = () => {
  const rand = rng(55);
  const parts: THREE.BufferGeometry[] = [];
  const green = new THREE.Color('#163322');
  const green2 = new THREE.Color('#25472d');
  const snow = new THREE.Color('#e9eef5');
  const tiers = 11;
  for (let k = 0; k < tiers; k++) {
    const f = k / (tiers - 1);
    const radius = 0.36 * (1 - f) + 0.05;
    const height = 0.2 - f * 0.06;
    const g = new THREE.ConeGeometry(radius, height, 16, 3, false);
    const yb = 0.08 + f * 0.8;
    g.translate(0, yb + height / 2, 0);
    // Ragged branch tips + snow patches.
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = pos.getY(i);
      const rr = Math.hypot(x, z);
      if (rr > 0.02) {
        const j = 1 + (rand() - 0.4) * 0.14;
        pos.setX(i, x * j);
        pos.setZ(i, z * j);
        pos.setY(i, y - rand() * 0.015 * (rr / radius));
      }
      const outer = rr / Math.max(radius, 1e-3);
      // Texture carries the detail; vertex colour only varies the tone a little.
      const c = new THREE.Color(1, 1, 1).lerp(green2, 0.0).multiplyScalar(0.85 + rand() * 0.3);
      void outer; void green; void snow;
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  const trunk = new THREE.CylinderGeometry(0.025, 0.035, 0.12, 6, 1, true);
  trunk.translate(0, 0.06, 0);
  const tc = new Float32Array(trunk.attributes.position.count * 3);
  for (let i = 0; i < tc.length; i += 3) tc.set([0.9, 0.6, 0.45], i);
  trunk.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  parts.push(trunk.toNonIndexed());
  for (const p of parts) if (!p.attributes.uv) p.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.attributes.position.count * 2), 2));
  return mergeGeometries(parts)!;
};

const surfaceRadius = (y: number) => 0.36 * Math.max(0, 1 - (y - 0.08) / 0.92) + 0.03;

export const Trees: React.FC = () => {
  const trees = useMemo(makeTrees, []);
  const geo = useMemo(makeTreeGeometry, []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: makeNeedleTexture(),
        alphaTest: 0.5,
        roughness: 0.95,
        envMapIntensity: 0.35,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const ref = useRef<THREE.InstancedMesh>(null);
  const ornRef = useRef<THREE.InstancedMesh>(null);

  const {bulbs, ornaments} = useMemo(() => {
    const rand = rng(4321);
    const bulbs: GlowPoint[] = [];
    const ornaments: {p: THREE.Vector3; s: number; c: THREE.Color}[] = [];
    const ornCols = ['#b3121f', '#d4a017', '#c0c6cf', '#1b4fa8', '#8c1a6a'].map((c) => new THREE.Color(c));
    for (const t of trees) {
      if (!t.lights) continue;
      const strands = 3;
      for (let i = 0; i < t.lights; i++) {
        const u = rand();
        const y = 0.12 + 0.84 * Math.sqrt(u) * 0.999; // more bulbs toward the wide bottom
        const strand = i % strands;
        const a = y * 6.5 * Math.PI * 2 + (strand * Math.PI * 2) / strands + rand() * 0.5 + t.rot;
        const r = surfaceRadius(y) * (1.0 + rand() * 0.08);
        let c: [number, number, number];
        if (t.scheme === 1) c = BULB_COLORS[4];
        else if (t.scheme === 2) c = BULB_COLORS[2];
        else c = BULB_COLORS[(i * 7 + Math.floor(rand() * 2)) % BULB_COLORS.length];
        bulbs.push({
          p: [t.x + Math.cos(a) * r * t.r * 2.75, y * t.h, t.z + Math.sin(a) * r * t.r * 2.75],
          c,
          size: 0.1 + rand() * 0.04,
          phase: rand(),
        });
      }
      // Star on top of near trees.
      if (t.lights >= 150)
        bulbs.push({p: [t.x, t.h * 1.0, t.z], c: [1.0, 0.85, 0.5], size: 0.22, phase: rand()});
      if (t.lights >= 110) {
        for (let i = 0; i < 14; i++) {
          const y = 0.18 + rand() * 0.7;
          const a = rand() * Math.PI * 2;
          const r = surfaceRadius(y) * 2.75 * t.r * 0.98;
          ornaments.push({
            p: new THREE.Vector3(t.x + Math.cos(a) * r, y * t.h - 0.1, t.z + Math.sin(a) * r),
            s: 0.11 + rand() * 0.07,
            c: ornCols[Math.floor(rand() * ornCols.length)],
          });
        }
      }
    }
    return {bulbs, ornaments};
  }, [trees]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    trees.forEach((t, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot);
      // Unit tree radius is 0.36; scale so the base radius matches t.r.
      const sxz = t.r / 0.36;
      m.compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(sxz, t.h, sxz));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
    ornaments.forEach((o, i) => {
      m.compose(o.p, new THREE.Quaternion(), new THREE.Vector3(o.s, o.s, o.s));
      ornRef.current!.setMatrixAt(i, m);
      ornRef.current!.setColorAt(i, o.c);
    });
    ornRef.current!.instanceMatrix.needsUpdate = true;
    if (ornRef.current!.instanceColor) ornRef.current!.instanceColor.needsUpdate = true;
    ornRef.current!.computeBoundingSphere();
  }, [trees, ornaments]);

  const bulbGeo = useMemo(() => makeGlowGeometry(bulbs), [bulbs]);
  const bulbMat = useMemo(() => makeGlowMaterial({twinkle: 0.45, maxSize: 80, intensity: 1.5, halo: 0.55}), []);
  const bulbMirror = useMemo(
    () => makeGlowMaterial({twinkle: 0.45, maxSize: 70, intensity: 1.0, halo: 0.6, mirror: true}),
    [],
  );
  const ornGeo = useMemo(() => new THREE.SphereGeometry(1, 10, 8), []);
  const ornMat = useMemo(() => new THREE.MeshStandardMaterial({metalness: 0.75, roughness: 0.22, envMapIntensity: 1.6}), []);

  return (
    <group>
      <instancedMesh ref={ref} args={[geo, mat, trees.length]} />
      <instancedMesh ref={ornRef} args={[ornGeo, ornMat, ornaments.length]} />
      <points geometry={bulbGeo} material={bulbMat} frustumCulled={false} />
      <points geometry={bulbGeo} material={bulbMirror} frustumCulled={false} />
    </group>
  );
};
