import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Euler, MathUtils, Object3D, Raycaster, Vector2, Vector3 } from 'three';
import { useExperience } from '../experience/useExperience';
import { floorHeight, isBlocked, views, type ObjectId } from '../experience/config';

export function Character() {
  const experience = useExperience();
  const { mode, destination, viewRevision, blockedUI, sensitivity } = experience;
  const { camera, gl } = useThree();
  const latest = useRef(experience);
  useEffect(() => {
    latest.current = experience;
  });
  const rotation = useRef(new Euler(0, 0, 0, 'YXZ'));
  const keys = useRef(new Set<string>());
  const jump = useRef({ height: 0, velocity: 0 });
  const dragging = useRef({ active: false, x: 0, y: 0, id: -1 });
  const direction = useMemo(() => new Vector3(), []);
  const raycaster = useMemo(() => new Raycaster(undefined, undefined, 0.05, 4.5), []);
  const center = useMemo(() => new Vector2(0, 0), []);
  const nextRay = useRef(0);
  const up = useMemo(() => new Vector3(0, 1, 0), []);

  useEffect(() => {
    if (mode !== 'walk') return;
    const view = views[destination];
    camera.position.set(...view.spawn);
    camera.lookAt(view.target[0], camera.position.y, view.target[2]);
    rotation.current.setFromQuaternion(camera.quaternion, 'YXZ');
    latest.current.playerPosition.current = { x: camera.position.x, z: camera.position.z };
    jump.current = { height: 0, velocity: 0 };
  }, [camera, destination, viewRevision, mode]);

  useEffect(() => {
    if (mode !== 'walk' || blockedUI) {
      keys.current.clear();
      return;
    }
    const canvas = gl.domElement;
    function clear() {
      keys.current.clear();
      latest.current.movement.current = { x: 0, z: 0 };
      dragging.current.active = false;
    }
    function look(dx: number, dy: number) {
      // Pointer displacement is already relative; multiplying by event timing causes erratic sensitivity.
      rotation.current.y -= dx * sensitivity;
      rotation.current.x = MathUtils.clamp(rotation.current.x - dy * sensitivity, -1.45, 1.45);
      camera.quaternion.setFromEuler(rotation.current);
    }
    function mouseMove(event: MouseEvent) {
      if (document.pointerLockElement === canvas) look(event.movementX, event.movementY);
    }
    function pointerDown(event: PointerEvent) {
      if (event.button !== 0) return;
      canvas.tabIndex = 0;
      canvas.focus({ preventScroll: true });
      if (event.pointerType === 'mouse' && canvas.requestPointerLock) {
        try {
          const request = canvas.requestPointerLock();
          if (request) void request.catch(() => {});
        } catch {
          /* Drag-look remains available. */
        }
      }
      dragging.current = { active: true, x: event.clientX, y: event.clientY, id: event.pointerId };
      canvas.setPointerCapture(event.pointerId);
    }
    function pointerMove(event: PointerEvent) {
      const drag = dragging.current;
      if (!drag.active || drag.id !== event.pointerId || document.pointerLockElement === canvas)
        return;
      look(event.clientX - drag.x, event.clientY - drag.y);
      drag.x = event.clientX;
      drag.y = event.clientY;
    }
    function pointerUp() {
      dragging.current.active = false;
    }
    function locked() {
      latest.current.setLocked(document.pointerLockElement === canvas);
      clear();
    }
    function keyDown(event: KeyboardEvent) {
      if (
        (event.target as HTMLElement).closest('input, textarea, select, button, [contenteditable]')
      )
        return;
      if (document.pointerLockElement !== canvas && !dragging.current.active) return;
      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Space',
          'ShiftLeft',
          'ShiftRight',
          'KeyE',
        ].includes(event.code)
      ) {
        event.preventDefault();
        keys.current.add(event.code);
      }
      if (event.code === 'Space' && !event.repeat && jump.current.height === 0)
        jump.current.velocity = 4.2;
      if (event.code === 'KeyE' && !event.repeat && latest.current.hovered)
        latest.current.interact(latest.current.hovered);
    }
    function keyUp(event: KeyboardEvent) {
      keys.current.delete(event.code);
    }
    document.addEventListener('mousemove', mouseMove);
    document.addEventListener('pointerlockchange', locked);
    document.addEventListener('keydown', keyDown);
    document.addEventListener('keyup', keyUp);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    canvas.addEventListener('pointerup', pointerUp);
    canvas.addEventListener('pointercancel', pointerUp);
    return () => {
      clear();
      document.removeEventListener('mousemove', mouseMove);
      document.removeEventListener('pointerlockchange', locked);
      document.removeEventListener('keydown', keyDown);
      document.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', pointerUp);
      canvas.removeEventListener('pointercancel', pointerUp);
      latest.current.setLocked(false);
    };
  }, [mode, blockedUI, sensitivity, camera, gl]);

  useFrame(({ camera, scene, clock }, rawDelta) => {
    if (mode !== 'walk' || blockedUI || document.hidden) return;
    const dt = Math.min(rawDelta, 0.05),
      held = keys.current,
      state = latest.current;
    const x =
      Number(held.has('KeyD') || held.has('ArrowRight')) -
      Number(held.has('KeyA') || held.has('ArrowLeft')) +
      state.movement.current.x;
    const z =
      Number(held.has('KeyS') || held.has('ArrowDown')) -
      Number(held.has('KeyW') || held.has('ArrowUp')) +
      state.movement.current.z;
    direction.set(x, 0, z);
    if (direction.lengthSq() > 1) direction.normalize();
    direction
      .applyAxisAngle(up, rotation.current.y)
      .multiplyScalar((held.has('ShiftLeft') || held.has('ShiftRight') ? 5 : 2.7) * dt);
    if (!isBlocked(camera.position.x + direction.x, camera.position.z, state.doorsOpen))
      camera.position.x += direction.x;
    if (!isBlocked(camera.position.x, camera.position.z + direction.z, state.doorsOpen))
      camera.position.z += direction.z;
    const air = jump.current;
    if (air.height > 0 || air.velocity > 0) {
      air.velocity -= 9.8 * dt;
      air.height = Math.max(0, air.height + air.velocity * dt);
      if (!air.height) air.velocity = 0;
    }
    camera.position.y = floorHeight(camera.position.x, camera.position.z) + 1.7 + air.height;
    state.playerPosition.current.x = camera.position.x;
    state.playerPosition.current.z = camera.position.z;
    if (clock.elapsedTime > nextRay.current) {
      nextRay.current = clock.elapsedTime + 0.12;
      raycaster.setFromCamera(center, camera);
      const hit = raycaster.intersectObjects(scene.children, true)[0];
      let object: Object3D | null = hit?.object ?? null,
        id: ObjectId | null = null;
      while (object) {
        if (object.userData.interactiveId) {
          id = object.userData.interactiveId as ObjectId;
          break;
        }
        object = object.parent;
      }
      if (id !== state.hovered) state.setHovered(id);
    }
  });
  return null;
}
