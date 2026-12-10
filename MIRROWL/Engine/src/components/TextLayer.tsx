import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { C, FONT, Format, SAFE, TYPE } from '../lib/brand';
import { A, FILM } from '../lib/look';
import { clamp, ease, lerp, noise1, textEnv } from '../lib/motion';
import { wordTime } from '../lib/project';
import type { TextLayer as TL, TimedScene } from '../lib/project';
import { Rule } from './Logo';

/** Editorial text over a scene: title, kicker, big number or quote. Enters with a 12 px rise; still while read. */
/** "2.2 µm" at progress e (0..1): the digits run up from zero, keeping their decimals and suffix. */
const countUp = (value: string, e: number) => {
  const m = value.match(/^([^\d]*)(\d+(?:[.,]\d+)?)(.*)$/);
  if (!m) return value;
  const dec = (m[2].split(/[.,]/)[1] ?? '').length;
  return `${m[1]}${(parseFloat(m[2].replace(',', '.')) * e).toFixed(dec)}${m[3]}`;
};

/** Kinetic scale: a wide band (the familiar thing) drawn in, then a line `ratio` as wide (the tiny thing) strikes beside it. */
const Scale: React.FC<{ layer: Extract<TL, { kind: 'scale' }>; t: number; t0: number; t1: number; cue: number }> = ({ layer, t, t0, t1, cue }) => {
  const out = 1 - ease.in(clamp((t - (t1 - 0.25)) / 0.25));
  const band = ease.outExpo(clamp((t - t0 - 0.2) / 0.9));
  const line = ease.outExpo(clamp((t - cue) / 0.45));
  const flash = Math.exp(-Math.max(0, t - cue) * 5) * (t >= cue ? 1 : 0);
  const numIn = ease.outExpo(clamp((t - cue + 0.1) / 0.6));
  const W = 420;
  const top = 560;
  const H = 560;
  const bandX = 230;
  const lineX = 800;
  const lw = Math.max(2, W * layer.ratio);
  const label = (txt: string, cx: number, color: string, op: number) => (
    <div style={{ position: 'absolute', top: top + H + 34, left: cx, transform: 'translateX(-50%)', fontFamily: FONT.sans, fontWeight: 700, fontSize: 28, letterSpacing: '0.24em', color, opacity: op * out, whiteSpace: 'nowrap', textShadow: '0 2px 16px rgba(0,0,0,0.9)' }}>
      {txt}
    </div>
  );
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* the number, arriving in focus */}
      <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', opacity: numIn * out, filter: `blur(${(1 - numIn) * 16}px)` }}>
        <div style={{ fontFamily: FONT.serif, fontWeight: 700, fontSize: 200, lineHeight: 1, color: C.goldWarm, textShadow: '0 4px 30px rgba(0,0,0,0.8)' }}>{layer.value}</div>
        {layer.sub && (
          <div style={{ marginTop: 14, fontFamily: FONT.sans, fontWeight: 600, fontSize: 30, letterSpacing: '0.22em', textTransform: 'uppercase', color: C.goldAntique }}>{layer.sub}</div>
        )}
      </div>
      {/* the hair: a lit cylinder with faint cuticle scales */}
      <div
        style={{
          position: 'absolute',
          top,
          left: bandX,
          width: W,
          height: H,
          opacity: out,
          clipPath: `inset(0 0 ${(1 - band) * 100}% 0)`,
          background: `repeating-linear-gradient(172deg, rgba(0,0,0,0.16) 0 2px, transparent 2px 30px), linear-gradient(90deg, #1d1a16 0%, #6f685d 22%, #cfc6b6 48%, #8d8577 70%, #1d1a16 100%)`,
          borderRadius: 6,
          boxShadow: '0 0 50px rgba(0,0,0,0.6)',
        }}
      />
      {/* the error: a gold line 1/50 as wide */}
      <div
        style={{
          position: 'absolute',
          top,
          left: lineX - lw / 2,
          width: lw,
          height: H * line,
          opacity: out,
          background: `linear-gradient(180deg, ${C.logoGold}, ${C.goldWarm})`,
          boxShadow: `0 0 ${18 + 40 * flash}px rgba(229,167,63,${0.7 + 0.3 * flash})`,
        }}
      />
      {label(layer.big, bandX + W / 2, C.logoSilver, band)}
      {label(layer.small, lineX, C.goldWarm, line)}
    </AbsoluteFill>
  );
};


