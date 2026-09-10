import { useMemo, useRef } from 'react';
import { ContactShadows, PerspectiveCamera } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { Vector3 } from 'three';

import { RigidDie } from './rigid-die';
import { getDiceStyle, type DiceStyleId } from './dice-styles';
import { dieRestPosition } from './scene-config';
import { Tray } from './tray';

type DiceSceneProps = {
  diceCount: number;
  jellyStyle: DiceStyleId;
  rollRequest: number;
  resetRequest: number;
  onRollStart: (dieIndex: number) => void;
  onDieImpact: (dieIndex: number, speed: number) => void;
  onDieTap: (dieIndex: number) => void;
  onSettled: (dieIndex: number, value: number) => void;
};

function CameraRig({ diceCount }: Pick<DiceSceneProps, 'diceCount'>) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const target = useRef(new Vector3(0, 0.12, 0));
  const desiredPosition = useRef(new Vector3());

  useFrame((_, delta) => {
    const countDistance = Math.max(0, diceCount - 1) * 0.32;
    const motionDistance = 1.25;
    const aspect = size.width / Math.max(1, size.height);
    const portraitDistance = Math.max(0, 1.04 - aspect) * 17;
    const distance = countDistance + motionDistance + portraitDistance;

    desiredPosition.current.set(
      10.8 + distance * 0.42,
      12.6 + distance * 0.34,
      16.4 + distance,
    );
    camera.position.lerp(desiredPosition.current, 1 - Math.exp(-delta * 2.8));
    target.current.lerp(
      desiredPosition.current.set(0, 0.52, 0),
      1 - Math.exp(-delta * 2.4),
    );
    camera.lookAt(target.current);
  });

  return null;
}

export function DiceScene({ diceCount, jellyStyle, ...props }: DiceSceneProps) {
  const initialPositions = useMemo(
    () =>
      Array.from({ length: diceCount }, (_, index) =>
        dieRestPosition(index, diceCount),
      ),
    [diceCount],
  );
  const palette = getDiceStyle(jellyStyle);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false }}
      onCreated={({ gl }) => gl.setClearColor('#f5f5f7')}
      style={{ touchAction: 'none' }}
    >
      <PerspectiveCamera
        makeDefault
        position={[11.33, 13.03, 17.65]}
        fov={32}
        near={0.1}
        far={60}
        onUpdate={(camera) => camera.lookAt(0, 0.52, 0)}
      />
      <CameraRig diceCount={diceCount} />
      <ambientLight intensity={1.25} />
      <hemisphereLight args={['#ffffff', '#c9c6d1', 1.45]} />
      <directionalLight
        castShadow
        color="#ffffff"
        intensity={2.7}
        position={[-5, 10, 7]}
        shadow-mapSize={[1536, 1536]}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <pointLight
        color={palette.light}
        intensity={16}
        distance={10}
        position={[-3, 4, -2]}
      />
      <pointLight
        color="#d7e7ff"
        intensity={11}
        distance={9}
        position={[4, 3, 3]}
      />

      <Physics gravity={[0, -12.5, 0]} timeStep={1 / 60} interpolate>
        <Tray />
        {initialPositions.map((initialPosition, index) => (
          <RigidDie
            key={index}
            dieIndex={index}
            jellyStyle={jellyStyle}
            initialPosition={initialPosition}
            {...props}
          />
        ))}
      </Physics>

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.2}
        scale={13}
        blur={2.8}
        far={7}
        resolution={512}
        color="#75717d"
      />
    </Canvas>
  );
}
