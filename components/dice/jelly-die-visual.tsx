import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import {
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
  type Group,
} from 'three';

import { getDiceStyle, type DiceStyleId } from './dice-styles';
import { textureShader } from './material-texture';

const pipGeometry = new SphereGeometry(0.105, 16, 10);
const bubbleGeometry = new SphereGeometry(1, 12, 8);

type Pip = [number, number];

const PIP_LAYOUTS: Record<number, Pip[]> = {
  1: [[0, 0]],
  2: [
    [-0.32, 0.32],
    [0.32, -0.32],
  ],
  3: [
    [-0.34, 0.34],
    [0, 0],
    [0.34, -0.34],
  ],
  4: [
    [-0.32, 0.32],
    [0.32, 0.32],
    [-0.32, -0.32],
    [0.32, -0.32],
  ],
  5: [
    [-0.36, 0.36],
    [0.36, 0.36],
    [0, 0],
    [-0.36, -0.36],
    [0.36, -0.36],
  ],
  6: [
    [-0.34, 0.4],
    [0.34, 0.4],
    [-0.34, 0],
    [0.34, 0],
    [-0.34, -0.4],
    [0.34, -0.4],
  ],
};

type FaceProps = {
  value: number;
  material: MeshStandardMaterial;
  depth: number;
  position: [number, number, number];
  rotation: [number, number, number];
};

function FacePips({ value, material, depth, position, rotation }: FaceProps) {
  return (
    <group position={position} rotation={rotation}>
      {PIP_LAYOUTS[value].map(([x, y], index) => (
        <mesh
          key={index}
          position={[x, y, 0]}
          scale={[1, 1, depth]}
          geometry={pipGeometry}
          material={material}
          dispose={null}
        />
      ))}
    </group>
  );
}

const BUBBLES = [
  { position: [-0.42, 0.38, 0.22], scale: 0.2 },
  { position: [0.3, 0.48, -0.38], scale: 0.13 },
  { position: [0.46, 0.05, 0.34], scale: 0.18 },
  { position: [-0.34, -0.18, -0.42], scale: 0.15 },
  { position: [0.08, -0.42, 0.25], scale: 0.22 },
  { position: [-0.5, -0.48, 0.08], scale: 0.12 },
  { position: [0.1, 0.08, -0.5], scale: 0.1 },
  { position: [0.48, -0.42, -0.08], scale: 0.12 },
] as const;

export type JellyDieVisualHandle = {
  impact: (direction?: [number, number, number], strength?: number) => void;
};

type JellyDieVisualProps = Omit<ThreeElements['group'], 'ref'> & {
  jellyStyle: DiceStyleId;
  reducedMotion: boolean;
};

export const JellyDieVisual = forwardRef<
  JellyDieVisualHandle,
  JellyDieVisualProps
