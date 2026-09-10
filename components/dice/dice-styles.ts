export type DiceStyleId =
  | 'jelly'
  | 'glass'
  | 'chrome'
  | 'marble'
  | 'ice'
  | 'rubber'
  | 'porcelain';
export type PhysicsConfig = {
  mass: number;
  friction: number;
  restitution: number;
  linearDamping: number;
  angularDamping: number;
};
export type DiceStyle = {
  id: DiceStyleId;
  name: string;
  tagline: string;
  swatch: string;
  deformationMode: 'jelly' | 'rigid' | 'rubber';
  pipStyle: 'embedded' | 'frosted' | 'inset';
  physicsConfig: PhysicsConfig;
  visualConfig: {
    shell: string;
    pip: string;
    bubble: string;
    radius: number;
    transmission: number;
    thickness: number;
    roughness: number;
    metalness: number;
    ior: number;
    clearcoat: number;
    clearcoatRoughness: number;
    bubbleOpacity: number;
    deformation: number;
    breathing: number;
    wobbleFrequency: number;
    wobbleDecay: number;
    texture: 'none' | 'marble' | 'frost';
  };
};
const solid = {
  shell: '#ffffff',
  pip: '#28282b',
  bubble: '#ffffff',
  radius: 0.22,
  transmission: 0,
  thickness: 1.8,
  roughness: 0.24,
  metalness: 0,
  ior: 1.5,
  clearcoat: 0.8,
  clearcoatRoughness: 0.12,
  bubbleOpacity: 0,
  deformation: 0,
  breathing: 0,
  wobbleFrequency: 16,
  wobbleDecay: 7,
  texture: 'none' as const,
};
const standardPhysics: PhysicsConfig = {
  mass: 1.3,
  friction: 0.55,
  restitution: 0.18,
  linearDamping: 0.35,
  angularDamping: 0.45,
};
export const DICE_STYLES: readonly DiceStyle[] = [
  {
    id: 'jelly',
    name: 'Jelly',
    tagline: 'Soft, glossy, unpredictable.',
    swatch: 'radial-gradient(circle at 30% 25%, #ffcedb, #f76791 55%, #c93c6b)',
    deformationMode: 'jelly',
    pipStyle: 'embedded',
    physicsConfig: {
      ...standardPhysics,
      mass: 1,
      friction: 0.68,
      restitution: 0.32,
    },
    visualConfig: {
      ...solid,
      shell: '#ff719b',
      pip: '#fff9ec',
      bubble: '#ffe0eb',
      radius: 0.35,
      transmission: 0.62,
      thickness: 2,
      roughness: 0.12,
      ior: 1.3,
      clearcoat: 1,
      bubbleOpacity: 0.18,
      deformation: 1.4,
      breathing: 1,
      wobbleFrequency: 12,
      wobbleDecay: 3.5,
    },
  },
  {
    id: 'glass',
    name: 'Glass',
    tagline: "Crystal clear. The outcome isn't.",
    swatch:
      'linear-gradient(135deg, #fff 15%, #c8d2d8 40%, #fff 48%, #dfe6ea 72%, #aab8c1)',
    deformationMode: 'rigid',
    pipStyle: 'frosted',
    physicsConfig: { ...standardPhysics, mass: 1.45, friction: 0.34 },
    visualConfig: {
      ...solid,
      shell: '#f4fbff',
      pip: '#566b75',
      radius: 0.2,
      transmission: 0.97,
      roughness: 0.055,
      thickness: 2.4,
      clearcoat: 1,
    },
  },
  {
    id: 'chrome',
    name: 'Chrome',
    tagline: 'Heavy metal. Light decisions.',
    swatch:
      'linear-gradient(135deg, #fafafa, #9aa0a7 30%, #fff 48%, #606974 58%, #e4e7ec 85%)',
    deformationMode: 'rigid',
    pipStyle: 'inset',
    physicsConfig: {
      ...standardPhysics,
      mass: 2.8,
      restitution: 0.09,
      friction: 0.48,
    },
    visualConfig: {
      ...solid,
      shell: '#eef1f5',
      radius: 0.22,
      metalness: 0.7,
      roughness: 0.11,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    },
  },
  {
    id: 'marble',
    name: 'Marble',
    tagline: 'Classy. Still random.',
    swatch:
      'repeating-linear-gradient(125deg, #edece8 0 7px, #bab9b5 8px, #f7f6f2 10px 17px)',
    deformationMode: 'rigid',
    pipStyle: 'inset',
    physicsConfig: {
      ...standardPhysics,
      mass: 2.5,
      friction: 0.7,
      restitution: 0.07,
    },
    visualConfig: {
      ...solid,
      shell: '#faf9f6',
      radius: 0.18,
      roughness: 0.3,
      clearcoat: 0.45,
      texture: 'marble',
    },
  },
  {
    id: 'ice',
    name: 'Ice',
    tagline: 'Cold surface. Hot streak?',
    swatch:
      'radial-gradient(ellipse at 30% 25%, #fff, #bfdfed 45%, #84baca 95%)',
    deformationMode: 'rigid',
    pipStyle: 'frosted',
    physicsConfig: {
      ...standardPhysics,
      mass: 1.15,
      friction: 0.12,
      restitution: 0.16,
      linearDamping: 0.22,
    },
    visualConfig: {
      ...solid,
      shell: '#b6e0ed',
      pip: '#edfaff',
      bubble: '#eefcff',
      radius: 0.29,
      transmission: 0.68,
      roughness: 0.32,
      ior: 1.31,
      thickness: 2.7,
      clearcoat: 0.45,
      bubbleOpacity: 0.32,
      texture: 'frost',
    },
  },
  {
    id: 'rubber',
    name: 'Rubber',
    tagline: 'Built to bounce.',
    swatch: 'radial-gradient(circle at 30% 25%, #f14a42, #d52824 70%, #ac201e)',
    deformationMode: 'rubber',
    pipStyle: 'inset',
    physicsConfig: {
      ...standardPhysics,
      mass: 0.8,
      friction: 0.92,
      restitution: 0.58,
      angularDamping: 0.55,
    },
    visualConfig: {
      ...solid,
      shell: '#df302a',
      pip: '#f5eadc',
      radius: 0.26,
      roughness: 0.93,
      clearcoat: 0,
      deformation: 0.45,
      wobbleFrequency: 22,
      wobbleDecay: 9,
    },
  },
  {
    id: 'porcelain',
    name: 'Porcelain',
    tagline: 'Handle with luck.',
    swatch: 'radial-gradient(circle at 28% 24%, #fff, #eee5d4 65%, #d8cbb7)',
    deformationMode: 'rigid',
    pipStyle: 'inset',
    physicsConfig: { ...standardPhysics, mass: 1.8, restitution: 0.13 },
    visualConfig: {
      ...solid,
      shell: '#f6ead7',
      pip: '#171719',
      radius: 0.24,
      roughness: 0.17,
      clearcoat: 1,
      clearcoatRoughness: 0.07,
    },
  },
];
export function getDiceStyle(styleId: DiceStyleId): DiceStyle {
  return DICE_STYLES.find((style) => style.id === styleId) ?? DICE_STYLES[0];
}
