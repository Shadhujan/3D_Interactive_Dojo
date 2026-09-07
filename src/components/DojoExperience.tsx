import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ACESFilmicToneMapping, SRGBColorSpace, Vector3 } from 'three';
import { Scene } from './Scene';
import { Character } from './Character';
import { AmbientSound } from './AmbientSound';
import { Lighting } from './Lighting';
import { useExperience } from '../experience/useExperience';
import { views, WORLD_RADIUS } from '../experience/config';

class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="graphics-error">
        <h2>The garden could not open.</h2>
        <p>This experience needs WebGL. Try a browser with hardware acceleration enabled.</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function CameraRig() {
  const { mode, destination, viewRevision, blockedUI, reducedMotion, meditating, night } = useExperience();
  const gardenNight = night && destination === 'garden';
  const { camera, size } = useThree();
  const controls = useRef<OrbitControlsImpl>(null),
    transitioning = useRef(true);
  const target = useMemo(() => new Vector3(), []);
  const eye = useMemo(() => new Vector3(), []);
  useEffect(() => {
    if (mode !== 'orbit') return;
    eye.set(...(meditating ? ([0, 1.5, 1.5] as [number, number, number]) : views[destination].eye));
    target.set(
      ...(meditating ? ([0, 2, -4] as [number, number, number]) : views[destination].target)
    );
    if (gardenNight && !meditating) {
      eye.set(25, 11, 30);
      target.set(0, 5, 1);
    }
    if (!meditating && destination === 'garden' && size.width < size.height)
      eye.sub(target).multiplyScalar(1.35).add(target);
    transitioning.current = true;
  }, [destination, viewRevision, mode, eye, target, meditating, gardenNight, size.width, size.height]);
  useFrame((_, delta) => {
    if (mode !== 'orbit' || !controls.current || !transitioning.current) return;
    const amount = reducedMotion ? 1 : 1 - Math.exp(-delta * 3.4);
    camera.position.lerp(eye, amount);
    controls.current.target.lerp(target, amount);
    controls.current.update();
    if (camera.position.distanceToSquared(eye) < 0.0005) transitioning.current = false;
  });
  return mode === 'orbit' ? (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={!blockedUI}
      enablePan={false}
      minDistance={2.5}
      maxDistance={65}
      minPolarAngle={0.15}
      maxPolarAngle={Math.PI / 2 - 0.035}
      enableDamping={!reducedMotion}
      dampingFactor={0.07}
      rotateSpeed={0.5}
      onStart={() => {
        transitioning.current = false;
      }}
    />
  ) : null;
}
function ContextListener({ onLost }: { onLost: (value: boolean) => void }) {
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onLost(true);
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, onLost]);
  return null;
}
export function DojoExperience() {
  const { night, quality, hovered, mode, showBoundary } = useExperience();
  const [contextLost, setContextLost] = useState(false);
  return (
    <div className={'scene-canvas ' + (hovered && mode === 'orbit' ? 'can-interact' : '')}>
      <SceneErrorBoundary>
        <Canvas
          shadows
          camera={{ position: [25, 18, 30], fov: 46, near: 0.08, far: 500 }}
          dpr={[1, quality === 'high' ? 2 : 1.35]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.toneMapping = ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.05;
            gl.outputColorSpace = SRGBColorSpace;
          }}
          fallback={
            <div className="graphics-error">Your browser does not support the 3D view.</div>
          }
        >
          <color attach="background" args={[night ? '#192f35' : '#c6cbb3']} />
          <fog attach="fog" args={[night ? '#192f35' : '#c6cbb3', 48, 135]} />
          <ContextListener onLost={setContextLost} />
          <Scene />
          <Lighting />
          <CameraRig />
          <Character />
          <AmbientSound />
          {showBoundary && (
            <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[WORLD_RADIUS - 0.12, WORLD_RADIUS, 128]} />
              <meshBasicMaterial color="#dfab6b" transparent opacity={0.75} />
            </mesh>
          )}
        </Canvas>
      </SceneErrorBoundary>
      {contextLost && (
        <div className="graphics-error">
          <h2>The 3D view paused.</h2>
          <p>Reload to restore the garden. Balanced quality uses less graphics memory.</p>
          <button onClick={() => window.location.reload()}>Reload garden</button>
        </div>
      )}
    </div>
  );
}
