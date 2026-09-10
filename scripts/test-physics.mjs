import assert from 'node:assert/strict';
import { createServer } from 'vite';
import RAPIER from '@dimforge/rapier3d-compat';

const loader = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.vite-physics-tests',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true },
});
try {
  await RAPIER.init();
  const { DICE_STYLES } = await loader.ssrLoadModule(
    '/components/dice/dice-styles.ts',
  );
  const config = await loader.ssrLoadModule('/components/dice/scene-config.ts');
  const { RollTracker, launchBody, resetBody } = await loader.ssrLoadModule(
    '/components/dice/dice-simulation.ts',
  );
  const { upwardFaceValue } = await loader.ssrLoadModule(
    '/components/dice/dice-math.ts',
  );
  const { Quaternion, Vector3 } = await import('three');

  for (const [axis, angle, expected] of [
    [[1, 0, 0], 0, 1],
    [[1, 0, 0], Math.PI, 6],
    [[1, 0, 0], -Math.PI / 2, 2],
    [[1, 0, 0], Math.PI / 2, 5],
    [[0, 0, 1], Math.PI / 2, 3],
    [[0, 0, 1], -Math.PI / 2, 4],
  ])
    assert.equal(
      upwardFaceValue(
        new Quaternion().setFromAxisAngle(new Vector3(...axis), angle),
      ),
      expected,
    );

  let tested = 0;
  for (const style of DICE_STYLES) {
    let slowest = 0;
    for (const count of [1, 3, 6]) {
      for (let seed = 1; seed <= 8; seed++) {
        let state = seed * 1777 + count;
        const random = () =>
          (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
        const world = new RAPIER.World({ x: 0, y: config.GRAVITY, z: 0 });
        world.timestep = config.TIME_STEP;
        try {
          const floor = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
          const surface = (shape) =>
            shape
              .setFriction(1)
              .setRestitution(0)
              .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
              .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max);
          world.createCollider(
            surface(
              RAPIER.ColliderDesc.cylinder(0.14, config.TRAY_RADIUS),
            ).setTranslation(0, -0.14, 0),
            floor,
          );
          for (let i = 0; i < config.WALL_SEGMENTS; i++) {
            const angle = (i / config.WALL_SEGMENTS) * Math.PI * 2;
            const rotation = new Quaternion().setFromAxisAngle(
              new Vector3(0, 1, 0),
              Math.PI / 2 - angle,
            );
            world.createCollider(
              surface(
                RAPIER.ColliderDesc.cuboid(config.WALL_HALF_LENGTH, 0.24, 0.12),
              )
                .setTranslation(
                  Math.cos(angle) * config.WALL_RADIUS,
                  0.12,
                  Math.sin(angle) * config.WALL_RADIUS,
                )
                .setRotation(rotation),
              floor,
            );
          }
          const p = style.physicsConfig;
          const bodies = Array.from({ length: count }, (_, index) => {
            const body = world.createRigidBody(
              RAPIER.RigidBodyDesc.dynamic()
                .setCanSleep(true)
                .setCcdEnabled(true)
                .setLinearDamping(p.linearDamping)
                .setAngularDamping(p.angularDamping),
            );
            const half = config.DIE_HALF_EXTENT - config.COLLIDER_RADIUS;
            world.createCollider(
              RAPIER.ColliderDesc.roundCuboid(
                half,
                half,
                half,
                config.COLLIDER_RADIUS,
              )
                .setMass(p.mass)
                .setFriction(p.friction)
                .setRestitution(p.restitution),
              body,
            );
            launchBody(body, index, count, random);
            return body;
          });
          const tracker = new RollTracker();
          if (seed === 1 && count === 6) {
            bodies[0].setTranslation({ x: 100, y: 2, z: 0 }, true);
            bodies[1].setRotation(
              new Quaternion().setFromAxisAngle(
                new Vector3(1, 0, 0),
                Math.PI / 4,
              ),
              true,
            );
            bodies[1].sleep();
            assert.equal(tracker.step(bodies, random), null);
            assert.ok(bodies[0].translation().x < config.TRAY_RADIUS);
            assert.equal(bodies[1].isSleeping(), false);
          }
          let result = null;
          let steps = 0;
          while (!result && steps < 3600) {
            world.step();
            result = tracker.step(bodies, random);
            steps++;
          }
          assert.ok(
            result,
            style.id +
              '/' +
              count +
              '/seed ' +
              seed +
              ' failed to settle in 60s',
          );
          assert.equal(result.length, count);
          assert.ok(bodies.every((body) => body.isSleeping()));
          assert.deepEqual(
            result,
            bodies.map((body) => upwardFaceValue(body.rotation())),
          );
          // A new contact must invalidate the quiet window.
          bodies[0].wakeUp();
          assert.equal(tracker.step(bodies, random), null);
          bodies[0].sleep();
          for (let quiet = 0; quiet < 17; quiet++)
            assert.equal(tracker.step(bodies, random), null);
          assert.ok(tracker.step(bodies, random));
          bodies.forEach((body, index) => {
            const position = body.translation();
            assert.ok(Math.hypot(position.x, position.z) < config.TRAY_RADIUS);
            assert.ok(position.y > 0 && position.y < 5);
            resetBody(body, index, count);
            assert.equal(
              body.isSleeping(),
              false,
              'reset must synchronize its visible pose before sleeping',
            );
            assert.equal(upwardFaceValue(body.rotation()), 1);
            assert.equal(
              body.linvel().x + body.linvel().y + body.linvel().z,
              0,
            );
          });
          slowest = Math.max(slowest, steps / 60);
          tested++;
        } finally {
          world.free();
        }
      }
    }
    console.log(
      style.name +
        ': 24 seeded rolls passed; slowest ' +
        slowest.toFixed(2) +
        's',
    );
  }
  console.log(
    tested +
      ' simulations passed, plus six quaternion face mappings and reset assertions.',
  );
} finally {
  await loader.close();
}
