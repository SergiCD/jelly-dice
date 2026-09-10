import { useEffect, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import {
  RoundCuboidCollider,
  RigidBody,
  useBeforePhysicsStep,
  type CollisionEnterPayload,
  type RapierRigidBody,
} from '@react-three/rapier';
import { Quaternion, Vector3 } from 'three';
import { getDiceStyle, type DiceStyleId } from './dice-styles';
import { JellyDieVisual, type JellyDieVisualHandle } from './jelly-die-visual';
import { COLLIDER_RADIUS, DIE_HALF_EXTENT } from './scene-config';
import { resetBody } from './dice-simulation';

type RigidDieProps = {
  dieIndex: number;
  diceCount: number;
  jellyStyle: DiceStyleId;
  initialPosition: [number, number, number];
  reducedMotion: boolean;
  register: (index: number, body: RapierRigidBody | null) => void;
  onDieImpact: (speed: number) => void;
  onDieTap: () => void;
};

export function RigidDie({
  dieIndex,
  diceCount,
  jellyStyle,
  initialPosition,
  reducedMotion,
  register,
  onDieImpact,
  onDieTap,
}: RigidDieProps) {
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<JellyDieVisualHandle>(null);
  const direction = useRef(new Vector3());
  const quaternion = useRef(new Quaternion());
  const speedBeforeStep = useRef(0);
  const preset = getDiceStyle(jellyStyle);
  const physics = preset.physicsConfig;

  useEffect(() => {
    register(dieIndex, body.current);
    // Rapier's callback ref is not cleared when its body is destroyed.
    // Keep the registry lifecycle explicit so removed bodies are never reset.
    return () => register(dieIndex, null);
  }, [dieIndex, register]);

  useEffect(() => {
    if (body.current) resetBody(body.current, dieIndex, diceCount);
    return () => {
      document.body.style.cursor = '';
    };
  }, [dieIndex, diceCount]);

  useBeforePhysicsStep(() => {
    const v = body.current?.linvel();
    speedBeforeStep.current = v ? Math.hypot(v.x, v.y, v.z) : 0;
  });

  const toLocal = (v: Vector3) => {
    const q = body.current!.rotation();
    return v
      .applyQuaternion(quaternion.current.set(q.x, q.y, q.z, q.w).invert())
      .normalize();
  };
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!body.current) return;
    event.stopPropagation();
    const p = body.current.translation();
    const local = toLocal(
      direction.current.copy(event.point).sub(p as Vector3),
    );
    visual.current?.impact([local.x, local.y, local.z], 0.62);
    onDieTap();
  };
  const handleCollision = ({ manifold, flipped }: CollisionEnterPayload) => {
    if (!body.current) return;
    const n = manifold.normal();
    const local = toLocal(
      direction.current.set(n.x, n.y, n.z).multiplyScalar(flipped ? -1 : 1),
    );
    const speed = speedBeforeStep.current;
    visual.current?.impact(
      [local.x, local.y, local.z],
      Math.min(0.58, speed * 0.045),
    );
    onDieImpact(speed);
  };

  return (
    <RigidBody
      ref={body}
      colliders={false}
      position={initialPosition}
      canSleep
      ccd
      linearDamping={physics.linearDamping}
      angularDamping={physics.angularDamping}
      onCollisionEnter={handleCollision}
    >
      <RoundCuboidCollider
        args={[
          DIE_HALF_EXTENT - COLLIDER_RADIUS,
          DIE_HALF_EXTENT - COLLIDER_RADIUS,
          DIE_HALF_EXTENT - COLLIDER_RADIUS,
          COLLIDER_RADIUS,
        ]}
        mass={physics.mass}
        friction={physics.friction}
        restitution={physics.restitution}
      />
      <JellyDieVisual
        ref={visual}
        jellyStyle={jellyStyle}
        reducedMotion={reducedMotion}
        onClick={handleClick}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
      />
    </RigidBody>
  );
}