>(function JellyDieVisual({ jellyStyle, reducedMotion, ...props }, ref) {
  const group = useRef<Group>(null);
  const shell = useRef<Group>(null);
  const wobbleStrength = useRef(0);
  const wobblePhase = useRef(0);
  const impactDirection = useRef(new Vector3(0, 1, 0));
  const targetScale = useRef(new Vector3(1, 1, 1));
  const preset = getDiceStyle(jellyStyle);
  const palette = preset.visualConfig;
  const pipMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        color: palette.pip,
        roughness: preset.pipStyle === 'frosted' ? 0.75 : 0.24,
      }),
    [palette.pip, preset.pipStyle],
  );
  useEffect(() => () => pipMaterial.dispose(), [pipMaterial]);
  const surfaceShader = useMemo(
    () => textureShader(palette.texture),
    [palette.texture],
  );
  const pipDepth = preset.pipStyle === 'embedded' ? 0.24 : 0.09;

  useImperativeHandle(ref, () => ({
    impact(direction = [0, 1, 0], strength = 0.28) {
      wobbleStrength.current = Math.min(
        0.78,
        wobbleStrength.current + strength,
      );
      impactDirection.current.set(...direction).normalize();
      wobblePhase.current = Math.PI / 2;
    },
  }));

  useFrame((state, delta) => {
    if (!group.current) return;
    delta = Math.min(delta, 0.05);

    wobblePhase.current += delta * palette.wobbleFrequency;
    wobbleStrength.current *= Math.exp(-delta * palette.wobbleDecay);

    const impactWobble =
      Math.sin(wobblePhase.current) *
      wobbleStrength.current *
      palette.deformation *
      (reducedMotion ? 0.15 : 1);
    const breathing =
      Math.sin(state.clock.elapsedTime * 1.55) *
      0.012 *
      palette.breathing *
      (reducedMotion ? 0 : 1);
    const impactAxis = impactDirection.current;

    const x = 1 + impactWobble * (0.28 - impactAxis.x ** 2 * 0.84) + breathing;
    const y =
      1 + impactWobble * (0.28 - impactAxis.y ** 2 * 0.84) - breathing * 2;
    const z = 1 + impactWobble * (0.28 - impactAxis.z ** 2 * 0.84) + breathing;

    // Preserve the apparent volume while stretching or compressing the jelly.
    const volumeCorrection = Math.cbrt(1 / Math.max(0.42, x * y * z));
    targetScale.current.set(
      x * volumeCorrection,
      y * volumeCorrection,
      z * volumeCorrection,
    );
    group.current.scale.lerp(targetScale.current, 1 - Math.exp(-delta * 15));

    if (shell.current) {
      const residual =
        wobbleStrength.current *
        0.06 *
        palette.deformation *
        (reducedMotion ? 0.15 : 1);
      shell.current.rotation.set(
        Math.sin(wobblePhase.current * 0.82) * residual * impactAxis.z,
        Math.sin(wobblePhase.current * 0.68) * residual * impactAxis.y,
        -Math.sin(wobblePhase.current * 0.82) * residual * impactAxis.x,
      );
    }
  });

  return (
    <group ref={group} {...props}>
      <group ref={shell}>
        <RoundedBox
          args={[1.8, 1.8, 1.8]}
          radius={palette.radius}
          smoothness={5}
          castShadow
        >
          <meshPhysicalMaterial
            key={jellyStyle}
            onBeforeCompile={surfaceShader}
            customProgramCacheKey={() => palette.texture}
            color={palette.shell}
            transmission={palette.transmission}
            thickness={palette.thickness}
            attenuationColor={palette.shell}
            attenuationDistance={jellyStyle === 'jelly' ? 1.2 : 4}
            roughness={palette.roughness}
            metalness={palette.metalness}
            ior={palette.ior}
            clearcoat={palette.clearcoat}
            clearcoatRoughness={palette.clearcoatRoughness}
            envMapIntensity={1.25}
          />
        </RoundedBox>

        {palette.bubbleOpacity > 0
          ? BUBBLES.map((bubble, index) => (
              <mesh
                key={index}
                position={bubble.position}
                scale={bubble.scale}
                geometry={bubbleGeometry}
              >
                <meshStandardMaterial
                  color={palette.bubble}
                  roughness={0.28}
                  transparent
                  opacity={palette.bubbleOpacity}
                />
              </mesh>
            ))
          : null}

        <FacePips
          value={1}
          material={pipMaterial}
          depth={pipDepth}
          position={[0, 0.906, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
        <FacePips
          value={6}
          material={pipMaterial}
          depth={pipDepth}
          position={[0, -0.906, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <FacePips
          value={2}
          material={pipMaterial}
          depth={pipDepth}
          position={[0, 0, 0.906]}
          rotation={[0, 0, 0]}
        />
        <FacePips
          value={5}
          material={pipMaterial}
          depth={pipDepth}
          position={[0, 0, -0.906]}
          rotation={[0, Math.PI, 0]}
        />
        <FacePips
          value={3}
          material={pipMaterial}
          depth={pipDepth}
          position={[0.906, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <FacePips
          value={4}
          material={pipMaterial}
          depth={pipDepth}
          position={[-0.906, 0, 0]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </group>
    </group>
  );
});
