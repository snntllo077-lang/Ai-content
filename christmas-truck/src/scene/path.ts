// Everything that moves is a pure function of time (seconds), so every
// frame is reproducible and parallel rendering stays consistent.

export const FPS = 30;
export const DURATION_S = 15;

/** 27 m/s = ~60 mph: steady highway speed. Motion blur sells the rest. */
export const TRUCK_SPEED = 27;
/** Right lane of a 2-lane carriageway (truck drives toward -Z, right = +X). */
export const TRUCK_X = 1.85;
/** Fraction of a frame the virtual shutter is open (180 degree shutter). */
export const SHUTTER = 0.5;

export const truckZ = (t: number) => -TRUCK_SPEED * t;

/** Distance travelled, used for wheel rotation. */
export const truckDistance = (t: number) => TRUCK_SPEED * t;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Smootherstep: zero velocity and acceleration at both ends. */
export const S = (x: number) => {
  const u = clamp01(x);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const easeOutQuad = (x: number) => {
  const u = clamp01(x);
  return 1 - (1 - u) * (1 - u);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export type Vec3 = [number, number, number];

/** Following cars: [lane x, base gap behind trailer end, colour]. */
export const CARS: {x: number; gap: number; color: string; phase: number}[] = [
  {x: TRUCK_X, gap: 30, color: '#7a1420', phase: 0.0},
  {x: -TRUCK_X, gap: 44, color: '#2b2f36', phase: 1.7},
  {x: TRUCK_X, gap: 68, color: '#1d3557', phase: 3.1},
];
const TRAILER_END = 18.9;
export const carZ = (i: number, t: number) => {
  const c = CARS[i];
  return truckZ(t) + TRAILER_END + c.gap + 2.2 * Math.sin(t * 0.35 + c.phase);
};

/**
 * Camera rig. Shot 1: low front-side tracking shot, the rig charging at the
 * lens. 5.5 s - 10.5 s: smooth arc around the cab to a side-following shot.
 * 10.5 s - end: stable side hero frame with a gentle drift.
 */
export const cameraAt = (t: number) => {
  const orbit = S((t - 5.5) / 5);

  const thetaDeg = 24 + 1.2 * t + 54 * orbit;
  const theta = (thetaDeg * Math.PI) / 180;
  const dist = 13.5 - 3.6 * easeOutQuad(t / 6.5) + 9.1 * orbit - 0.22 * Math.max(0, t - 10.5);
  const height = 0.85 + 0.65 * orbit;

  // Anchor near the front of the cab; truck local space has the nose toward -Z.
  const ax = TRUCK_X;
  const az = truckZ(t) - 2;

  // Camera car vibration: small, deterministic.
  const vib: Vec3 = [
    0.012 * Math.sin(t * 7.3) + 0.006 * Math.sin(t * 17.9 + 0.4),
    0.01 * Math.sin(t * 11.1 + 1.0) + 0.004 * Math.sin(t * 23.3),
    0,
  ];

  const pos: Vec3 = [
    ax - Math.sin(theta) * dist + vib[0],
    height + vib[1],
    az - Math.cos(theta) * dist,
  ];

  const targetLocalZ = lerp(-2.4, 4.3, orbit) - 0.28 * Math.max(0, t - 10.5);
  const target: Vec3 = [TRUCK_X, lerp(1.95, 2.2, orbit), truckZ(t) + targetLocalZ];

  const fov = lerp(30, 33, orbit);
  return {pos, target, fov};
};
