// Sound cue sheet: every visible event, read from the same timing the picture uses.
// Output: src/generated/events.json  ->  scripts/make_score.py synthesises the stems.
// (Formulas mirror the scenes; keep them in sync when a scene's timing changes.)
import fs from 'node:fs';
import path from 'node:path';
import { FPS } from '../src/lib/brand';
import { finaleArrival, HUD, hud, LOG_DAYS, logFlipTime, mythStampTime, nileBoat, tagTime, twentyCycles, WALK_DUR, halfTime } from '../src/lib/hud';
import { beat, cue, hasBeat, META, NARRATION_END, TOTAL_SECONDS } from '../src/lib/timeline';
import { introTiming } from '../src/scenes/Intro';
import { villageCamX, VILLAGE_PROPS } from '../src/scenes/Village';
import { SEGMENTS } from '../src/scenes';
import { TEXT } from '../src/lib/brand';

const F = (n: number) => n / FPS;
type Ev = { t: number; k: string; v?: number; d?: number };
const ev: Ev[] = [];
const add = (t: number, k: string, v = 1, d?: number) => {
  if (Number.isFinite(t) && t >= 0 && t <= TOTAL_SECONDS) ev.push({ t: +t.toFixed(4), k, v: +v.toFixed(3), ...(d !== undefined ? { d: +d.toFixed(3) } : {}) });
};
const outQuint = (x: number) => 1 - Math.pow(1 - x, 5);
const inOutQuart = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2);

// ---- segment cuts (0.4 s transitions centred on the cut) ----
const segs = SEGMENTS.filter((s) => s.beats.some(hasBeat)).map((s) => ({ ...s, start: beat(s.beats.find(hasBeat)!).t0 }));
segs.forEach((s, i) => {
  const next = segs[i + 1];
  if (next && s.out) add(next.start - 0.2, `trans_${s.out}`, 1, 0.4);
});
const sections = segs.map((s, i) => ({ key: s.key, t0: s.start, t1: segs[i + 1]?.start ?? TOTAL_SECONDS }));

// ---- chapter cards ----
for (const it of HUD.filter((h) => h.kind === 'chapter')) add(it.tIn - 0.05, 'chapter');

// ---- counters: a tick whenever the shown value changes (max ~16 per second) ----
const counter = (id: string, max: number) => {
  const it = hud(id);
  let last = -1;
  let lastT = -9;
  for (let t = it.tickFrom!; t <= it.tickFrom! + it.tickDur! + 1e-6; t += 1 / FPS) {
    const p = inOutQuart(Math.min(1, (t - it.tickFrom!) / it.tickDur!));
    const val = Math.round(max * p);
    if (val !== last && t - lastT >= 1 / 16) {
      add(t, 'tick', 0.5);
      lastT = t;
    }
    last = val;
  }
  add(it.tickFrom! + it.tickDur!, 'tick_end');
};
counter('height', 146);
counter('blocks', 23);
counter('nile', 800);
counter('granite', 80);
counter('record', 3800);

