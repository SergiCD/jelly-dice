import { useEffect, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import {
  CuboidCollider,
  RigidBody,
  type CollisionEnterPayload,
  type RapierRigidBody,
} from '@react-three/rapier';
import { Quaternion, Vector3 } from 'three';

import { upwardFaceValue } from './dice-math';
import type { DiceStyleId } from './dice-styles';
import { JellyDieVisual, type JellyDieVisualHandle } from './jelly-die-visual';

type RigidDieProps = {
  dieIndex: number;
  jellyStyle: DiceStyleId;
  initialPosition: [number, number, number];
  rollRequest: number;
  resetRequest: number;
  onRollStart: (dieIndex: number) => void;
  onDieImpact: (dieIndex: number, speed: number) => void;
  onDieTap: (dieIndex: number) => void;
  onSettled: (dieIndex: number, value: number) => void;
};

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 };

function randomSigned(minimum: number, maximum: number) {
  const magnitude = minimum + Math.random() * (maximum - minimum);
  return magnitude * (Math.random() < 0.5 ? -1 : 1);
}

export function RigidDie({
  dieIndex,
  jellyStyle,
  initialPosition,
  rollRequest,
  resetRequest,
  onRollStart,
  onDieImpact,
  onDieTap,
  onSettled,
}: RigidDieProps) {
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<JellyDieVisualHandle>(null);
  const hasMounted = useRef(false);
  const isRolling = useRef(false);
  const processedRollRequest = useRef(rollRequest);
  const scratchPosition = useRef(new Vector3());
  const scratchDirection = useRef(new Vector3());
  const scratchQuaternion = useRef(new Quaternion());

  const directionInDieSpace = (direction: Vector3) => {
    const rotation = body.current?.rotation();
    if (!rotation) return direction.normalize();

    scratchQuaternion.current
      .set(rotation.x, rotation.y, rotation.z, rotation.w)
      .invert();
    return direction.applyQuaternion(scratchQuaternion.current).normalize();
  };

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }

    const die = body.current;
    if (!die) return;

    die.setTranslation(
      { x: initialPosition[0], y: initialPosition[1], z: initialPosition[2] },
      true,
    );
    die.setRotation(IDENTITY_ROTATION, true);
    die.setLinvel({ x: 0, y: 0, z: 0 }, true);
    die.setAngvel({ x: 0, y: 0, z: 0 }, true);
    die.sleep();
    isRolling.current = false;
    visual.current?.impact([0, 1, 0], 0.12);
  }, [initialPosition, resetRequest]);

  useEffect(() => {
    if (rollRequest === processedRollRequest.current) return;
    processedRollRequest.current = rollRequest;

    const die = body.current;
    if (!die) return;

    die.setTranslation(
      {
        x: initialPosition[0] + randomSigned(0.08, 0.48),
        y: 3.2 + dieIndex * 0.18 + Math.random() * 0.55,
        z: initialPosition[2] + randomSigned(0.08, 0.48),
      },
      true,
    );
    die.setRotation(
      {
        x: randomSigned(0.08, 0.42),
        y: randomSigned(0.08, 0.42),
        z: randomSigned(0.08, 0.42),
        w: 1,
      },
      true,
    );
    die.setLinvel({ x: 0, y: 0, z: 0 }, true);
    die.setAngvel({ x: 0, y: 0, z: 0 }, true);
    die.wakeUp();
    die.applyImpulse(
      {
        x: randomSigned(0.9, 2.2),
        y: 3.8 + Math.random() * 1.35,
        z: randomSigned(0.8, 2),
      },
      true,
    );
    die.applyTorqueImpulse(
      {
        x: randomSigned(2.5, 5.5),
        y: randomSigned(2.2, 5.2),
        z: randomSigned(2.5, 5.5),
      },
      true,
    );
    isRolling.current = true;
    visual.current?.impact([0, 1, 0], 0.2);
    onRollStart(dieIndex);
  }, [dieIndex, initialPosition, onRollStart, rollRequest]);

  useEffect(
    () => () => {
      document.body.style.cursor = '';
    },
    [],
  );

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    const die = body.current;
    if (!die) return;

    event.stopPropagation();
    const translation = die.translation();
    const rotation = die.rotation();
    scratchPosition.current.set(translation.x, translation.y, translation.z);
    scratchQuaternion.current
      .set(rotation.x, rotation.y, rotation.z, rotation.w)
      .invert();
    scratchDirection.current
      .copy(event.point)
      .sub(scratchPosition.current)
      .applyQuaternion(scratchQuaternion.current)
      .normalize();
    visual.current?.impact(
      [
        scratchDirection.current.x,
        scratchDirection.current.y,
        scratchDirection.current.z,
      ],
      0.42,
    );
    onDieTap(dieIndex);
  };

  const handleCollision = ({ manifold, flipped }: CollisionEnterPayload) => {
    const velocity = body.current?.linvel();
    const speed = velocity ? Math.hypot(velocity.x, velocity.y, velocity.z) : 2;
    const normal = manifold.normal();
    scratchDirection.current.set(normal.x, normal.y, normal.z);
    if (flipped) scratchDirection.current.negate();
    const localDirection = directionInDieSpace(scratchDirection.current);
    visual.current?.impact(
      [localDirection.x, localDirection.y, localDirection.z],
      Math.min(0.56, 0.14 + speed * 0.035),
    );
    onDieImpact(dieIndex, speed);
  };

  return (
    <RigidBody
      ref={body}
      colliders={false}
      position={initialPosition}
      canSleep
      mass={1.15}
      friction={0.78}
      restitution={0.24}
      linearDamping={0.28}
      angularDamping={0.38}
      ccd
      onCollisionEnter={handleCollision}
      onSleep={() => {
        if (!isRolling.current || !body.current) return;
        isRolling.current = false;
        onSettled(dieIndex, upwardFaceValue(body.current.rotation()));
      }}
    >
      <CuboidCollider args={[0.86, 0.86, 0.86]} />
      <JellyDieVisual
        ref={visual}
        jellyStyle={jellyStyle}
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
