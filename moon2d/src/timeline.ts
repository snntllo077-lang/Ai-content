import lines from '../public/vo/lines.json';
const FPS = 30;
const text = (i: number) => (lines as { i: number; text: string; dur: number }[]).find((l) => l.i === i)!;
// voice clips: id, start (s), caption text (null = no caption), duration (s)
const L = (id: string, at: number, i: number) => ({ id, from: Math.round(at * FPS), text: text(i).text, dur: text(i).dur });
export const VO = [
  L('l0', 0.6, 0), L('l1', 5.4, 1), L('l2', 8.4, 2), L('l3', 12.9, 3),
  { id: 'c3', from: Math.round(16.4 * FPS), text: null, dur: 0.83 },
  { id: 'c2', from: Math.round(17.2 * FPS), text: null, dur: 0.75 },
  { id: 'c1', from: Math.round(18.0 * FPS), text: null, dur: 0.68 },
  L('l5', 19.2, 5), L('l6', 23.6, 6), L('l7', 29.6, 7), L('l8', 36.6, 8),
];
export const SCENES = { roof: 0, garage: 150, launch: 480, space: 690, landing: 870, earth: 1080, end: 1290 };