// ---- intro ----
{
  const { b, diveStart, diveEnd } = introTiming();
  add(b.t0, 'fire_bed', 1, diveEnd - b.t0);
  add(diveStart, 'dive', 1, diveEnd - diveStart);
}
// ---- khufu ----
{
  const b = beat('khufu');
  add(b.t0, 'sun_swell');
  const tPoint = Math.max(b.t0 + 0.9, cue('khufu', 'задумал', 0.15) - 0.2);
  add(tPoint, 'swish', 0.5);
  const w0 = tPoint + 0.45;
  const waves = Math.max(1, Math.floor((b.t1 - 0.9 - w0) / 1.45) + 1);
  for (let w = 0; w < waves; w++) for (let i = 0; i < 9; i++) add(w0 + w * 1.45 + i * F(4) + F(36), 'knock', 0.35 + 0.05 * (i % 3));
}
// ---- height ----
{
  const it = hud('height');
  add(it.tickFrom!, 'ratchet', 1, it.tickDur!);
  const tTower = Math.max(it.tickFrom! + it.tickDur! + 0.1, cue('height', 'пятидесят', 0.6) - 0.15);
  add(tTower - 0.1, 'whoosh', 0.8, 0.4);
  add(tTower + 0.22, 'thud', 0.7);
}
// ---- blocks ----
{
  const b = beat('blocks');
  const it = hud('blocks');
  const rowGap = Math.min(0.42, (it.tickDur! * 0.8) / 5);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c += 2) add(b.t0 + 0.35 + r * rowGap + c * F(2) + F(16), 'knock', 0.45);
  add(b.t0 + 0.35 + 5 * rowGap + 0.2, 'riser', 0.6, 1.1);
  const panT0 = it.tOut - 0.15;
  add(panT0, 'whoosh', 0.7, 0.9);
  const tBlock = panT0 + 0.75;
  const tCar1 = Math.max(tBlock + 0.6, cue('blocks', ['две', 'легков'], 0.72) - 0.1);
  const tCar2 = Math.max(tCar1 + 0.35, cue('blocks', ['машин'], 0.85) - 0.1);
  add(tBlock, 'thud', 0.8);
  add(tBlock + 0.05, 'creak', 0.6);
  add(tCar1, 'clunk', 0.7);
  add(tCar2, 'clunk', 0.7);
  add(tCar2 + 0.1, 'creak', 0.5);
}
// ---- twenty ----
{
  const c = twentyCycles();
  for (let k = 0; k <= c.n; k++) add(c.start + k * c.period, 'cycle', 0.35 + 0.65 * (k / c.n));
  add(c.end, 'tick_end');
}
// ---- myth ----
{
  const b = beat('myth');
  add(b.t0, 'projector', 1, b.t1 - b.t0);
  add(mythStampTime() - F(6), 'swish', 0.6);
  add(mythStampTime(), 'stamp');
}
// ---- village / tombs / crews ----
{
  const bv = beat('village');
  const bc = beat('crews');
  for (const fx of VILLAGE_PROPS) {
    for (let t = bv.t0; t < bc.t1; t += 1 / FPS) {
      if (fx - villageCamX(t) >= 170) {
        if (t > bv.t0 + 0.05) add(t - 0.05, 'pop', 0.5);
        break;
      }
    }
  }
  const tOffer = cue('tombs', ['хлеб'], 0.72);
  for (let i = 0; i < 4; i++) add(tOffer + i * F(5), 'pop', 0.6);
  for (let w = 0; w < 3; w++) add(bc.t0 + 0.25 + w * 0.55, 'crowd_wave', 0.6 + 0.2 * w);
  add(cue('crews', ['друзья'], 0.82), 'cheer');
}
// ---- papyrus / log ----
{
  const bp = beat('papyrus');
  const bl = beat('log');
  add(bp.t0 + 0.35, 'unroll', 1, 1.15);
  add(bp.t0 + 1.6, 'quill', 1, bp.t1 - 0.3 - (bp.t0 + 1.6));
  LOG_DAYS.forEach((_, i) => add(logFlipTime(i), 'flip', 0.6));
  const rowCues = [cue('log', 'тянули', 0.4), cue('log', 'отчалили', 0.55), cue('log', 'ночевк', 0.68), cue('log', 'разгрузил', 0.8), cue('log', 'обратно', 0.92)];
  rowCues.forEach((t) => add(t, 'mark', 0.5));
  void bl;
}
// ---- nile / granite ----
{
  const b = beat('nile');
  add(b.t0 + 0.3, 'draw', 0.8, 2.3);
  add(b.t0, 'water_bed', 0.6, b.t1 - b.t0);
  add(cue('nile', 'канал', 0.45) - 0.55, 'whoosh', 0.4, 0.75);
  const nb = nileBoat();
  add(nb.from, 'boat', 0.8, nb.to - nb.from);
  const g = beat('granite');
  const land = hud('granite').tickFrom!;
  add(g.t0, 'water_bed', 0.8, g.t1 - g.t0);
  add(land - 0.75, 'grind', 0.9, 0.75);
  add(land, 'thud', 1);
  add(land + 0.02, 'splash', 0.8);
  add(land + 0.1, 'creak', 0.6);
}
// ---- mural / water / physics ----
{
  const bm = beat('mural');
  const bw = beat('water');
  const bp = beat('physics');
  add(bm.t0 + 1.1, 'shimmer', 0.7);
  const tHalf = halfTime();
  // hauling pulse: one pull per pose cycle (2π / 3.2 rad·s⁻¹), lighter after the water
  for (let t = bm.t0 + 1.1; t < bp.t1 - 0.3; ) {
    add(t, 'haul', t > tHalf ? 0.45 : 0.7);
    t += t > tHalf ? (2 * Math.PI) / (3.2 * 1.8) : (2 * Math.PI) / 3.2;
  }
  add(bw.t0 - 0.1, 'whoosh', 0.5, 0.9);
  add(bw.t0 + 0.6, 'pour', 0.8, bp.t1 - 0.6 - (bw.t0 + 0.6));
  add(bp.t0 + 0.1, 'swish', 0.5);
  add(tHalf, 'needle');
  const tFewer = cue('physics', ['меньше', 'людей'], 0.6);
  for (let i = 0; i < 4; i++) add(tFewer + i * F(6), 'swish', 0.25);
}
// ---- ramp / debate ----
{
  const br = beat('ramp');
  const bd = beat('debate');
  const tRamp = cue('ramp', 'рамп', 0.35) - 0.1;
  const tStairs = cue('ramp', 'лестниц', 0.45) - 0.15;
  const tPosts = Math.max(tStairs + 0.6, cue('ramp', 'столб', 0.56) - 0.1);
  const tRopes = Math.max(tPosts + 0.5, cue('ramp', 'канат', 0.62) - 0.2);
  const arrowsOn = cue('ramp', 'помогали', 0.8);
  add(br.t0, 'wind_bed', 0.6, tRamp - br.t0 + 1);
  add(tRamp, 'rumble', 1, 0.6);
  for (let k = 0; k < 20; k += 2) add(tStairs + k * F(1.2) + F(10), 'click', 0.4);
  add(tPosts, 'knock', 0.7);
  add(tPosts + F(3), 'knock', 0.6);
  add(tRopes, 'rope', 0.8, 1.0);
  for (let t = tRopes + 0.9; t < bd.t0 - 0.2; t += (2 * Math.PI) / 3) add(t, 'haul', 0.5);
  for (let t = arrowsOn; t < bd.t0 - 0.2; t += 0.5) add(t, 'pulse', 0.35);
  add(bd.t0 - 0.1, 'whoosh', 0.7, 1.0);
  for (const [stem, f] of [['прямо', 0.35], ['спирал', 0.5], ['внутри', 0.65]] as [string, number][]) add(cue('debate', stem, f) - 0.1, 'draw', 0.6, 0.8);
}
// ---- white ----
{
  const b = beat('white');
  const tWave = Math.max(b.t0 + 1.0, cue('white', 'облицевал', 0.45) - 0.2);
  add(tWave, 'cascade', 1, 2.2 + F(12));
  const tSweep = Math.max(tWave + 2.4, cue('white', 'сияла', 0.85) - 0.1);
  add(tSweep, 'sweep', 1, 1.5);
}
// ---- record ----
{
  const it = hud('record');
  for (let c = 1; c <= 39; c++) {
    // when century c passes the left end of the track (scroll follows inOutQuart)
    const target = c / 39;
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 30; k++) {
      const m = (lo + hi) / 2;
      if (inOutQuart(m) < target) lo = m;
      else hi = m;
    }
    add(it.tickFrom! + lo * it.tickDur!, 'tick', c % 10 === 0 ? 0.8 : 0.35);
  }
  add(it.tickFrom! + it.tickDur! - 0.2, 'riser', 0.7, 0.6);
}
// ---- finale ----
{
  const b = beat('finale');
  for (let i = 0; i < 5; i++) {
    const t0 = b.t0 + 0.2 + i * 0.12;
    let lastStep = 0;
    for (let t = t0; t < t0 + WALK_DUR; t += 1 / FPS) {
      const dist = 1500 * outQuint((t - t0) / WALK_DUR);
      const step = Math.floor(dist / 92);
      if (step > lastStep) {
        add(t, 'step', 0.25 + 0.05 * (i % 2));
        lastStep = step;
      }
    }
    void finaleArrival;
    const tIn = tagTime(i) - 0.05;
    add(tIn, 'pop', 0.5);
    [...TEXT.nameTags[i]].forEach((ch, j) => {
      if (ch !== ' ') add(tIn + F(10) + j * F(2), 'type', 0.5);
    });
  }
}
// ---- outro / end screen ----
{
  const b = beat('outro');
  const tEnd = Math.max(b.t0 + 2, NARRATION_END - 0.6);
  add(b.t0, 'night_bed', 1, TOTAL_SECONDS - b.t0);
  for (let i = 0; i < 3; i++) add(tEnd + 0.2 + i * F(6), 'swish', 0.4);
}

ev.sort((a, b) => a.t - b.t);
const out = {
  fps: FPS,
  total: TOTAL_SECONDS,
  narrationEnd: NARRATION_END,
  hasNarration: META.hasAudio,
  sections,
  // narration word windows (for ducking the stems around the voice)
  events: ev,
};
fs.writeFileSync(path.join(__dirname, '..', 'src/generated/events.json'), JSON.stringify(out));
console.log(`events: ${ev.length} cues over ${TOTAL_SECONDS.toFixed(2)} s · ${sections.length} sections`);
