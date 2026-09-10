import { RoundedBox } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';

function TrayMaterial() {
  return <meshStandardMaterial color="#252a3e" roughness={0.5} metalness={0.08} />;
}

export function Tray() {
  return (
    <RigidBody type="fixed" colliders={false} friction={0.9} restitution={0.08}>
      <CuboidCollider args={[5, 0.18, 4]} position={[0, -0.18, 0]} />
      <CuboidCollider args={[0.2, 0.45, 4]} position={[-5, 0.25, 0]} />
      <CuboidCollider args={[0.2, 0.45, 4]} position={[5, 0.25, 0]} />
      <CuboidCollider args={[5, 0.45, 0.2]} position={[0, 0.25, -4]} />
      <CuboidCollider args={[5, 0.45, 0.2]} position={[0, 0.25, 4]} />

      <RoundedBox
        args={[10.5, 0.42, 8.5]}
        radius={0.34}
        smoothness={5}
        position={[0, -0.31, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#171a2b" roughness={0.7} metalness={0.04} />
      </RoundedBox>
      <mesh position={[0, -0.075, 0]} receiveShadow>
        <boxGeometry args={[9.95, 0.08, 7.95]} />
        <meshStandardMaterial color="#30364d" roughness={0.72} metalness={0.02} />
      </mesh>
      <RoundedBox
        args={[0.36, 0.78, 8.44]}
        radius={0.16}
        smoothness={4}
        position={[-5.08, 0.12, 0]}
      >
        <TrayMaterial />
      </RoundedBox>
      <RoundedBox
        args={[0.36, 0.78, 8.44]}
        radius={0.16}
        smoothness={4}
        position={[5.08, 0.12, 0]}
      >
        <TrayMaterial />
      </RoundedBox>
      <RoundedBox
        args={[10.44, 0.78, 0.36]}
        radius={0.16}
        smoothness={4}
        position={[0, 0.12, -4.08]}
      >
        <TrayMaterial />
      </RoundedBox>
      <RoundedBox
        args={[10.44, 0.78, 0.36]}
        radius={0.16}
        smoothness={4}
        position={[0, 0.12, 4.08]}
      >
        <TrayMaterial />
      </RoundedBox>
    </RigidBody>
  );
}
