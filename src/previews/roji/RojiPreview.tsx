import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { AgXToneMapping, DirectionalLight, Mesh, Object3D, PerspectiveCamera, SRGBColorSpace, Vector3 } from 'three';
import { Character } from '../../components/Character';
import { TouchControls } from '../../components/UserInterface';
import { useExperience } from '../../experience/useExperience';
import { bendEnd, makeWalkArea, referenceEye, referenceFov, referenceTarget } from './walkArea';
import '../../index.css';
import './roji.css';

const modelUrl = '/previews/roji/Roji-Walk-v3.glb';
const params = new URLSearchParams(window.location.search);
const clean = params.has('clean');
const recordEvidence = params.has('evidence');

type ReviewFrame = {
  dt: number;
  calls: number;
  tris: number;
  player: [number, number, number];
  camera: number[];
  direction: number[];
  fov: number | null;
  visibleMeshes: string[];
};
type ReviewProbe = {
  frame?: ReviewFrame;
  series?: ReviewFrame[];
  snap?: boolean;
  png?: string;
  sampledColors?: number;
  capture?: {
    context: CanvasRenderingContext2D;
    track: CanvasCaptureMediaStreamTrack;
    nextFrame: number;
    frames: number;
  };
  renderer: string;
};
declare global {
  interface Window {
    __rojiEvidence?: ReviewProbe;
  }
}

class GraphicsBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return <p className="roji-status" role="alert"><span>The garden could not open. Reload with WebGL enabled.</span></p>;
    }
    return this.props.children;
  }
}

function ReviewCapture() {
  const { playerPosition } = useExperience();
  const { gl } = useThree();
  const forward = useMemo(() => new Vector3(), []);
  const pixels = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 24;
    canvas.height = 16;
    return canvas.getContext('2d', { willReadFrequently: true });
  }, []);
  useEffect(() => {
    const context = gl.getContext();
    const debug = context.getExtension('WEBGL_debug_renderer_info');
    window.__rojiEvidence = {
      renderer: String(context.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER)),
    };
    return () => { delete window.__rojiEvidence; };
  }, [gl]);
  useFrame(({ gl, scene, camera }, dt) => {
    gl.render(scene, camera);
    const probe = window.__rojiEvidence;
    if (!probe) return;
    const capture = probe.capture;
    if (capture && performance.now() >= capture.nextFrame) {
      const { context, track } = capture;
      context.drawImage(gl.domElement, 0, 0, context.canvas.width, context.canvas.height);
      track.requestFrame();
      capture.nextFrame = performance.now() + 1000 / 24;
      capture.frames++;
    }
    const p = playerPosition.current;
    const visibleMeshes: string[] = [];
    scene.traverseVisible((object) => {
      if (object.name.startsWith('Foliage')) visibleMeshes.push(object.name);
    });
    const frame: ReviewFrame = {
      dt,
      calls: gl.info.render.calls,
      tris: gl.info.render.triangles,
      player: [p.x, p.y, p.z],
      camera: camera.position.toArray(),
      direction: camera.getWorldDirection(forward).toArray(),
      fov: camera instanceof PerspectiveCamera ? camera.fov : null,
      visibleMeshes,
    };
    probe.frame = frame;
    probe.series?.push(frame);
    if (probe.snap) {
      if (pixels) {
        pixels.drawImage(gl.domElement, 0, 0, 24, 16);
        const rgba = pixels.getImageData(0, 0, 24, 16).data;
        const colors = new Set<number>();
        for (let i = 0; i < rgba.length; i += 4) {
          colors.add((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]);
        }
        probe.sampledColors = colors.size;
      }
      probe.png = gl.domElement.toDataURL('image/png');
      probe.snap = false;
    }
  }, 1);
  return null;
}

