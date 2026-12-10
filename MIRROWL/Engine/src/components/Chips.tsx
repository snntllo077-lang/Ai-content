import React from 'react';
import { C, FONT, Format, SAFE, TYPE } from '../lib/brand';
import { A } from '../lib/look';
import { textEnv } from '../lib/motion';

const Chip: React.FC<{ text: string; size: number; tone: 'source' | 'label' }> = ({ text, size, tone }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: size * 0.5,
      padding: `${size * 0.42}px ${size * 0.7}px`,
      background: 'rgba(5,5,5,0.62)',
      border: `1px solid ${tone === 'source' ? 'rgba(198,161,91,0.55)' : 'rgba(232,227,216,0.35)'}`,
      borderRadius: 3,
      fontFamily: FONT.sans,
      fontWeight: 600,
      fontSize: size,
      letterSpacing: '0.16em',
      textTransform: 'uppercase',
      color: tone === 'source' ? A.hi : C.ivory,
      whiteSpace: 'nowrap',
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    }}
  >
    {tone === 'source' && <span style={{ color: A.hiSoft }}>Source</span>}
    {tone === 'source' && <span style={{ width: 4, height: 4, borderRadius: 2, background: A.hiSoft }} />}
    <span>{tone === 'source' ? text.replace(/^\s*source\s*[·:|-]\s*/i, '') : text}</span>
  </div>
);

/** SOURCE chip (every claim) + provenance label (ARCHIVAL / ILLUSTRATION / AI RECONSTRUCTION). Top-left of safe area. */
export const Chips: React.FC<{ source?: string; label?: string; t: number; t0: number; t1: number; format: Format }> = ({
  source,
  label,
  t,
  t0,
  t1,
  format,
}) => {
  if (!source && !label) return null;
  const s = SAFE[format];
  const size = TYPE[format].label;
  const op = textEnv(t, t0 + 0.25, t1);
  return (
    <div
      style={{
        position: 'absolute',
        left: s.x0,
        top: s.y0 + (format === 'short' ? 10 : 0),
        maxWidth: s.x1 - s.x0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 10,
        opacity: op,
      }}
    >
      {source && <Chip text={source} size={size} tone="source" />}
      {label && <Chip text={label} size={size * 0.85} tone="label" />}
    </div>
  );
};
