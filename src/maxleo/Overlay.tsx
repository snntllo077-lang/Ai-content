import React from 'react';
import { ensureFonts } from '../components/Fonts';
import { FONT } from '../lib/brand';
import { clamp, pop } from './kit';
import { INK } from './palette';
import { chunksFor, Shot } from './timing';

ensureFonts();

const outline = (px: number, color = INK) => ({ WebkitTextStroke: `${px}px ${color}`, paintOrder: 'stroke fill' as const });

/** Reference-style captions: 1–2 words, white bold sentence case with a soft drop shadow. */
export const CaptionsDoc: React.FC<{ shot: Shot; t: number }> = ({ shot, t }) => {
  const chunks = chunksFor(shot);
  const c = chunks.find((k) => t >= k.t0 && t < k.t1);
  if (!c) return null;
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 1230, display: 'flex', justifyContent: 'center', transform: 'translateY(-50%)' }}>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 66,
          lineHeight: 1,
          color: c.quoted ? '#FFE27A' : '#FFFFFF',
          whiteSpace: 'nowrap',
          textShadow: '0 3px 0 rgba(0,0,0,0.55), 0 0 18px rgba(0,0,0,0.55)',
        }}
      >
        {c.text}
      </div>
    </div>
  );
};

/** Big outlined CTA/title words (like the reference's end card). */
export const BigTitle: React.FC<{ shot: Shot; t: number; isLast: boolean }> = ({ shot, t, isLast }) => {
  if (!shot.banner) return null;
  const t0 = isLast ? shot.words[shot.words.length - 1].t0 + 0.1 : 0.05;
  if (t < t0) return null;
  const s = pop(t, t0, 0.35);
  const lines = shot.banner.split('\n');
  const fade = isLast ? 1 : 1 - clamp((t - (shot.dur - 0.25)) / 0.25);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 250, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: fade, transform: `scale(${s})` }}>
      {lines.map((l, i) => (
        <div
          key={l}
          style={{
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: lines.length > 1 && i === 0 ? 74 : 104,
            lineHeight: 1.0,
            color: i === lines.length - 1 ? '#FFB23F' : '#FFFFFF',
            textAlign: 'center',
            padding: '0 40px',
            textShadow: '0 6px 0 rgba(0,0,0,0.35), 0 0 30px rgba(0,0,0,0.45)',
            ...outline(12, '#2A1A0E'),
          }}
        >
          {l}
        </div>
      ))}
    </div>
  );
};

/** 1–2 word captions, centred in the lower third (clear of the Shorts/Reels UI). */
export const Captions: React.FC<{ shot: Shot; t: number }> = ({ shot, t }) => {
  const chunks = chunksFor(shot);
  const c = chunks.find((k) => t >= k.t0 && t < k.t1);
  if (!c) return null;
  const s = 0.75 + 0.25 * pop(t, c.t0, 0.16);
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 1420, display: 'flex', justifyContent: 'center', transform: 'translateY(-50%)' }}>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 104,
          lineHeight: 1,
          color: c.quoted ? '#FFD23F' : '#FFFFFF',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          transform: `scale(${s}) rotate(-2deg)`,
          textShadow: '0 10px 0 rgba(28,26,46,0.55)',
          ...outline(22),
        }}
      >
        {c.text}
      </div>
    </div>
  );
};

/** Title banner (first shot) or end card (last shot), from the shot list. */
export const Banner: React.FC<{ shot: Shot; t: number; isLast: boolean }> = ({ shot, t, isLast }) => {
  if (!shot.banner) return null;
  const t0 = isLast ? shot.words[shot.words.length - 1].t0 + 0.1 : 0.05;
  if (t < t0) return null;
  const s = pop(t, t0, 0.35);
  const lines = shot.banner.split('\n');
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: isLast ? 300 : 210, display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          background: '#FFD23F',
          border: `10px solid ${INK}`,
          borderRadius: 26,
          padding: '22px 40px 26px',
          boxShadow: `0 16px 0 ${INK}`,
          transform: `scale(${s}) rotate(-3deg)`,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: lines.length > 1 ? 82 : 92,
          lineHeight: 1.02,
          color: INK,
          textAlign: 'center',
          opacity: clamp(s * 3),
        }}
      >
        {lines.map((l) => (
          <div key={l}>{l}</div>
        ))}
      </div>
    </div>
  );
};

/** Small corner tag ("YEAR 1", "FLASHBACK") drawn by scenes. */
export const Tag: React.FC<{ text: string; t: number; color?: string }> = ({ text, t, color = '#FFFFFF' }) => (
  <div style={{ position: 'absolute', left: 70, top: 180, transform: `scale(${pop(t, 0.05, 0.3)}) rotate(-4deg)`, transformOrigin: 'left top' }}>
    <div style={{ background: color, border: `8px solid ${INK}`, borderRadius: 18, padding: '10px 26px', fontFamily: FONT, fontWeight: 900, fontSize: 64, color: INK }}>{text}</div>
  </div>
);