const SHADOW = '0 4px 30px rgba(0,0,0,0.8)';
const smallCaps = (size: number, color: string): React.CSSProperties => ({
  fontFamily: FONT.sans,
  fontWeight: 700,
  fontSize: size,
  letterSpacing: '0.22em',
  textTransform: 'uppercase',
  color,
  textShadow: '0 2px 14px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.85)',
  whiteSpace: 'nowrap',
});
const cueOf = (scene: TimedScene | undefined, t0: number, word?: string, at = 0.8) =>
  scene ? wordTime(scene, word, at) : t0 + at;

/** Ratio bars: the reference bar, then the real one stretching to its multiple while the number counts up. */
const Bars: React.FC<{ layer: Extract<TL, { kind: 'bars' }>; t: number; t0: number; t1: number; cue: number }> = ({ layer, t, t0, t1, cue }) => {
  const out = 1 - ease.in(clamp((t - (t1 - 0.25)) / 0.25));
  const vmax = Math.max(...layer.bars.map((b) => b.value));
  const ref = layer.bars[0].value;
  const X0 = 110;
  const MAXW = 700; // longest bar ends at 810: its value label still sits inside the safe area
  const grow = ease.outExpo(clamp((t - cue) / 1.2));
  const flash = t >= cue ? Math.exp(-(t - cue) * 4) : 0;
  const m = layer.value.match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/);
  const target = m ? parseFloat(m[2]) : 1;
  const dec = m ? (m[2].split('.')[1] ?? '').length : 0;
  const shown = m ? `${m[1]}${(1 + (target - 1) * grow).toFixed(dec)}${m[3]}` : layer.value;
  const numIn = ease.outExpo(clamp((t - t0 - 0.1) / 0.6));
  const top0 = 700;
  const gap = 165;
  const last = layer.bars.length - 1;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: out }}>
      <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', opacity: numIn, filter: `blur(${(1 - numIn) * 14}px)` }}>
        <div style={{ fontFamily: FONT.serif, fontWeight: 700, fontSize: 210, lineHeight: 1, color: A.hi, textShadow: SHADOW, fontVariantNumeric: 'lining-nums tabular-nums' }}>{shown}</div>
      </div>
      {layer.bars.map((b, i) => {
        const appear = ease.outExpo(clamp((t - t0 - 0.3 - i * 0.25) / 0.8));
        const v = i === last ? lerp(ref, b.value, grow) : b.value;
        const w = (v / vmax) * MAXW * appear;
        const gold = i === last;
        const y = top0 + i * gap;
        return (
          <React.Fragment key={i}>
            <div style={{ position: 'absolute', top: y - 46, left: X0, ...smallCaps(24, gold ? A.hot : A.cool), opacity: appear }}>{b.label}</div>
            <div
              style={{
                position: 'absolute',
                top: y,
                left: X0,
                width: w,
                height: 58,
                borderRadius: 3,
                background: gold ? (FILM ? `linear-gradient(90deg, ${A.hotDeep}, ${A.hot})` : `linear-gradient(90deg, ${C.goldAntique}, ${C.logoGold})`) : `linear-gradient(90deg, ${A.coolDeep}, ${A.cool})`,
                boxShadow: gold ? `0 0 ${20 + 50 * flash}px ${FILM ? `rgba(255,106,61,${0.45 + 0.4 * flash})` : `rgba(229,167,63,${0.45 + 0.4 * flash})`}` : '0 0 18px rgba(0,0,0,0.6)',
              }}
            />
            <div style={{ position: 'absolute', top: y + 4, left: X0 + w + 18, fontFamily: FONT.serif, fontWeight: 700, fontSize: 46, lineHeight: 1, color: gold ? A.hot : A.cool, opacity: appear, textShadow: SHADOW, whiteSpace: 'nowrap' }}>
              {v.toFixed(dec)}
            </div>
          </React.Fragment>
        );
      })}
      {layer.sub && (
        <div style={{ position: 'absolute', top: top0 + layer.bars.length * gap - 30, left: 0, right: 0, textAlign: 'center', ...smallCaps(26, A.hiSoft), opacity: ease.outExpo(clamp((t - cue - 0.6) / 0.6)) }}>
          {layer.sub}
        </div>
      )}
    </AbsoluteFill>
  );
};

