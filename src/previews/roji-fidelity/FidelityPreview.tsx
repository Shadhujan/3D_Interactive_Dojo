import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, useGLTF } from '@react-three/drei';
import {
  Color, DataTexture, EquirectangularReflectionMapping, LinearFilter, LinearSRGBColorSpace,
  Mesh, MeshStandardMaterial, NeutralToneMapping, Object3D, RGBAFormat, ShaderChunk, UnsignedByteType, Vector3,
} from 'three';
import { Character } from '../../components/Character';
import { TouchControls } from '../../components/UserInterface';
import { useExperience } from '../../experience/useExperience';
import { makeWalkArea, referenceEye, referenceFov, referenceTarget } from '../roji/walkArea';
import '../../index.css';
import '../roji/roji.css';

const model = '/previews/roji-fidelity/Roji-Wide-v3-Fidelity.glb';
const query = new URLSearchParams(window.location.search);
const measure = query.has('evidence');

type Frame = { time: number; position: number[]; floor: number; direction: number[]; calls: number; triangles: number };
declare global {
  interface Window {
    __rojiFidelity?: { frame?: Frame; samples?: Frame[]; readyMs?: number; renderer?: string };
  }
}

function worldTexture() {
  // The Blender world mixes two linear colors with the absolute elevation of the ray.
  const width = 128, height = 128;
  const data = new Uint8Array(width * height * 4);
  const horizon = [0.391, 0.453, 0.400], sky = [0.221, 0.313, 0.355];
  for (let y = 0; y < height; y++) {
    const elevation = Math.abs(Math.sin(Math.PI * ((y + 0.5) / height - 0.5)));
    const t = Math.min(1, Math.max(0, (elevation - 0.018) / (0.62 - 0.018)));
    for (let x = 0; x < width; x++) {
      const offset = 4 * (y * width + x);
      for (let channel = 0; channel < 3; channel++) {
        data[offset + channel] = Math.round(255 * (horizon[channel] + (sky[channel] - horizon[channel]) * t));
      }
      data[offset + 3] = 255;
    }
  }
  const texture = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = LinearSRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function Daylight() {
  const world = useMemo(() => worldTexture(), []);
  const target = useMemo(() => {
    const value = new Object3D();
    value.position.set(0.65, 0, -3.29);
    return value;
  }, []);
  useEffect(() => () => world.dispose(), [world]);
  return <>
    <Environment map={world} background backgroundIntensity={1.28} environmentIntensity={1.36} />
    <primitive object={target} />
    <directionalLight position={[-5.27, 9.65, -1.05]} target={target}
      color={new Color(1, 0.956, 0.874)} intensity={1.92} castShadow
      shadow-mapSize={[3072, 3072]} shadow-radius={4} shadow-normalBias={0.012} shadow-bias={-0.00012}
      shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={12}
      shadow-camera-bottom={-12} shadow-camera-near={0.1} shadow-camera-far={38} />
    <pointLight position={[-3.35, 4.67, 2.72]} color={new Color(0.917, 0.955, 1)} intensity={94} />
    <pointLight position={[4.38, 4.68, -4.55]} color={new Color(0.86, 0.94, 1)} intensity={50} />
  </>;
}

function Garden({ onReady }: { onReady: () => void }) {
  const { scene } = useGLTF(model);
  const { changeMode, playerPosition } = useExperience();
  const anisotropy = useThree(state => state.gl.capabilities.getMaxAnisotropy());
  const walkArea = useMemo(() => {
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.castShadow = object.receiveShadow = true;
      object.userData.cameraObstacle = /Wall|Pine_Bark/.test(object.name);
      // The two Blender sky fills have radii just over three metres.
      // Spread their near-field illumination across the canopy and path.
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!(material instanceof MeshStandardMaterial)) continue;
        for (const map of [material.map, material.normalMap, material.roughnessMap]) {
          if (map) map.anisotropy = anisotropy;
        }
        material.onBeforeCompile = shader => {
          const finiteFills = ShaderChunk.lights_pars_begin.replace(
            'getDistanceAttenuation( lightDistance, pointLight.distance',
            'getDistanceAttenuation( sqrt( lightDistance * lightDistance + 10.0 ), pointLight.distance'
          );
          shader.fragmentShader = shader.fragmentShader.replace('#include <lights_pars_begin>', finiteFills);
        };
      }
    });
    return makeWalkArea(scene);
  }, [scene, anisotropy]);
  const first = useRef(true);
  const forward = useMemo(() => new Vector3(), []);
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    changeMode('walk');
  }, [changeMode]);
  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
    if (first.current) {
      first.current = false;
      if (measure) {
        const ctx = gl.getContext();
        ctx.finish();
        const ext = ctx.getExtension('WEBGL_debug_renderer_info');
        window.__rojiFidelity = { readyMs: performance.now(),
          renderer: String(ctx.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? ctx.RENDERER)) };
      }
      gl.shadowMap.autoUpdate = false;
      onReady();
    }
    const probe = window.__rojiFidelity;
    if (probe) {
      const frame = { time: performance.now(), position: camera.position.toArray(), floor: playerPosition.current.y,
        direction: camera.getWorldDirection(forward).toArray(), calls: gl.info.render.calls, triangles: gl.info.render.triangles };
      probe.frame = frame;
      probe.samples?.push(frame);
    }
  }, 1);
  return <><primitive object={scene} /><Daylight /><Character walkArea={walkArea} /></>;
}

class GardenBoundary extends Component<{children: ReactNode}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  render() {
    return this.state.failed
      ? <p className="roji-status" role="alert"><span>The full-detail garden could not load. Check that WebGL is enabled and reload.</span></p>
      : this.props.children;
  }
}

export function FidelityPreview() {
  const [ready, setReady] = useState(false);
  const { changeMode } = useExperience();
  const onReady = useCallback(() => setReady(true), []);
  return <main className={'roji-preview' + (query.has('clean') ? ' roji-clean' : '')} data-roji-ready={ready}>
    <GardenBoundary>
      <Canvas dpr={1} shadows camera={{ position: [...referenceEye], fov: referenceFov, near: 0.04, far: 120 }}
        gl={{antialias: true, powerPreference: 'high-performance'}}
        onCreated={({ gl, camera }) => {
          gl.toneMapping = NeutralToneMapping;
          gl.toneMappingExposure = 1.0;
          camera.lookAt(...referenceTarget);
        }}
        fallback={<p className="roji-status" role="alert"><span>This preview requires WebGL.</span></p>}>
        <Suspense fallback={null}><Garden onReady={onReady} /></Suspense>
      </Canvas>
      {!ready && <p className="roji-status" role="status"><span>Opening the full-detail garden…</span></p>}
    </GardenBoundary>
    <header className="roji-panel">
      <h1>Konnichian roji · High fidelity</h1>
      <div className="roji-actions"><button type="button" disabled={!ready} onClick={() => changeMode('walk')}>Reset view</button></div>
    </header>
    {ready && <><TouchControls />
      <p className="roji-guide"><span className="roji-key-hint">Click to look around · WASD or arrows to walk · Esc to release</span>
        <span className="roji-touch-hint">Drag to look · Use the arrows to walk</span></p></>}
  </main>;
}
