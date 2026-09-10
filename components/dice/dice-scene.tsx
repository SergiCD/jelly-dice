import { ContactShadows, PerspectiveCamera } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';

import { RigidDie } from './rigid-die';
import { Tray } from './tray';

type DiceSceneProps = {
  rollRequest: number;
  resetRequest: number;
  onRollStart: () => void;
  onSettled: (value: number) => void;
};

export function DiceScene(props: DiceSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false }}
      onCreated={({ gl }) => gl.setClearColor('#090b16')}
    >
      <PerspectiveCamera makeDefault position={[8.4, 7.2, 10.8]} fov={34} />
      <ambientLight intensity={0.75} />
      <hemisphereLight args={['#b8d9ff', '#251b4a', 1.35]} />
      <directionalLight
        castShadow
        color="#fff4df"
        intensity={3.1}
        position={[4, 10, 6]}
        shadow-mapSize={[1536, 1536]}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <pointLight
        color="#b978ff"
        intensity={35}
        distance={12}
        position={[-4, 4, -2]}
      />
      <pointLight
        color="#5cc8ff"
        intensity={20}
        distance={10}
        position={[4, 2, 2]}
      />

      <Physics gravity={[0, -12.5, 0]} timeStep={1 / 60} interpolate>
        <Tray />
        <RigidDie {...props} />
      </Physics>

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.38}
        scale={13}
        blur={2.4}
        far={7}
        resolution={512}
        color="#070817"
      />
    </Canvas>
  );
}
