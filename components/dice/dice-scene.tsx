import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { Environment, PerspectiveCamera } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import {
  Physics,
  useAfterPhysicsStep,
  type RapierRigidBody,
} from '@react-three/rapier';
import { PCFShadowMap, PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RigidDie } from './rigid-die';
import type { DiceStyleId } from './dice-styles';
import {
  dieRestPosition,
  GRAVITY,
  TIME_STEP,
  type DiceCommand,
} from './scene-config';
import { launchBody, resetBody, RollTracker } from './dice-simulation';
import { Tray } from './tray';

type DiceSceneProps = {
  diceCount: number;
  jellyStyle: DiceStyleId;
  command: DiceCommand;
  reducedMotion: boolean;
  onReady: () => void;
  onDieImpact: (speed: number) => void;
  onDieTap: () => void;
  onSettled: (values: number[]) => void;
};

function Studio() {
  const { gl } = useThree();
  const target = useMemo(() => {
    const generator = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.04);
    room.dispose();
    generator.dispose();
    return target;
  }, [gl]);
  useEffect(() => () => target.dispose(), [target]);
  return <Environment map={target.texture} />;
}
function CameraRig() {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    // Fixed angle: only the distance responds to the viewport, never to a roll.
    const aspect = size.width / Math.max(1, size.height);
    const distance = Math.max(1, 1.38 / aspect);
    camera.position.set(7.35 * distance, 8.45 * distance, 11.44 * distance);
    camera.lookAt(0, 0.45, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}
function Simulation({
  diceCount,
  jellyStyle,
  command,
  reducedMotion,
  onReady,
  onDieImpact,
  onDieTap,
  onSettled,
}: DiceSceneProps) {
  const bodies = useRef(new Map<number, RapierRigidBody>());
  const active = useRef(false);
  const tracker = useRef(new RollTracker());
  const seenCommand = useRef(-1);
  const positions = useMemo(
    () =>
      Array.from({ length: diceCount }, (_, index) =>
        dieRestPosition(index, diceCount),
      ),
    [diceCount],
  );
  const register = useCallback(
    (index: number, body: RapierRigidBody | null) => {
      if (body) bodies.current.set(index, body);
      else bodies.current.delete(index);
    },
    [],
  );

  useEffect(() => {
    onReady();
  }, [onReady]);
  useEffect(() => {
    if (seenCommand.current === command.id) return;
    seenCommand.current = command.id;
    tracker.current = new RollTracker();
    active.current = command.kind === 'roll';
    // A single ordered command prevents a queued throw from surviving Reset.
    bodies.current.forEach((body, index) => {
      if (!body.isValid()) return;
      if (command.kind === 'roll') launchBody(body, index, diceCount);
      else resetBody(body, index, diceCount);
    });
  }, [command, diceCount]);

  useAfterPhysicsStep(() => {
    if (!active.current || bodies.current.size !== diceCount) return;
    const ordered = Array.from({ length: diceCount }, (_, i) =>
      bodies.current.get(i)!,
    );
    const result = tracker.current.step(ordered);
    if (result) {
      active.current = false;
      onSettled(result);
    }
  });

  return (
    <>
      <Tray />
      {positions.map((initialPosition, index) => (
        <RigidDie
          key={index}
          dieIndex={index}
          diceCount={diceCount}
          jellyStyle={jellyStyle}
          reducedMotion={reducedMotion}
          initialPosition={initialPosition}
          register={register}
          onDieImpact={(speed) => {
            if (active.current) onDieImpact(speed);
          }}
          onDieTap={onDieTap}
        />
      ))}
    </>
  );
}
export function DiceScene(props: DiceSceneProps) {
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false }}
      onCreated={({ gl }) => gl.setClearColor('#f5f5f7')}
      fallback="Interactive 3D dice tray. Use the controls below to roll; results are announced when the dice settle."
    >
      <PerspectiveCamera
        makeDefault
        position={[11.3, 13, 17.6]}
        fov={32}
        near={0.1}
        far={160}
      />
      <CameraRig />
      <Studio />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#ffffff', '#c4c1c9', 0.8]} />
      <directionalLight
        castShadow
        intensity={2.2}
        position={[-4, 9, 6]}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.00015}
        shadow-normalBias={0.025}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <Suspense fallback={null}>
        <Physics gravity={[0, GRAVITY, 0]} timeStep={TIME_STEP} interpolate>
          <Simulation {...props} />
        </Physics>
      </Suspense>
    </Canvas>
  );
}