const TONE = { gold: C.goldWarm, silver: C.logoSilver, ivory: C.ivory, cool: A.cool, hot: A.hot } as const;
const tone = (k?: string) => TONE[k as keyof typeof TONE] ?? C.goldWarm; // unknown tone: gold, never invisible

/** Altitude lines over the rendered limb, at true scale: each is drawn left to right on its word. */
const Pass: React.FC<{ layer: Extract<TL, { kind: 'pass' }>; t: number; t0: number; t1: number; scene?: TimedScene }> = ({ layer, t, t0, t1, scene }) => {
  const { width: W } = useVideoConfig();
  const kmPx = layer.kmPx ?? 2.6;
  const limbY = layer.limbY ?? 1180;
  const R = (layer.radiusKm ?? 3389.5) * kmPx;
  const cx = W / 2;
  const cy = limbY + R;
  const yAt = (r: number, x: number) => cy - Math.sqrt(r * r - (x - cx) * (x - cx));
  const out = 1 - ease.in(clamp((t - (t1 - 0.3)) / 0.3));
  const ys = layer.lines.map((l) => yAt(R + l.km * kmPx, cx));
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: out }}>
      <svg width={W} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          {layer.lines.map((_, i) => {
            const cue = cueOf(scene, t0, layer.lines[i].word, layer.lines[i].at ?? 0.3 + i * 1.2);
            const p = ease.outQuint(clamp((t - cue + 0.05) / 1.1));
            return (
              <clipPath id={`pass-${i}`} key={i}>
                <rect x={0} y={0} width={W * p} height={1920} />
              </clipPath>
            );
          })}
          <filter id="pass-glow" x="-10%" y="-200%" width="120%" height="500%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        {layer.lines.map((l, i) => {
          const r = R + l.km * kmPx;
          const col = tone(l.tone);
          const d = `M 0 ${yAt(r, 0)} A ${r} ${r} 0 0 1 ${W} ${yAt(r, W)}`;
          const dash = l.tone === 'silver' ? '16 12' : undefined;
          const cue = cueOf(scene, t0, l.word, l.at ?? 0.3 + i * 1.2);
          const p = ease.outQuint(clamp((t - cue + 0.05) / 1.1));
          const dx = W * p;
          return (
            <g key={i}>
              <path d={d} stroke={col} strokeWidth={8} fill="none" opacity={0.5} filter="url(#pass-glow)" clipPath={`url(#pass-${i})`} strokeDasharray={dash} />
              <path d={d} stroke={col} strokeWidth={3.5} fill="none" clipPath={`url(#pass-${i})`} strokeDasharray={dash} />
              {p > 0.001 && p < 0.999 && <circle cx={dx} cy={yAt(r, dx)} r={7} fill={col} style={{ filter: `drop-shadow(0 0 10px ${col})` }} />}
            </g>
          );
        })}
      </svg>
      {layer.lines.map((l, i) => {
        const cue = cueOf(scene, t0, l.word, l.at ?? 0.3 + i * 1.2);
        const a = ease.outExpo(clamp((t - cue - 0.1) / 0.6));
        const y = ys[i];
        // a label goes under its line when another line sits less than 110 px above it
        const below = ys.some((o, j) => j !== i && o < y && y - o < 110);
        const col = tone(l.tone);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 80,
              top: below ? y + 16 : y - 16 - 70,
              height: 70,
              display: 'flex',
              alignItems: 'baseline',
              gap: 16,
              opacity: a,
              transform: `translateY(${(1 - a) * (below ? -8 : 8)}px)`,
            }}
          >
            <span style={{ fontFamily: FONT.serif, fontWeight: 700, fontSize: 68, lineHeight: 1, color: col, textShadow: SHADOW, fontVariantNumeric: 'lining-nums' }}>{l.km}</span>
            <span style={smallCaps(26, col)}>km</span>
            <span style={{ ...smallCaps(24, C.logoSilver), marginLeft: 10 }}>{l.label}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Telemetry trace that flatlines on the cue word; a UTC clock runs to the documented moment of loss. */
const Signal: React.FC<{ layer: Extract<TL, { kind: 'signal' }>; t: number; t0: number; t1: number; scene?: TimedScene }> = ({ layer, t, t0, t1, scene }) => {
  const { width: W } = useVideoConfig();
  const cue = cueOf(scene, t0, layer.word, layer.at ?? 0.8);
  const out = 1 - ease.in(clamp((t - (t1 - 0.3)) / 0.3));
  const inn = ease.outExpo(clamp((t - t0) / 0.5));
  const lost = ease.outQuint(clamp((t - cue) / 0.14));
  const Y = 1010;
  const x0 = 90;
  const x1 = W - 90;
  const amp = 44 * (1 - lost);
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += 4) {
    const k = (x - x0) / (x1 - x0);
    const env = Math.sin(Math.PI * k) ** 0.35; // taper at the ends
    const live = Math.sin((x / 64) * 2 * Math.PI - t * 9) * 0.78 + 0.22 * noise1(x / 11 + t * 24, 'carrier');
    const floor = 1.2 * noise1(x / 5 + t * 30, 'floor');
    pts.push(`${x},${(Y + (amp * live + floor) * env).toFixed(1)}`);
  }
  const col = lost > 0.5 ? C.logoSilver : FILM ? A.cool : C.goldWarm;
  // clock: "09:04:52" reached exactly at the cue word
  let clock: string | null = null;
  if (layer.clock) {
    const [hh, mm, ss] = layer.clock.split(':').map(Number);
    const tt = hh * 3600 + mm * 60 + ss - Math.max(0, cue - t);
    const h = Math.floor(tt / 3600);
    const m = Math.floor((tt % 3600) / 60);
    const sec = Math.floor(tt % 60); // whole seconds: the report gives the time of loss to the second
    clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')} UTC`;
  }
  const losIn = ease.outExpo(clamp((t - cue - 0.2) / 0.5));
  const noteIn = ease.outExpo(clamp((t - cue - 0.9) / 0.6));
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: out * inn }}>
      <div style={{ position: 'absolute', bottom: 1920 - (Y - 90), left: x0, maxWidth: x1 - x0 - (clock ? 300 : 0), ...smallCaps(24, FILM ? A.cool : C.goldAntique), whiteSpace: 'normal', lineHeight: 1.5 }}>{layer.label ?? 'Carrier signal'}</div>
      {clock && <div style={{ position: 'absolute', bottom: 1920 - (Y - 86), right: W - x1, fontFamily: FONT.sans, fontWeight: 600, fontSize: 28, letterSpacing: '0.08em', color: lost > 0.5 ? C.logoSilver : C.ivory, fontVariantNumeric: 'tabular-nums', textShadow: SHADOW }}>{clock}</div>}
      <svg width={W} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <polyline points={pts.join(' ')} fill="none" stroke={col} strokeWidth={9} opacity={0.35 * (1 - 0.6 * lost)} style={{ filter: 'blur(6px)' }} />
        <polyline points={pts.join(' ')} fill="none" stroke={col} strokeWidth={3} opacity={1 - 0.45 * lost} />
      </svg>
      <div style={{ position: 'absolute', top: Y + 80, left: 0, right: 0, textAlign: 'center', opacity: losIn, transform: `translateY(${(1 - losIn) * 10}px)` }}>
        <div style={{ fontFamily: FONT.serif, fontWeight: 600, fontSize: 70, lineHeight: 1, color: C.ivory, textShadow: SHADOW }}>Loss of signal</div>
      </div>
      {layer.note && (
        <div style={{ position: 'absolute', top: Y + 172, left: 0, right: 0, textAlign: 'center', opacity: noteIn, ...smallCaps(28, FILM ? A.hot : C.goldWarm) }}>{layer.note}</div>
      )}
    </AbsoluteFill>
  );
};

