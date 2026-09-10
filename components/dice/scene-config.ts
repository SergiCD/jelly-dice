export const TRAY_CENTER_X = 0;
export const TRAY_RADIUS = 5.15;

const DICE_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[0, 0]],
  2: [
    [-1.2, 0],
    [1.2, 0],
  ],
  3: [
    [-1.5, -0.85],
    [1.5, -0.85],
    [0, 1.35],
  ],
  4: [
    [-1.35, -1.15],
    [1.35, -1.15],
    [-1.35, 1.15],
    [1.35, 1.15],
  ],
  5: [
    [-1.5, -1.3],
    [1.5, -1.3],
    [0, 0],
    [-1.5, 1.3],
    [1.5, 1.3],
  ],
};

export function dieRestPosition(index: number, count: number): [number, number, number] {
  const [x, z] = DICE_LAYOUTS[count]?.[index] ?? [0, 0];
  return [TRAY_CENTER_X + x, 0.88, z];
}
