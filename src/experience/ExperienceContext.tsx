import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { disposeAudio, enableSound, ringBell } from './audio';
import type { Destination, ObjectId } from './config';
function useExperienceState() {
  const [mode, setMode] = useState<'orbit' | 'walk'>('orbit');
  const [destination, setDestination] = useState<Destination>('garden');
  const [viewRevision, setViewRevision] = useState(0);
  const [night, setNight] = useState(false),
    [sound, setSound] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [interactionNotice, setInteractionNotice] = useState('');
  const [doorsOpen, setDoorsOpen] = useState(true);
  const [bellCount, setBellCount] = useState(0),
    [feedCount, setFeedCount] = useState(0);
  const [activeObject, setActiveObject] = useState<ObjectId | null>(null);
  const [hovered, setHovered] = useState<ObjectId | null>(null);
  const [meditating, setMeditating] = useState(false);
  const [sensitivity, setSensitivity] = useState(0.002);
  const [showBoundary, setShowBoundary] = useState(false),
    [showHelp, setShowHelp] = useState(false);
  const [quality, setQuality] = useState<'balanced' | 'high'>('balanced');
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [locked, setLocked] = useState(false);
  const movement = useRef({ x: 0, z: 0 });
  const playerPosition = useRef({ x: 0, z: 19 });
  const soundBusy = useRef(false);
  useEffect(() => () => disposeAudio(), []);
  const releasePointer = () => {
    if (document.pointerLockElement) document.exitPointerLock();
  };
  function goTo(view: Destination) {
    releasePointer();
    setDestination(view);
    setViewRevision((n) => n + 1);
    setActiveObject(null);
    setMeditating(false);
    setHovered(null);
    setInteractionNotice('');
    movement.current = { x: 0, z: 0 };
    if (view === 'dojo') setDoorsOpen(true);
  }
  function changeMode(value: 'orbit' | 'walk') {
    releasePointer();
    setMode(value);
    goTo(destination);
  }
  function interact(id: ObjectId) {
    if (id === 'doors') {
      const player = playerPosition.current;
      if (
        doorsOpen &&
        mode === 'walk' &&
        Math.abs(player.x) < 2.3 &&
        Math.abs(player.z - 5.1) < 0.65
      ) {
        setInteractionNotice('Step away from the doorway before closing the doors.');
        return;
      }
      setInteractionNotice('');
      setDoorsOpen((v) => !v);
      return;
    }
    if (id === 'bell') {
      setBellCount((n) => n + 1);
      ringBell();
      return;
    }
    if (id === 'koi') {
      setFeedCount((n) => n + 1);
      return;
    }
    releasePointer();
    if (id === 'cushion') {
      setMode('orbit');
      setDestination('dojo');
      setViewRevision((n) => n + 1);
      setMeditating(true);
    }
    setActiveObject(id);
  }
  async function toggleSound() {
    if (soundBusy.current) return;
    soundBusy.current = true;
    try {
      await enableSound(!sound);
      setSound(!sound);
      setAudioError('');
    } catch {
      setAudioError('Sound could not start. Try the sound button again.');
    } finally {
      soundBusy.current = false;
    }
  }
  const blockedUI = showHelp || activeObject !== null || meditating;
  return {
    mode,
    changeMode,
    destination,
    goTo,
    viewRevision,
    night,
    setNight,
    sound,
    toggleSound,
    audioError,
    doorsOpen,
    bellCount,
    feedCount,
    activeObject,
    setActiveObject,
    hovered,
    setHovered,
    meditating,
    setMeditating,
    sensitivity,
    setSensitivity,
    showBoundary,
    setShowBoundary,
    showHelp,
    setShowHelp,
    quality,
    setQuality,
    reducedMotion,
    setReducedMotion,
    locked,
    setLocked,
    movement,
    playerPosition,
    interactionNotice,
    interact,
    blockedUI,
    releasePointer,
  };
}
const ExperienceContext = createContext<ReturnType<typeof useExperienceState> | null>(null);
export function ExperienceProvider({ children }: { children: ReactNode }) {
  const value = useExperienceState();
  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}
export function useExperience() {
  const context = useContext(ExperienceContext);
  if (!context) throw new Error('ExperienceProvider is required.');
  return context;
}
