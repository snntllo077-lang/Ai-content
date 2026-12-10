import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useVideoConfig } from 'remotion';
import { C, FONT, FPS } from '../lib/brand';
import { clamp, ease, lerp } from '../lib/motion';
import { wordTime } from '../lib/project';
import type { Grade, Move, Pull, TimedScene } from '../lib/project';
import { A, FILM } from '../lib/look';

const FILTER: Record<Grade, string> = {
  nightGold: 'saturate(0.7) contrast(1.08) brightness(0.9) sepia(0.16)',
  mono: 'grayscale(1) sepia(0.14) contrast(1.12) brightness(0.92)',
  natural: 'contrast(1.03) brightness(0.96)',
  // full colour, split-toned by the #film-grade SVG filter (FilmDefs): teal shadows, warm highlights
  film: 'url(#film-grade) saturate(1.22) contrast(1.06) brightness(1.02)',
};
const DEFAULT_GRADE: Grade = FILM ? 'film' : 'nightGold';

/** The film look's colour curves, referenced by CSS `filter: url(#film-grade)`. Mounted once per composition. */
export const FilmDefs: React.FC = () =>
  FILM ? (
    <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <filter id="film-grade" colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0 0.13 0.31 0.52 0.73 0.89 1" />
            <feFuncG type="table" tableValues="0.01 0.15 0.32 0.51 0.7 0.86 0.97" />
            <feFuncB type="table" tableValues="0.05 0.2 0.35 0.5 0.64 0.78 0.9" />
          </feComponentTransfer>
        </filter>
      </defs>
    </svg>
  ) : null;

/** "Night Gold" grade layers over any plate: warm highlights, bronze shadows. */
const GradeOverlay: React.FC<{ grade: Grade }> = ({ grade }) =>
  grade === 'natural' || grade === 'film' ? null : (
    <>
      <AbsoluteFill style={{ background: C.goldWarm, mixBlendMode: 'soft-light', opacity: grade === 'mono' ? 0.12 : 0.22 }} />
      <AbsoluteFill style={{ background: C.bronze, mixBlendMode: 'multiply', opacity: 0.18 }} />
    </>
  );

