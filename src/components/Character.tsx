import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Euler, MathUtils, Object3D, Raycaster, Vector2, Vector3 } from 'three';
import { useExperience } from '../experience/useExperience';
import { journey } from '../experience/journey';
import { VisitorAvatar } from './VisitorAvatar';
import { floorHeight, isBlocked, views, type ObjectId } from '../experience/config';

export interface CharacterWalkArea {
  spawn: readonly [number, number, number];
  target: readonly [number, number, number];
  eyeHeight: (x: number, z: number) => number;
  floorHeight: (x: number, z: number) => number;
  isBlocked: (x: number, z: number) => boolean;
}

export function Character({ walkArea }: { walkArea?: CharacterWalkArea } = {}) {
  const experience = useExperience();
  const { mode, destination, viewRevision, blockedUI, sensitivity, tourStep } = experience;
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
  const raycaster = useRef(new Raycaster(undefined, undefined, 0.05, 4.5));
  const center = useMemo(() => new Vector2(0, 0), []);
  const nextRay = useRef(0);
  const tourWaypoint = useRef(0);
  const cameraRay = useRef(new Raycaster());
  const target = useMemo(() => new Vector3(), []);
  const desired = useMemo(() => new Vector3(), []);
  const back = useMemo(() => new Vector3(), []);
  useEffect(() => { tourWaypoint.current = 0; }, [tourStep]);
  const up = useMemo(() => new Vector3(0, 1, 0), []);
  const sampleFloor = walkArea?.floorHeight ?? floorHeight;

  useEffect(() => {
    if (mode !== 'walk') return;
    const view = views[destination];
    camera.position.set(...(walkArea?.spawn ?? view.spawn));
    if (walkArea) camera.lookAt(...walkArea.target);
    else camera.lookAt(view.target[0], camera.position.y, view.target[2]);
    rotation.current.setFromQuaternion(camera.quaternion, 'YXZ');
    latest.current.playerPosition.current = { x: camera.position.x, y: sampleFloor(camera.position.x, camera.position.z), z: camera.position.z, yaw: rotation.current.y + Math.PI, speed: 0 };
    jump.current = { height: 0, velocity: 0 };
  }, [camera, destination, viewRevision, mode, sampleFloor, walkArea]);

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
      try {
        if (document.pointerLockElement !== canvas) canvas.setPointerCapture(event.pointerId);
      } catch (error) {
        // Pointer lock can arrive between the check and the capture request.
        if (!(error instanceof DOMException && error.name === 'InvalidStateError')) throw error;
      }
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
          'KeyV',
          'KeyP',
        ].includes(event.code)
      ) {
        event.preventDefault();
        keys.current.add(event.code);
      }
      if (event.code === 'KeyV' && !event.repeat) latest.current.changePerspective();
      if (event.code === 'KeyP' && !event.repeat) latest.current.setTourPaused(v => !v);
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) latest.current.stopTour();
      if (event.code === 'Space' && !event.repeat && jump.current.height === 0)
        jump.current.velocity = 4.2;
      if (event.code === 'KeyE' && !event.repeat && latest.current.hovered)
        latest.current.interact(latest.current.hovered, latest.current.interactionPoint.current);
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
    const dt = Math.min(rawDelta, 0.05), held = keys.current, state = latest.current;
    const player = state.playerPosition.current;
    const beforeX = player.x, beforeZ = player.z;
    const x = Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft')) + state.movement.current.x;
    const z = Number(held.has('KeyS') || held.has('ArrowDown')) - Number(held.has('KeyW') || held.has('ArrowUp')) + state.movement.current.z;
    if ((x || z) && state.tourStep >= 0) state.stopTour();
    direction.set(x, 0, z);
    if (direction.lengthSq() > 1) direction.normalize();
    direction.applyAxisAngle(up, rotation.current.y).multiplyScalar((held.has('ShiftLeft') || held.has('ShiftRight') ? 5 : 2.7) * dt);
    if (state.tourStep >= 0) {
      direction.set(0, 0, 0);
      const stop = journey[state.tourStep];
      const goal = stop.path[tourWaypoint.current];
      if (!state.tourPaused && !state.tourArrived && goal) {
        direction.set(goal[0] - player.x, 0, goal[1] - player.z);
        const distance = direction.length();
        if (distance < 0.08) {
          tourWaypoint.current++;
          if (tourWaypoint.current >= stop.path.length) { state.setTourArrived(true); state.releasePointer(); }
        }
        if (distance > 0) direction.multiplyScalar(Math.min(distance, dt * 1.65) / distance);
      }
      if (!state.tourPaused) {
        const lookX = state.tourArrived ? stop.look[0] - player.x : direction.x;
        const lookZ = state.tourArrived ? stop.look[1] - player.z : direction.z;
        if (Math.hypot(lookX, lookZ) > 0.001) {
          const yaw = Math.atan2(-lookX, -lookZ);
          rotation.current.y += Math.atan2(Math.sin(yaw - rotation.current.y), Math.cos(yaw - rotation.current.y)) * (state.reducedMotion ? 1 : 1 - Math.exp(-dt * 3));
          rotation.current.x = MathUtils.damp(rotation.current.x, state.tourArrived && state.tourStep >= 2 ? -0.28 : -0.06, 3, dt);
        }
      }
    }
    const blocked = walkArea?.isBlocked ?? isBlocked;
    if (!blocked(player.x + direction.x, player.z, state.doorsOpen)) player.x += direction.x;
    if (!blocked(player.x, player.z + direction.z, state.doorsOpen)) player.z += direction.z;
    player.speed = Math.hypot(player.x - beforeX, player.z - beforeZ) / Math.max(dt, 0.001);
    if (player.speed > 0.02) player.yaw = Math.atan2(player.x - beforeX, player.z - beforeZ);
    const eyeHeight = walkArea?.eyeHeight(player.x, player.z) ?? 1.7;
    const air = jump.current;
    if (walkArea && eyeHeight < walkArea.eyeHeight(walkArea.spawn[0], walkArea.spawn[2]) - 0.1) {
      air.height = 0;
      air.velocity = 0;
    }
    if (air.height > 0 || air.velocity > 0) {
      air.velocity -= 9.8 * dt;
      air.height = Math.max(0, air.height + air.velocity * dt);
      if (!air.height) air.velocity = 0;
    }
    player.y = sampleFloor(player.x, player.z) + air.height;
    camera.quaternion.setFromEuler(rotation.current);
    if (state.perspective === 'first') camera.position.set(player.x, player.y + eyeHeight, player.z);
    else {
      target.set(player.x, player.y + 1.35, player.z);
      back.set(0, 0.35, 4.3).applyEuler(rotation.current);
      desired.copy(target).add(back);
      desired.setY(Math.max(sampleFloor(desired.x, desired.z) + 0.25, desired.y));
      // Pull the follow camera forward before it can pass through the dojo or bridge.
      const obstacles: Object3D[] = [];
      scene.traverse(object => { if (object.userData.cameraObstacle) obstacles.push(object); });
      back.copy(desired).sub(target);
      cameraRay.current.set(target, back.clone().normalize());
      cameraRay.current.far = back.length();
      const obstacle = cameraRay.current.intersectObjects(obstacles, true)[0];
      if (obstacle) desired.copy(target).addScaledVector(back.normalize(), Math.max(0.15, obstacle.distance - 0.22));
      camera.position.copy(desired);
      camera.lookAt(target);
    }
    if (!walkArea && clock.elapsedTime > nextRay.current) {
      nextRay.current = clock.elapsedTime + 0.12;
      raycaster.current.far = state.perspective === 'third' ? 9 : 4.5;
      raycaster.current.setFromCamera(center, camera);
      const hit = raycaster.current.intersectObjects(scene.children, true).find(hit => {
        let object: Object3D | null = hit.object;
        while (object) { if (object.userData.avatar) return false; object = object.parent; }
        return true;
      });
      let object: Object3D | null = hit?.object ?? null, id: ObjectId | null = null;
      while (object) {
        if (object.userData.interactiveId) { id = object.userData.interactiveId as ObjectId; break; }
        object = object.parent;
      }
      if (hit && Math.hypot(hit.point.x - player.x, hit.point.z - player.z) > 4.5) id = null;
      state.interactionPoint.current = id && hit ? { x: hit.point.x, z: hit.point.z } : undefined;
      if (id !== state.hovered) state.setHovered(id);
    }
  });
  return <VisitorAvatar />;
}
