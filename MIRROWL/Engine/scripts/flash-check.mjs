// Flash check on the rendered MP4 (WCAG 2.3.1-style general flash test).
// Each frame is reduced to a 4x4 grid of mean luminance. A transition is a change in
// relative luminance of >= 10% (darker state < 0.8) between successive extremes; two
// opposing transitions = one flash. Fails if any region has > 3 flashes in any 1 s window.
//   node scripts/flash-check.mjs <file.mp4>   (copied from the NOX project; FPS read from the file)
import { spawnSync } from 'node:child_process';

const file = process.argv[2];
if (!file) throw new Error('usage: node scripts/flash-check.mjs <file.mp4>');
const G = 4;
const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', file], { encoding: 'utf8' });
const [n, d] = probe.stdout.trim().split('/').map(Number);
const fps = Math.round(n / (d || 1));
const ff = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${G}:${G}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
if (ff.status !== 0) {
  console.error(ff.stderr.toString());
  process.exit(2);
}
const buf = ff.stdout;
const frames = buf.length / (G * G);
const lin = (v) => Math.pow(v / 255, 2.2); // approx. relative luminance from luma
let worst = { flashes: 0, region: -1, t: 0 };
for (let r = 0; r < G * G; r++) {
  // successive extremes with hysteresis of 10%
  const trans = []; // frame index of each qualifying transition
  let dir = 0; // direction of the last transition
  let hi = lin(buf[r]);
  let lo = hi;
  for (let f = 1; f < frames; f++) {
    const L = lin(buf[f * G * G + r]);
    hi = Math.max(hi, L);
    lo = Math.min(lo, L);
    if (dir <= 0 && L - lo >= 0.1 && lo < 0.8) {
      trans.push(f);
      dir = 1;
      hi = L;
      lo = L;
    } else if (dir >= 0 && hi - L >= 0.1 && L < 0.8) {
      trans.push(f);
      dir = -1;
      hi = L;
      lo = L;
    }
  }
  // sliding 1 s window
  let j = 0;
  for (let i = 0; i < trans.length; i++) {
    while (trans[i] - trans[j] >= fps) j++;
    const flashes = Math.floor((i - j + 1) / 2);
    if (flashes > worst.flashes) worst = { flashes, region: r, t: trans[i] / fps };
  }
}
console.log(`frames ${frames} @ ${fps} fps · worst: ${worst.flashes} flashes/s${worst.region >= 0 ? ` (region ${worst.region}, at ${worst.t.toFixed(2)} s)` : ''}`);
if (worst.flashes > 3) {
  console.log('FAIL: more than 3 flashes in one second');
  process.exit(1);
}
console.log('PASS: no region flashes more than 3 times per second');
