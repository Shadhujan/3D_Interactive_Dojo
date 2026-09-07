import { Suspense, useMemo, useRef } from 'react';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Group, MathUtils, Mesh } from 'three';
import { useExperience } from '../../../experience/useExperience';
import { BONSAI } from '../../../experience/config';
import { Interactive } from '../Primitives';

const modelUrl = `${import.meta.env.BASE_URL}models/dojo-bonsai.glb`;

function BonsaiModel() {
  const { scene } = useGLTF(modelUrl);
  const { bonsaiTurn, reducedMotion } = useExperience();
  const model = useRef<Group>(null);
  const instance = useMemo(() => {
    const instance = scene.clone(true);
    instance.traverse((node) => {
      if (node instanceof Mesh) node.castShadow = node.receiveShadow = true;
    });
    return instance;
  }, [scene]);
  useFrame((_, delta) => {
    const plant = model.current?.getObjectByName('Bonsai');
    if (plant) {
      plant.rotation.y = reducedMotion
        ? bonsaiTurn
        : MathUtils.damp(plant.rotation.y, bonsaiTurn, 6, delta);
    }
  });
  return <primitive ref={model} object={instance} dispose={null} />;
}

export function Bonsai() {
  return (
    <Suspense fallback={null}>
      <Interactive id="bonsai" position={[BONSAI.x, 0, BONSAI.z]} rotation={[0, -0.2, 0]}>
        <BonsaiModel />
      </Interactive>
    </Suspense>
  );
}

export function BonsaiPreview() {
  const { reducedMotion } = useExperience();
  return (
    <div className="bonsai-preview" aria-label="Bonsai model. Drag to rotate the view or use Turn the pot below.">
      <Canvas
        camera={{ position: [2.8, 2.45, 4], fov: 37 }}
        dpr={[1, 1.35]}
        fallback={<p>The bonsai preview requires WebGL.</p>}
      >
        <color attach="background" args={['#1b3028']} />
        <hemisphereLight args={['#f5efda', '#556652', 2]} />
        <directionalLight position={[3, 5, 4]} intensity={3} />
        <directionalLight position={[-3, 3, -2]} intensity={1.8} color="#bddbcc" />
        <Suspense fallback={null}>
          <BonsaiModel />
        </Suspense>
        <OrbitControls
          target={[0, 1.3, 0]}
          enablePan={false}
          enableZoom={false}
          enableDamping={!reducedMotion}
          minPolarAngle={0.3}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
    </div>
  );
}