function GardenLight({ dusk }: { dusk: boolean }) {
  const { scene } = useThree();
  const sun = useRef<DirectionalLight>(null);
  const target = useMemo(() => {
    const value = new Object3D();
    value.position.set(0.65, 0, -3.29);
    return value;
  }, []);
  useEffect(() => {
    scene.add(target);
    return () => { scene.remove(target); };
  }, [scene, target]);
  useEffect(() => {
    if (!sun.current) return;
    sun.current.shadow.autoUpdate = false;
    sun.current.shadow.needsUpdate = true;
  }, [dusk]);
  const sky = dusk ? '#54586f' : '#a9bdbd';
  return (
    <>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, dusk ? 13 : 16, 32]} />
      <hemisphereLight args={dusk ? ['#aab8ff', '#9d7f70', 1.08] : ['#e8f4ff', '#938567', 1.38]} />
      <directionalLight
        ref={sun}
        target={target}
        position={dusk ? [-7.2, 4.1, -2.7] : [-5.27, 9.65, -1.05]}
        color={dusk ? '#ffbc8a' : '#fff2df'}
        intensity={dusk ? 1.23 : 1.72}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        shadow-normalBias={0.055}
        shadow-bias={-0.0006}
      />
    </>
  );
}

function WalkableScene({ dusk, onReady, onBend }: {
  dusk: boolean;
  onReady: () => void;
  onBend: (near: boolean) => void;
}) {
  const data = useGLTF(modelUrl);
  const garden = useMemo(() => {
    const cloned = data.scene.clone(true);
    cloned.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.castShadow = /Pine|Canopy|Shrubs|Wall/.test(object.name);
      object.receiveShadow = /Ground/.test(object.name);
      if (/Wall|Bark/.test(object.name)) object.userData.cameraObstacle = true;
    });
    return cloned;
  }, [data.scene]);
  const walkArea = useMemo(() => makeWalkArea(garden), [garden]);
  const { changeMode, playerPosition } = useExperience();
  const initialized = useRef(false);
  const atBend = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    changeMode('walk');
    onReady();
  }, [changeMode, onReady]);
  useFrame(() => {
    const next = playerPosition.current.z < bendEnd + 0.26;
    if (next === atBend.current) return;
    atBend.current = next;
    onBend(next);
  });
  return (
    <>
      <primitive object={garden} />
      <GardenLight dusk={dusk} />
      <Character walkArea={walkArea} />
      {recordEvidence && <ReviewCapture />}
    </>
  );
}

export function RojiPreview() {
  const { changeMode, locked } = useExperience();
  const [dusk, setDusk] = useState(false);
  const [ready, setReady] = useState(false);
  const [nearBend, setNearBend] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  return (
    <main className={'roji-preview' + (clean ? ' roji-clean' : '')} data-roji-ready={ready} data-roji-light={dusk ? 'dusk' : 'daylight'}>
      <GraphicsBoundary>
        <Canvas
          camera={{ position: [...referenceEye], fov: referenceFov, near: 0.04, far: 120 }}
          dpr={1}
          shadows
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ gl, camera }) => {
            gl.toneMapping = AgXToneMapping;
            gl.toneMappingExposure = 1.08;
            gl.outputColorSpace = SRGBColorSpace;
            camera.lookAt(...referenceTarget);
          }}
          fallback={<p className="roji-status" role="alert"><span>WebGL is unavailable in this browser.</span></p>}
        >
          <Suspense fallback={null}>
            <WalkableScene dusk={dusk} onReady={onReady} onBend={setNearBend} />
          </Suspense>
        </Canvas>
        {!ready && <p className="roji-status" role="status"><span>Opening the roji…</span></p>}
      </GraphicsBoundary>
      <header className="roji-panel">
        <h1>Konnichian roji</h1>
        <div className="roji-actions" aria-label="Preview controls">
          <button type="button" aria-pressed={!dusk} disabled={!ready} onClick={() => setDusk(false)}>Daylight</button>
          <button type="button" aria-pressed={dusk} disabled={!ready} onClick={() => setDusk(true)}>Dusk</button>
          <button type="button" disabled={!ready} onClick={() => changeMode('walk')}>Reset view</button>
        </div>
      </header>
      {ready && (
        <>
          <TouchControls />
          <p className="roji-guide">
            {nearBend ? 'End of the test section. Turn back along the path.' : (
              <>
                <span className="roji-key-hint">{locked ? 'WASD or arrows to walk · Esc releases the mouse' : 'Click the garden to look around · WASD or arrows to walk'}</span>
                <span className="roji-touch-hint">Drag to look · Use the arrows to walk</span>
              </>
            )}
          </p>
        </>
      )}
    </main>
  );
}