export const TextLayer: React.FC<{ layer: TL; t: number; t0: number; t1: number; format: Format; cue?: number; scene?: TimedScene }> = ({
  layer,
  t,
  t0,
  t1,
  format,
  cue,
  scene,
}) => {
  if (layer.kind === 'scale') return <Scale layer={layer} t={t} t0={t0} t1={t1} cue={cue ?? t0 + 0.9} />;
  if (layer.kind === 'bars') return <Bars layer={layer} t={t} t0={t0} t1={t1} cue={cueOf(scene, t0, layer.word, 0.9)} />;
  if (layer.kind === 'pass') return <Pass layer={layer} t={t} t0={t0} t1={t1} scene={scene} />;
  if (layer.kind === 'signal') return <Signal layer={layer} t={t} t0={t0} t1={t1} scene={scene} />;
  const T = TYPE[format];
  const s = SAFE[format];
  const env = textEnv(t, t0 + 0.15, t1);
  const rise = (1 - ease.outExpo(clamp((t - t0 - 0.15) / 0.4))) * 12;
  const ruleP = ease.outExpo(clamp((t - t0 - 0.35) / 0.6));
  // Shorts: editorial text sits in the upper-middle band, clear of captions.
  const centerY = format === 'short' ? 760 : 470;
  const box: React.CSSProperties = {
    position: 'absolute',
    left: s.x0,
    width: s.x1 - s.x0,
    top: centerY,
    transform: `translateY(calc(-50% + ${rise}px))`,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: T.kicker * 0.7,
    opacity: env,
  };
  const sub = (txt?: string) =>
    txt ? (
      <div style={{ fontFamily: FONT.sans, fontWeight: 600, fontSize: T.kicker, letterSpacing: '0.22em', textTransform: 'uppercase', color: A.hiSoft, textShadow: '0 2px 14px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.85)' }}>
        {txt}
      </div>
    ) : null;
  const shadow = '0 4px 30px rgba(0,0,0,0.8)';

  let body: React.ReactNode = null;
  if (layer.kind === 'title') {
    body = (
      <>
        <div style={{ fontFamily: FONT.serif, fontWeight: 600, fontSize: T.title, lineHeight: 1.02, color: C.ivory, textShadow: shadow }}>{layer.value}</div>
        <Rule width={(s.x1 - s.x0) * 0.45} p={ruleP} />
        {sub(layer.sub)}
      </>
    );
  } else if (layer.kind === 'kicker') {
    body = (
      <>
        <Rule width={(s.x1 - s.x0) * 0.3} p={ruleP} />
        <div style={{ fontFamily: FONT.sans, fontWeight: 700, fontSize: T.kicker * 1.25, letterSpacing: '0.24em', textTransform: 'uppercase', color: A.hi, textShadow: shadow }}>
          {layer.value}
        </div>
        <Rule width={(s.x1 - s.x0) * 0.3} p={ruleP} />
      </>
    );
  } else if (layer.kind === 'number') {
    const e = ease.outExpo(clamp((t - t0 - 0.15) / 0.9));
    const f = layer.focusIn ? 1 - ease.outQuint(clamp((t - t0 - 0.1) / 0.7)) : 0;
    body = (
      <>
        <div
          style={{
            fontFamily: FONT.serif,
            fontWeight: 700,
            fontSize: T.number,
            lineHeight: 0.9,
            color: C.goldWarm,
            textShadow: shadow,
            fontVariantNumeric: layer.count ? 'lining-nums tabular-nums' : 'lining-nums',
            filter: f > 0.01 ? `blur(${(f * 18).toFixed(2)}px)` : undefined,
            letterSpacing: layer.focusIn ? `${(f * 0.12).toFixed(3)}em` : undefined,
            whiteSpace: 'nowrap',
          }}
        >
          {layer.count ? countUp(layer.value, e) : layer.value}
        </div>
        {sub(layer.sub)}
      </>
    );
  } else if (layer.kind === 'quote') {
    body = (
      <>
        <div style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontWeight: 600, fontSize: T.quote, lineHeight: 1.12, color: C.ivory, textShadow: shadow }}>
          <span style={{ color: A.hiSoft }}>“</span>
          {layer.value}
          <span style={{ color: A.hiSoft }}>”</span>
        </div>
        <Rule width={(s.x1 - s.x0) * 0.25} p={ruleP} />
        {sub(layer.sub)}
      </>
    );
  }
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={box}>{body}</div>
    </AbsoluteFill>
  );
};
