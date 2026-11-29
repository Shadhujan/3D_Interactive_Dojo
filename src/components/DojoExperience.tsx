import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ACESFilmicToneMapping, PerspectiveCamera, SRGBColorSpace, Vector3 } from 'three';
import { Scene } from './Scene';
import { Character } from './Character';
import { AmbientSound } from './AmbientSound';
import { Lighting } from './Lighting';
import { useExperience } from '../experience/useExperience';
import { RETREAT, views, WORLD_RADIUS } from '../experience/config';
import { teaPose } from '../experience/rituals';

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
  const { mode, destination, viewRevision, blockedUI, reducedMotion, meditating, night, seat, teaCount } = useExperience();
  const gardenNight = night && destination === 'garden';
  const teaBench = meditating && seat?.kind === 'bench';
  const { camera, size } = useThree();
  const controls = useRef<OrbitControlsImpl>(null),
    transitioning = useRef(true);
  const pour = useRef({ count: 0, at: -100 });
  const target = useMemo(() => new Vector3(), []);
  const eye = useMemo(() => new Vector3(), []);
  useEffect(() => {
    if (mode !== 'orbit' && !meditating) return;
    const rest = meditating ? views[destination].rest : undefined;
    eye.set(...(rest?.eye ?? views[destination].eye));
    target.set(...(rest?.target ?? views[destination].target));
    if (meditating && seat) {
      const y = seat.kind === 'cushion' ? 0.52 : 0;
      target.set(seat.x, y + 1.05, seat.z);
      eye.set(seat.x + Math.sin(seat.yaw + 0.65) * 3.3, y + 2, seat.z + Math.cos(seat.yaw + 0.65) * 3.3);
    }
    const portrait = size.height > size.width;
    if (teaBench) {
      // Only the seated Tea Garden view frames the service. The rest of the
      // garden and the hall cushions keep their existing camera behavior.
      target.set(RETREAT.x - 0.02, portrait ? 0.58 : 0.555, RETREAT.z + 0.1);
      eye.set(RETREAT.x + 0.11, portrait ? 1.06 : 0.98, RETREAT.z + (portrait ? 2.48 : 2.07));
    }
    if (gardenNight && !meditating) {
      eye.set(35, 13, 43);
      target.set(-3, 5, 2);
    }
    if (!meditating && destination === 'garden' && size.width < size.height)
      eye.sub(target).multiplyScalar(1.35).add(target);
    transitioning.current = true;
  }, [destination, viewRevision, mode, eye, target, meditating, gardenNight, size.width, size.height, seat, teaBench]);
  useFrame(({ camera: frameCamera, clock }, delta) => {
    if (teaCount !== pour.current.count) pour.current = { count: teaCount, at: clock.elapsedTime };
    // Keep the reference framing at rest; widen only as the handle sweeps up during the ritual.
    const lift = reducedMotion || !teaBench ? 0 : teaPose(clock.elapsedTime - pour.current.at).lift;
    const fov = teaBench ? (size.height > size.width ? 64 : 41 + 6.5 * lift) : 46;
    if (frameCamera instanceof PerspectiveCamera && frameCamera.fov !== fov) {
      frameCamera.fov = fov;
      frameCamera.updateProjectionMatrix();
    }
    if ((mode !== 'orbit' && !meditating) || !controls.current || !transitioning.current) return;
    const amount = reducedMotion ? 1 : 1 - Math.exp(-delta * 3.4);
    camera.position.lerp(eye, amount);
    controls.current.target.lerp(target, amount);
    controls.current.update();
    if (camera.position.distanceToSquared(eye) < 0.0005) transitioning.current = false;
  });
  return mode === 'orbit' || meditating ? (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={!blockedUI}
      enablePan={false}
      minDistance={teaBench ? 0.82 : 2.5}
      maxDistance={100}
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
          shadows="percentage"
          camera={{ position: views.garden.eye, fov: 46, near: 0.08, far: 500 }}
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
          <color attach="background" args={[night ? '#0d1522' : '#bec9b7']} />
          <fog attach="fog" args={[night ? '#0d1522' : '#bec9b7', 42, 126]} />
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
