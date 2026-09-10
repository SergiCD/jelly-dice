export const TRAY_CENTER_X = 0;
export const TRAY_RADIUS = 5.15;
export const WALL_SEGMENTS = 48;
export const WALL_RADIUS = TRAY_RADIUS - 0.06;
export const WALL_HALF_LENGTH = (Math.PI * WALL_RADIUS) / WALL_SEGMENTS + 0.015;
export const DIE_HALF_EXTENT = 0.9;
export const COLLIDER_RADIUS = 0.12;
export const GRAVITY = -12.5;
export const TIME_STEP = 1 / 60;
export type DiceCommand = { id: number; kind: 'roll' | 'reset' };

// Deterministic, separated resting layouts also work during server rendering.
export function dieRestPosition(
  index: number,
  count: number,
): [number, number, number] {
  if (count === 1) return [0, 0.91, 0];
  const angle = (index / count) * Math.PI * 2 + 0.26;
  const radius = count === 2 ? 1.65 : count === 3 ? 2.15 : 2.85;
  return [Math.cos(angle) * radius, 0.91, Math.sin(angle) * radius];
}
export function dieRestRotation(index: number) {
  const angle = (index % 2 ? -1 : 1) * (0.13 + index * 0.018);
  return { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) };
}

// Impulses are bounded and genuinely random. Mass is deliberately not cancelled:
// the heavier materials respond less to the same throw.
export function createLaunch(
  index: number,
  count: number,
  random = Math.random,
) {
  const [x, , z] = dieRestPosition(index, count);
  const u = random(),
    v = random(),
    w = random();
  const signed = (min: number, max: number) =>
    (min + random() * (max - min)) * (random() < 0.5 ? -1 : 1);
  return {
    position: { x, y: 2.7 + index * 0.17, z },
    rotation: {
      x: Math.sqrt(1 - u) * Math.sin(2 * Math.PI * v),
      y: Math.sqrt(1 - u) * Math.cos(2 * Math.PI * v),
      z: Math.sqrt(u) * Math.sin(2 * Math.PI * w),
      w: Math.sqrt(u) * Math.cos(2 * Math.PI * w),
    },
    impulse: {
      x: -x * 0.18 + signed(0.2, 0.65),
      y: 1.3 + random() * 0.8,
      z: -z * 0.18 + signed(0.2, 0.65),
    },
    torque: { x: signed(1.1, 2.2), y: signed(0.7, 1.8), z: signed(1.1, 2.2) },
  };
}
