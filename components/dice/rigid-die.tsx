import { useEffect, useRef } from 'react';
import {
  CuboidCollider,
  RigidBody,
  type RapierRigidBody,
} from '@react-three/rapier';

import { upwardFaceValue } from './dice-math';
import { JellyDieVisual } from './jelly-die-visual';

type RigidDieProps = {
  rollRequest: number;
  resetRequest: number;
  onRollStart: () => void;
  onSettled: (value: number) => void;
};

const INITIAL_POSITION = { x: 0, y: 0.88, z: 0 };
const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 };

function randomSigned(minimum: number, maximum: number) {
  const magnitude = minimum + Math.random() * (maximum - minimum);
  return magnitude * (Math.random() < 0.5 ? -1 : 1);
}

export function RigidDie({
  rollRequest,
  resetRequest,
  onRollStart,
  onSettled,
}: RigidDieProps) {
  const body = useRef<RapierRigidBody>(null);
  const hasMounted = useRef(false);
  const isRolling = useRef(false);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }

    const die = body.current;
    if (!die) return;

    die.setTranslation(INITIAL_POSITION, true);
    die.setRotation(IDENTITY_ROTATION, true);
    die.setLinvel({ x: 0, y: 0, z: 0 }, true);
    die.setAngvel({ x: 0, y: 0, z: 0 }, true);
    die.sleep();
    isRolling.current = false;
  }, [resetRequest]);

  useEffect(() => {
    if (rollRequest === 0) return;

    const die = body.current;
    if (!die) return;

    die.setTranslation(
      {
        x: randomSigned(0.1, 0.75),
        y: 3.5,
        z: randomSigned(0.1, 0.6),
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
        x: randomSigned(1.2, 2.5),
        y: 4.2 + Math.random() * 1.6,
        z: randomSigned(1, 2.2),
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
    onRollStart();
  }, [onRollStart, rollRequest]);

  return (
    <RigidBody
      ref={body}
      colliders={false}
      position={[INITIAL_POSITION.x, INITIAL_POSITION.y, INITIAL_POSITION.z]}
      canSleep
      mass={1.15}
      friction={0.78}
      restitution={0.24}
      linearDamping={0.28}
      angularDamping={0.38}
      onSleep={() => {
        if (!isRolling.current || !body.current) return;
        isRolling.current = false;
        onSettled(upwardFaceValue(body.current.rotation()));
      }}
    >
      <CuboidCollider args={[0.86, 0.86, 0.86]} />
      <JellyDieVisual />
    </RigidBody>
  );
}
