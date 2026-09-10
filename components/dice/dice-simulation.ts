import type { RapierRigidBody } from '@react-three/rapier';
import { Quaternion, Vector3 } from 'three';
import { upwardFaceValue } from './dice-math';
import {
  createLaunch,
  dieRestPosition,
  dieRestRotation,
  TRAY_RADIUS,
} from './scene-config';

const zero = { x: 0, y: 0, z: 0 };
const up = new Vector3();
const rotation = new Quaternion();

export function resetBody(body: RapierRigidBody, index: number, count: number) {
  const [x, y, z] = dieRestPosition(index, count);
  body.setTranslation({ x, y, z }, true);
  body.setRotation(dieRestRotation(index), true);
  body.setLinvel(zero, true);
  body.setAngvel(zero, true);
  // R3F skips transform synchronization for sleeping bodies. Keep this reset
  // awake long enough to render the new pose, then let Rapier sleep naturally.
  body.wakeUp();
}

export function launchBody(
  body: RapierRigidBody,
  index: number,
  count: number,
  random = Math.random,
) {
  const launch = createLaunch(index, count, random);
  body.setTranslation(launch.position, true);
  body.setRotation(launch.rotation, true);
  body.setLinvel(zero, true);
  body.setAngvel(zero, true);
  body.applyImpulse(launch.impulse, true);
  body.applyTorqueImpulse(launch.torque, true);
}

function faceAlignment(body: RapierRigidBody) {
  const q = body.rotation();
  rotation.set(q.x, q.y, q.z, q.w).invert();
  up.set(0, 1, 0).applyQuaternion(rotation);
  return Math.max(Math.abs(up.x), Math.abs(up.y), Math.abs(up.z));
}

// Called once per physics step, never once per rendered die. A sleeping die can
// wake another, so the entire group must stay asleep before we publish a result.
export class RollTracker {
  private quietSteps = 0;
  step(bodies: RapierRigidBody[], random = Math.random): number[] | null {
    let recovered = false;
    bodies.forEach((body, index) => {
      const p = body.translation();
      const escaped =
        !Number.isFinite(p.x + p.y + p.z) ||
        p.y < -1 ||
        p.y > 12 ||
        Math.hypot(p.x, p.z) > TRAY_RADIUS + 0.7;
      const cocked = body.isSleeping() && faceAlignment(body) < 0.94;
      if (escaped || cocked) {
        // Re-throw only the affected die. Never snap it to a chosen result.
        launchBody(body, index, bodies.length, random);
        recovered = true;
      }
    });
    this.quietSteps =
      !recovered && bodies.every((body) => body.isSleeping())
        ? this.quietSteps + 1
        : 0;
    return this.quietSteps >= 18
      ? bodies.map((body) => upwardFaceValue(body.rotation()))
      : null;
  }
}
