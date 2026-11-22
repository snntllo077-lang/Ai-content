import React, { createContext, useContext } from 'react';
import { AbsoluteFill } from 'remotion';
import { H, W } from '../lib/brand';

export type Cam = { x: number; y: number; zoom: number; ox?: number; oy?: number };
const CamCtx = createContext<Cam>({ x: 0, y: 0, zoom: 1 });

/**
 * Camera that never parks: adds a slow 2% push and a few px of sway on top of
 * the scene's own camera move. `lt` = local scene time (s).
 */
export const drift = (lt: number, seed = 0): Cam => ({
  x: Math.sin(lt * 0.23 + seed) * 7,
  y: Math.cos(lt * 0.17 + seed * 1.7) * 4,
  zoom: 1 + 0.02 * (1 - Math.exp(-Math.max(0, lt) / 6)) + 0.004 * Math.sin(lt * 0.31 + seed),
});

export const addCam = (a: Cam, b: Cam): Cam => ({
  x: a.x + b.x,
  y: a.y + b.y,
  zoom: a.zoom * b.zoom,
  ox: a.ox ?? b.ox,
  oy: a.oy ?? b.oy,
});

export const Stage: React.FC<{ cam: Cam; bg?: string; children: React.ReactNode }> = ({ cam, bg, children }) => (
  <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
    <CamCtx.Provider value={cam}>{children}</CamCtx.Provider>
  </AbsoluteFill>
);

/**
 * Parallax layer. depth 0.2 background, 0.5 middle, 1.0 foreground.
 * Zoom pivots on (ox, oy) — screen centre by default.
 */
export const Layer: React.FC<{ depth: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ depth, children, style }) => {
  const cam = useContext(CamCtx);
  const ox = cam.ox ?? W / 2;
  const oy = cam.oy ?? H / 2;
  const z = 1 + (cam.zoom - 1) * (0.35 + 0.65 * depth);
  const tx = -cam.x * depth;
  const ty = -cam.y * depth;
  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{ position: 'absolute', inset: 0, overflow: 'visible', ...style }}
    >
      <g transform={`translate(${ox} ${oy}) scale(${z}) translate(${-ox + tx} ${-oy + ty})`}>{children}</g>
    </svg>
  );
};

export const useCam = () => useContext(CamCtx);

/** Same parallax transform as <Layer>, for HTML content (e.g. NOX cut-out images). */
export const HtmlLayer: React.FC<{ depth: number; children: React.ReactNode }> = ({ depth, children }) => {
  const cam = useContext(CamCtx);
  const ox = cam.ox ?? W / 2;
  const oy = cam.oy ?? H / 2;
  const z = 1 + (cam.zoom - 1) * (0.35 + 0.65 * depth);
  const tx = -cam.x * depth;
  const ty = -cam.y * depth;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transformOrigin: '0 0',
        transform: `translate(${ox}px, ${oy}px) scale(${z}) translate(${-ox + tx}px, ${-oy + ty}px)`,
      }}
    >
      {children}
    </div>
  );
};
