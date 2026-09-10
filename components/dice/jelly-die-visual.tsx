import { RoundedBox } from '@react-three/drei';
import type { ThreeElements } from '@react-three/fiber';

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
  position: [number, number, number];
  rotation: [number, number, number];
};

function FacePips({ value, position, rotation }: FaceProps) {
  return (
    <group position={position} rotation={rotation}>
      {PIP_LAYOUTS[value].map(([x, y], index) => (
        <mesh key={index} position={[x, y, 0]} scale={[1, 1, 0.42]}>
          <sphereGeometry args={[0.105, 24, 16]} />
          <meshStandardMaterial
            color="#242443"
            roughness={0.3}
            metalness={0.05}
          />
        </mesh>
      ))}
    </group>
  );
}

export function JellyDieVisual(props: ThreeElements['group']) {
  return (
    <group {...props}>
      <RoundedBox args={[1.8, 1.8, 1.8]} radius={0.3} smoothness={7} castShadow>
        <meshPhysicalMaterial
          color="#ba78ff"
          transmission={0.48}
          thickness={1.35}
          roughness={0.17}
          metalness={0.02}
          ior={1.34}
          clearcoat={1}
          clearcoatRoughness={0.18}
          transparent
          opacity={0.92}
        />
      </RoundedBox>

      <FacePips value={1} position={[0, 0.906, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <FacePips value={6} position={[0, -0.906, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <FacePips value={2} position={[0, 0, 0.906]} rotation={[0, 0, 0]} />
      <FacePips value={5} position={[0, 0, -0.906]} rotation={[0, Math.PI, 0]} />
      <FacePips value={3} position={[0.906, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
      <FacePips value={4} position={[-0.906, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />
    </group>
  );
}
