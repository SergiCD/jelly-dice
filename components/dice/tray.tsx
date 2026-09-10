import {
  CuboidCollider,
  CylinderCollider,
  RigidBody,
} from '@react-three/rapier';
import { CoefficientCombineRule } from '@dimforge/rapier3d-compat';

import {
  TRAY_CENTER_X,
  TRAY_RADIUS,
  WALL_SEGMENTS,
  WALL_RADIUS,
  WALL_HALF_LENGTH,
} from './scene-config';

export function Tray() {
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      friction={1}
      restitution={0}
      frictionCombineRule={CoefficientCombineRule.Min}
      restitutionCombineRule={CoefficientCombineRule.Max}
      position={[TRAY_CENTER_X, 0, 0]}
    >
      <CylinderCollider args={[0.14, TRAY_RADIUS]} position={[0, -0.14, 0]} />
      {Array.from({ length: WALL_SEGMENTS }, (_, index) => {
        const angle = (index / WALL_SEGMENTS) * Math.PI * 2;
        return (
          <CuboidCollider
            key={index}
            args={[WALL_HALF_LENGTH, 0.24, 0.12]}
            position={[
              Math.cos(angle) * WALL_RADIUS,
              0.12,
              Math.sin(angle) * WALL_RADIUS,
            ]}
            rotation={[0, Math.PI / 2 - angle, 0]}
          />
        );
      })}

      <mesh position={[0, -0.16, 0]} receiveShadow>
        <cylinderGeometry args={[TRAY_RADIUS, TRAY_RADIUS, 0.3, 128]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} metalness={0} />
      </mesh>
      <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[TRAY_RADIUS - 0.03, 0.16, 12, 128]} />
        <meshStandardMaterial color="#dedee3" roughness={0.72} />
      </mesh>
      <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[TRAY_RADIUS + 0.12, 0.07, 14, 160]} />
        <meshStandardMaterial
          color="#ececf0"
          roughness={0.7}
          transparent
          opacity={0.75}
        />
      </mesh>
    </RigidBody>
  );
}
