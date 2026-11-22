import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Egyptian, pullPose } from '../components/Egyptian';
import { Grain } from '../components/Grain';
import { C, FONT, H, W } from '../lib/brand';
import { clamp, ease, F, lerp, rnd, squash } from '../lib/motion';
import { hud, mythStampTime } from '../lib/hud';
import { beat } from '../lib/timeline';

const SEPIA = { sky: '#D8B27A', ground: '#B98B55', ink: '#3A2A1C' };
const SPROCKET = 96;

/** Old film of the Hollywood myth; a red «МИФ» stamp slams; then the film burns away (transition). */
export const Myth: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const b = beat('myth');
  const lt = t - b.t0;
  const tS = mythStampTime();
  const item = hud('myth');

  // gate weave (position only, no luminance flicker) + impact shake
  const weaveX = (rnd(`wx${Math.floor(frame / 2)}`) - 0.5) * 3;
  const weaveY = (rnd(`wy${Math.floor(frame / 2)}`) - 0.5) * 3;
  const sh = t > tS ? Math.exp(-(t - tS) * 14) : 0;
  const shakeX = Math.sin((t - tS) * 90) * 10 * sh;
  const shakeY = Math.cos((t - tS) * 70) * 6 * sh;
  const filmScroll = (lt * 40) % 270; // the strip creeps slowly

  // stamp: hover -> wind-up -> slam -> squash 1.2 x 0.8 -> spring back
  const tAppear = tS - F(14);
  let stamp: React.ReactNode = null;
  if (t >= tAppear) {
    let s = 1;
    let rot = -8;
    let shadow = 0;
    if (t < tS - F(6)) {
      s = lerp(1.9, 1.75, ease.outQuint(clamp((t - tAppear) / F(8))));
      shadow = 0.25;
    } else if (t < tS - F(3)) {
      s = lerp(1.75, 1.85, ease.outQuint(clamp((t - (tS - F(6))) / F(3)))); // anticipation
      rot = -11;
      shadow = 0.25;
    } else if (t < tS) {
      s = lerp(1.85, 1.0, ease.in(clamp((t - (tS - F(3))) / F(3))));
      shadow = 0.3;
    }
    const [qx, qy] = squash(t, tS);
    const opacity = clamp((t - tAppear) / F(4));
    stamp = (
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <mask id="stampWear">
            <rect x={0} y={0} width={W} height={H} fill="white" />
            {Array.from({ length: 70 }, (_, i) => (
              <circle key={i} cx={960 + (rnd(`sx${i}`) - 0.5) * 520} cy={470 + (rnd(`sy${i}`) - 0.5) * 230} r={1.5 + rnd(`sr${i}`) * 5} fill="black" />
            ))}
          </mask>
        </defs>
        {shadow > 0 && <ellipse cx={960} cy={600} rx={260 / s} ry={30 / s} fill={C.ink} opacity={shadow} />}
        <g opacity={opacity} transform={`translate(960 470) rotate(${rot}) scale(${s * qx} ${s * qy}) translate(-960 -470)`} mask="url(#stampWear)">
          <rect x={960 - 250} y={470 - 112} width={500} height={224} rx={26} fill="none" stroke={C.stampRed} strokeWidth={14} />
          <rect x={960 - 228} y={470 - 90} width={456} height={180} rx={16} fill="none" stroke={C.stampRed} strokeWidth={4} />
          <text x={960} y={470 + 60} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={item.size} fill={C.stampRed} letterSpacing="0.04em">
            {item.text}
          </text>
        </g>
      </svg>
    );
  }

  const scratches = Array.from({ length: 3 }, (_, i) => {
    const k = Math.floor(frame / 5);
    const x = SPROCKET + 40 + rnd(`sc${i}-${k}`) * (W - 2 * SPROCKET - 80);
    return rnd(`scv${i}-${k}`) > 0.45 ? <line key={i} x1={x} y1={0} x2={x + 6} y2={H} stroke={C.casing} strokeWidth={1.5} opacity={0.4} /> : null;
  });

  const phase = lt * 5;
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${weaveX + shakeX}px, ${weaveY + shakeY}px)` }}>
        <svg width={W} height={H}>
          <defs>
            <filter id="silhouette">
              <feFlood floodColor={SEPIA.ink} />
              <feComposite in2="SourceAlpha" operator="in" />
            </filter>
            <radialGradient id="vignette" cx="50%" cy="50%" r="70%">
              <stop offset="60%" stopColor={C.ink} stopOpacity={0} />
              <stop offset="100%" stopColor={C.ink} stopOpacity={0.55} />
            </radialGradient>
          </defs>
          {/* the image */}
          <rect x={0} y={0} width={W} height={H} fill={SEPIA.sky} />
          <circle cx={1420} cy={300} r={70} fill="#E8C68E" />
          <polygon points="1100,720 1500,250 1900,720" fill="#C79E66" />
          <rect x={0} y={720} width={W} height={H} fill={SEPIA.ground} />
          <g filter="url(#silhouette)">
            {/* sledge + block */}
            <rect x={1180} y={600} width={230} height={120} fill="black" />
            <rect x={1160} y={720} width={280} height={18} fill="black" />
            {Array.from({ length: 6 }, (_, i) => (
              <Egyptian key={i} x={330 + i * 130} y={740} s={0.9} dir={-1} kind="worker" pose={pullPose(phase + i * 0.7)} shadow={false} />
            ))}
            <Egyptian x={1560} y={740} s={1.05} dir={-1} kind="worker" pose={{ aF: [150, 30], aB: [10, 10], lF: [12, 0], lB: [-10, 0] }} shadow={false} />
          </g>
          {/* rope + chain + whip strokes */}
          <path d={`M1180 650 L${330 + 5 * 130 - 70} 600 L260 560`} stroke={SEPIA.ink} strokeWidth={5} fill="none" />
          <path d="M1560 470 Q1640 380 1730 430 Q1780 470 1800 540" stroke={SEPIA.ink} strokeWidth={4} fill="none" />
          <rect x={0} y={0} width={W} height={H} fill="url(#vignette)" />
          {scratches}
          {/* film strip edges with sprockets */}
          <rect x={0} y={0} width={SPROCKET} height={H} fill={C.ink} />
          <rect x={W - SPROCKET} y={0} width={SPROCKET} height={H} fill={C.ink} />
          {Array.from({ length: 6 }, (_, i) => {
            const y = -270 + i * 270 + filmScroll;
            return (
              <g key={i}>
                {[0, 1, 2].map((k) => (
                  <g key={k}>
                    <rect x={30} y={y + 40 + k * 80} width={36} height={46} rx={8} fill={SEPIA.ground} opacity={0.55} />
                    <rect x={W - 66} y={y + 40 + k * 80} width={36} height={46} rx={8} fill={SEPIA.ground} opacity={0.55} />
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
        <Grain strength={2.4} />
      </AbsoluteFill>
      {stamp}
    </AbsoluteFill>
  );
};
