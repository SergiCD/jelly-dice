import { forwardRef, useImperativeHandle, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import { Vector3, type Group } from 'three';

import { getDiceStyle, type DiceStyleId } from './dice-styles';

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
  color: string;
  position: [number, number, number];
  rotation: [number, number, number];
};

function FacePips({ value, color, position, rotation }: FaceProps) {
  return (
    <group position={position} rotation={rotation}>
      {PIP_LAYOUTS[value].map(([x, y], index) => (
        <mesh key={index} position={[x, y, 0]} scale={[1, 1, 0.42]}>
          <sphereGeometry args={[0.105, 24, 16]} />
          <meshStandardMaterial color={color} roughness={0.4} />
        </mesh>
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
};

export const JellyDieVisual = forwardRef<
  JellyDieVisualHandle,
  JellyDieVisualProps
>(function JellyDieVisual({ jellyStyle, ...props }, ref) {
  const group = useRef<Group>(null);
  const shell = useRef<Group>(null);
  const wobbleStrength = useRef(0);
  const wobblePhase = useRef(0);
  const impactDirection = useRef(new Vector3(0, 1, 0));
  const targetScale = useRef(new Vector3(1, 1, 1));
  const palette = getDiceStyle(jellyStyle);

  useImperativeHandle(ref, () => ({
    impact(direction = [0, 1, 0], strength = 0.28) {
      wobbleStrength.current = Math.min(
        0.62,
        wobbleStrength.current + strength,
      );
      impactDirection.current.set(...direction).normalize();
      wobblePhase.current = Math.PI / 2;
    },
  }));

  useFrame((state, delta) => {
    if (!group.current) return;

    wobblePhase.current += delta * palette.wobbleFrequency;
    wobbleStrength.current *= Math.exp(-delta * palette.wobbleDecay);

    const impactWobble =
      Math.sin(wobblePhase.current) *
      wobbleStrength.current *
      palette.deformation;
    const breathing =
      Math.sin(state.clock.elapsedTime * 1.55) * 0.009 * palette.breathing;
    const impactAxis = impactDirection.current;

    const x =
      1 + impactWobble * (0.2 - Math.abs(impactAxis.x) * 0.52) + breathing;
    const y =
      1 +
      impactWobble * (0.2 - Math.abs(impactAxis.y) * 0.52) +
      breathing * 0.7;
    const z =
      1 + impactWobble * (0.2 - Math.abs(impactAxis.z) * 0.52) + breathing;

    // Preserve the apparent volume while stretching or compressing the jelly.
    const volumeCorrection = Math.cbrt(1 / Math.max(0.42, x * y * z));
    targetScale.current.set(
      x * volumeCorrection,
      y * volumeCorrection,
      z * volumeCorrection,
    );
    group.current.scale.lerp(targetScale.current, 1 - Math.exp(-delta * 15));

    if (shell.current) {
      const residual = wobbleStrength.current * 0.035 * palette.deformation;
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
          smoothness={12}
          castShadow
        >
          <meshPhysicalMaterial
            color={palette.shell}
            transmission={palette.transmission}
            thickness={palette.thickness}
            roughness={palette.roughness}
            metalness={palette.metalness}
            ior={palette.ior}
            clearcoat={palette.clearcoat}
            clearcoatRoughness={palette.clearcoatRoughness}
            transparent={palette.opacity < 1}
            opacity={palette.opacity}
          />
        </RoundedBox>

        {jellyStyle === 'water' ? (
          <RoundedBox args={[1.58, 1.58, 1.58]} radius={0.42} smoothness={10}>
            <meshPhysicalMaterial
              color="#54cfff"
              transmission={0.76}
              thickness={1.1}
              roughness={0.035}
              ior={1.333}
              clearcoat={0.8}
              transparent
              opacity={0.24}
            />
          </RoundedBox>
        ) : null}
      </group>

      <mesh position={[-0.31, 0.38, 0.73]} scale={[0.72, 0.2, 0.04]}>
        <sphereGeometry args={[0.44, 28, 18]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={palette.highlightOpacity}
        />
      </mesh>

      {palette.bubbleOpacity > 0
        ? BUBBLES.map((bubble, index) => (
            <mesh key={index} position={bubble.position} scale={bubble.scale}>
              <sphereGeometry args={[1, 20, 14]} />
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
        color={palette.pip}
        position={[0, 0.906, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />
      <FacePips
        value={6}
        color={palette.pip}
        position={[0, -0.906, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      <FacePips
        value={2}
        color={palette.pip}
        position={[0, 0, 0.906]}
        rotation={[0, 0, 0]}
      />
      <FacePips
        value={5}
        color={palette.pip}
        position={[0, 0, -0.906]}
        rotation={[0, Math.PI, 0]}
      />
      <FacePips
        value={3}
        color={palette.pip}
        position={[0.906, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <FacePips
        value={4}
        color={palette.pip}
        position={[-0.906, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
      />
    </group>
  );
});
