import { Pose } from '../components/Person';
import { wobble } from '../lib/motion';

export const STAND: Pose = { armL: [-14, 8], armR: [14, -8], legL: [-4, 0], legR: [4, 0] };
export const walk = (t: number, speed = 1): Pose => {
  const p = Math.sin(t * 8.5 * speed);
  return { armL: [-10 - p * 22, 10], armR: [10 - p * 22, -10], legL: [-4 + p * 20, Math.max(0, -p) * -25], legR: [4 - p * 20, Math.max(0, p) * -25], headTilt: p * 2 };
};
export const flail = (t: number, k = 1): Pose => ({
  armL: [-130 + wobble(t, 4, 1) * 30 * k, -40 + wobble(t, 5, 2) * 30], armR: [135 + wobble(t, 4.4, 3) * 30 * k, 35 + wobble(t, 5, 4) * 30],
  legL: [-6, 0], legR: [38, -18], headTilt: -8 + wobble(t, 3, 5) * 5,
});
export const stepOff = (k: number): Pose => ({ armL: [-30, 10], armR: [30, -10], legL: [-6, 0], legR: [10 + 26 * k, -30 + 20 * k] });
export const tree = (t: number, sway = 0): Pose => ({
  armL: [10, 130], armR: [-10, -130], legL: [-2 + wobble(t, 2, 1) * 3 * sway, 0], legR: [72, -152], headTilt: wobble(t, 2, 2) * 4 * sway,
});
export const treeArmsOut = (t: number): Pose => ({ ...tree(t, 1), armL: [-95 + wobble(t, 5, 1) * 25, -10], armR: [95 + wobble(t, 5, 2) * 25, 10] });