/** Low-key "spotlight": the subject stays lit, the studio backdrop falls off to near-black. */
const Spotlight: React.FC<{ focus: [number, number] }> = ({ focus }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 62% 48% at ${focus[0] * 100}% ${focus[1] * 100 + 4}%, transparent 30%, rgba(5,5,5,0.55) 72%, rgba(5,5,5,0.9) 100%)`,
    }}
  />
);

/** Camera on a still: never static unless asked. p = 0..1 through the shot. */
const cameraFor = (move: Move, p: number, focus: [number, number]) => {
  const e = ease.inOutSine(clamp(p));
  const [fx, fy] = focus;
  switch (move) {
    case 'pushIn':
      return { s: lerp(1.02, 1.1, e), x: 0, y: 0, ox: fx, oy: fy };
    case 'pullOut':
      return { s: lerp(1.12, 1.03, e), x: 0, y: 0, ox: fx, oy: fy };
    case 'panLeft':
      return { s: 1.12, x: lerp(3.5, -3.5, e), y: 0, ox: 0.5, oy: fy };
    case 'panRight':
      return { s: 1.12, x: lerp(-3.5, 3.5, e), y: 0, ox: 0.5, oy: fy };
    case 'rise':
      return { s: 1.12, x: 0, y: lerp(3.5, -3.5, e), ox: fx, oy: 0.5 };
    case 'fall':
      return { s: 1.12, x: 0, y: lerp(-3.5, 3.5, e), ox: fx, oy: 0.5 };
    default:
      return { s: 1.0, x: 0, y: 0, ox: 0.5, oy: 0.5 };
  }
};

/** Rack focus: blur (px) and a slight lens-breathing scale, reaching sharp 0.15 s after the cue word starts. */
const pullAt = (scene: TimedScene, pull: Pull | undefined, t: number) => {
  if (!pull) return { blur: 0, breathe: 1 };
  const cue = wordTime(scene, pull.word, pull.at ?? 0.8) + 0.15;
  const e = ease.outQuint(clamp((t - (cue - 0.55)) / 0.55));
  return { blur: (pull.blur ?? 22) * (1 - e), breathe: 1 + 0.035 * (1 - e) };
};

const asset = (f: string) => staticFile(`project/assets/${f}`);

/** The picture of one scene at time t (seconds, absolute). */
export const Plate: React.FC<{ scene: TimedScene; t: number }> = ({ scene, t }) => {
  const { width: FW, height: FH } = useVideoConfig();
  const v = scene.visual;
  const p = (t - scene.t0) / Math.max(0.1, scene.t1 - scene.t0);
  if (v.type === 'image' && v.parallax) {
    // the depth move is baked into the clip (scripts/parallax.py); only grade, focus pull and light remain
    const grade = v.grade ?? DEFAULT_GRADE;
    const pl = pullAt(scene, v.pull, t);
    return (
      <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
        <Sequence from={Math.round(scene.t0 * FPS)} layout="none">
          <AbsoluteFill style={{ transform: `scale(${pl.breathe})` }}>
            <OffthreadVideo
              src={asset(`px/${scene.id}.mp4`)}
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover', filter: `${FILTER[grade]}${pl.blur > 0.05 ? ` blur(${pl.blur.toFixed(2)}px)` : ''}` }}
            />
          </AbsoluteFill>
        </Sequence>
        <GradeOverlay grade={grade} />
        {grade !== 'natural' && <Spotlight focus={[0.5, 0.45]} />}
      </AbsoluteFill>
    );
  }
  if (v.type === 'image') {
    const grade = v.grade ?? DEFAULT_GRADE;
    const cam0 = cameraFor(v.move ?? 'pushIn', p, v.focus ?? [0.5, 0.45]);
    const cam = { ...cam0, s: cam0.s * (v.zoom ?? 1) };
    const fit = v.fit ?? 'cover';
    const pl = pullAt(scene, v.pull, t);
    const pix: React.CSSProperties = v.pixelated ? { imageRendering: 'pixelated' } : {};
    return (
      <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
        {fit === 'contain' && (
          <Img
            src={staticFile(`project/assets/${v.src}`)}
            style={{ position: 'absolute', inset: -80, width: 'calc(100% + 160px)', height: 'calc(100% + 160px)', objectFit: 'cover', filter: `${FILTER[grade]} blur(40px) brightness(0.45)` }}
          />
        )}
        <AbsoluteFill
          style={{
            transform: `translate(${cam.x}%, ${cam.y}%) scale(${cam.s * pl.breathe})`,
            transformOrigin: `${cam.ox * 100}% ${cam.oy * 100}%`,
          }}
        >
          <Img
            src={staticFile(`project/assets/${v.src}`)}
            style={{ ...pix, width: '100%', height: '100%', objectFit: fit, objectPosition: `${(v.focus?.[0] ?? 0.5) * 100}% ${(v.focus?.[1] ?? 0.45) * 100}%`, filter: `${FILTER[grade]}${pl.blur > 0.05 ? ` blur(${pl.blur.toFixed(2)}px)` : ''}` }}
          />
        </AbsoluteFill>
        <GradeOverlay grade={grade} />
        {grade !== 'natural' && <Spotlight focus={v.focus ?? [0.5, 0.45]} />}
      </AbsoluteFill>
    );
  }
  if (v.type === 'split') {
    const f = v.focus ?? [0.5, 0.42];
    const cam = cameraFor('pushIn', p, f);
    const img = (filter: string) => (
      <AbsoluteFill style={{ transform: `scale(${cam.s})`, transformOrigin: `${f[0] * 100}% ${f[1] * 100}%` }}>
        <Img src={staticFile(`project/assets/${v.src}`)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${f[0] * 100}% ${f[1] * 100}%`, filter }} />
      </AbsoluteFill>
    );
    const seam = ease.outExpo(clamp((t - scene.t0 - 0.5) / 0.8));
    return (
      <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
        <AbsoluteFill style={{ clipPath: 'inset(0 50% 0 0)' }}>
          {img(FILTER.nightGold + ' brightness(0.95)')}
          <AbsoluteFill style={{ background: C.goldWarm, mixBlendMode: 'soft-light', opacity: 0.45 }} />
          <AbsoluteFill style={{ background: C.bronze, mixBlendMode: 'multiply', opacity: 0.25 }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ clipPath: 'inset(0 0 0 50%)' }}>
          {img('grayscale(1) contrast(1.15) brightness(0.95)')}
          <AbsoluteFill style={{ background: '#9FB3C8', mixBlendMode: 'soft-light', opacity: 0.25 }} />
        </AbsoluteFill>
        <Spotlight focus={f} />
        <div style={{ position: 'absolute', left: '50%', top: `${50 - 50 * seam}%`, height: `${100 * seam}%`, width: 2, marginLeft: -1, background: `linear-gradient(180deg, transparent, ${C.goldWarm} 20%, ${C.logoSilver} 80%, transparent)`, boxShadow: '0 0 18px rgba(212,175,106,0.6)' }} />
      </AbsoluteFill>
    );
  }
  if (v.type === 'video') {
    const grade = v.grade ?? 'nightGold';
    const fit = v.fit ?? 'cover';
    const f = v.focus ?? [0.5, 0.5];
    const cam = cameraFor(v.move ?? 'static', p, f);
    const clip = (style: React.CSSProperties) => (
      <OffthreadVideo
        src={asset(v.src)}
        muted={v.muted ?? true}
        playbackRate={v.rate ?? 1}
        trimBefore={Math.round((v.startFrom ?? 0) * FPS)}
        style={style}
      />
    );
    const zoom = v.zoom ?? 1;
    return (
      <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
        {/* the clip's clock starts with the scene, not with the composition */}
        <Sequence from={Math.round(scene.t0 * FPS)} layout="none">
          {fit === 'contain' && (
            <AbsoluteFill style={{ transform: 'scale(1.25)' }}>
              {clip({ width: '100%', height: '100%', objectFit: 'cover', filter: `${FILTER[grade]} blur(36px) brightness(0.42)` })}
            </AbsoluteFill>
          )}
          <AbsoluteFill
            style={{
              transform: `translate(${cam.x}%, ${cam.y}%) scale(${cam.s * (fit === 'contain' ? zoom : 1)})`,
              transformOrigin: `${cam.ox * 100}% ${cam.oy * 100}%`,
            }}
          >
            {clip({ width: '100%', height: '100%', objectFit: fit, objectPosition: `${f[0] * 100}% ${f[1] * 100}%`, filter: FILTER[grade] })}
          </AbsoluteFill>
        </Sequence>
        <GradeOverlay grade={grade} />
        {fit === 'contain' && (
          // soft top/bottom edges where the frame meets its own blurred fill
          <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,5,5,0.55) 0%, transparent 22%, transparent 78%, rgba(5,5,5,0.6) 100%)' }} />
        )}
      </AbsoluteFill>
    );
  }
  if (v.type === 'compare') {
    const grade = v.grade ?? 'natural';
    const f = v.focus ?? [0.5, 0.5];
    const cam = cameraFor('pushIn', p, f);
    const start = wordTime(scene, v.word, v.at ?? 0.5);
    const hold = v.hold ?? 1.2;
    // seam x (fraction of width from the left): 1 -> 0.5 (enter), hold, 0.5 -> 0 (complete)
    const enter = ease.outExpo(clamp((t - start) / 0.9));
    const exit = ease.inOutQuart(clamp((t - start - 0.9 - hold) / 0.9));
    const x = 1 - 0.5 * enter - 0.5 * exit;
    const seamOn = clamp((t - start) / 0.15) * (1 - clamp((t - start - 1.8 - hold) / 0.25));
    const [lb, la] = v.labels ?? ['BEFORE', 'AFTER'];
    const labelOp = (Math.min(enter, 1) * (1 - exit)) ** 1.5;
    const img = (src: string) => (
      <AbsoluteFill style={{ transform: `scale(${cam.s})`, transformOrigin: `${f[0] * 100}% ${f[1] * 100}%` }}>
        <Img src={asset(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${f[0] * 100}% ${f[1] * 100}%`, filter: FILTER[grade] }} />
      </AbsoluteFill>
    );
    const tag = (txt: string, cx: number, color: string): React.ReactNode => (
      <div
        style={{
          position: 'absolute',
          top: FH * 0.61,
          left: `${cx * 100}%`,
          transform: 'translateX(-50%)',
          fontFamily: FONT.sans,
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: '0.3em',
          color,
          opacity: labelOp,
          textShadow: '0 2px 18px rgba(0,0,0,0.9)',
          whiteSpace: 'nowrap',
        }}
      >
        {txt}
      </div>
    );
    return (
      <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
        {img(v.before)}
        <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${x * 100}%)` }}>{img(v.after)}</AbsoluteFill>
        <GradeOverlay grade={grade} />
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${x * 100}%`,
            width: 3,
            marginLeft: -1.5,
            opacity: seamOn,
            background: `linear-gradient(180deg, transparent 0%, ${C.goldWarm} 18%, ${C.logoGold} 45%, ${C.logoSilver} 75%, transparent 100%)`,
            boxShadow: '0 0 22px rgba(212,175,106,0.75), 0 0 60px rgba(212,175,106,0.35)',
          }}
        />
        {tag(lb, 0.25, C.logoSilver)}
        {tag(la, 0.75, C.goldWarm)}
      </AbsoluteFill>
    );
  }
  if (v.type === 'document') {
    const e = ease.inOutSine(clamp(p));
    const f0 = v.focus ?? [0.5, 0.5];
    const f1 = v.focusTo ?? f0;
    const fx = lerp(f0[0], f1[0], e);
    const fy = lerp(f0[1], f1[1], e);
    const z0 = v.zoom ?? 1;
    const zoom = lerp(z0, v.zoomTo ?? z0 * 1.07, e);
    const s = 1;
    const cy = FH * (FH > FW ? 0.4375 : 0.45); // centre of interest: above the captions
    const paper = (v.tone ?? 'paper') === 'paper';
    return (
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 55% at 50% 44%, ${A.bg0} 0%, ${A.bg1} 75%)`, overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            left: FW / 2,
            top: cy,
            width: FW * zoom,
            transform: `translate(${-fx * 100}%, ${-fy * 100}%) scale(${s})`,
            transformOrigin: `${fx * 100}% ${fy * 100}%`,
            boxShadow: '0 40px 90px rgba(0,0,0,0.75)',
          }}
        >
          <Img src={asset(v.src)} style={{ display: 'block', width: '100%', height: 'auto', filter: paper ? A.paper : 'contrast(1.04) brightness(0.95)' }} />
          {(v.marks ?? []).map((m, i) => {
            const cue = m.at !== undefined && m.at < 0 ? -1e9 : wordTime(scene, m.word, m.at ?? 0.6);
            return m.boxes.map(([x0, y0, x1, y1], j) => {
              const e = ease.outQuint(clamp((t - cue - j * 0.32) / 0.42));
              return (
                <div
                  key={`${i}-${j}`}
                  style={{
                    position: 'absolute',
                    left: `${x0 * 100}%`,
                    top: `${y0 * 100}%`,
                    width: `${(x1 - x0) * 100 * e}%`,
                    height: `${(y1 - y0) * 100}%`,
                    background: A.marker,
                    mixBlendMode: 'multiply',
                    borderRadius: 3,
                  }}
                />
              );
            });
          })}
        </div>
        <Spotlight focus={[0.5, cy / FH]} />
      </AbsoluteFill>
    );
  }
  // 'type' and 'logo': the dark plate with a faint warm pool of light (+ optional darkened image)
  const bg = v.type === 'type' ? v.bg : undefined;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 55% at 50% 42%, ${A.bg0} 0%, ${A.bg1} 70%)` }}>
      {bg && (
        <AbsoluteFill style={{ transform: `scale(${lerp(1.04, 1.1, ease.inOutSine(clamp(p)))})`, opacity: A.typeBgOpacity }}>
          <Img src={staticFile(`project/assets/${bg}`)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: A.typeBg }} />
        </AbsoluteFill>
      )}
      {bg && <Spotlight focus={[0.5, 0.45]} />}
    </AbsoluteFill>
  );
};
