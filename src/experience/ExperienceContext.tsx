import { useEffect, useRef, useState, type ReactNode } from 'react';
import { disposeAudio, enableSound, ringBell, slideDoors, pourTeaSound } from './audio';
import { RETREAT, type Destination, type ObjectId } from './config';
import { feedingSpot, TEA_DURATION, type Feed } from './rituals';
import { journey } from './journey';
import { ExperienceContext } from './useExperience';
function useExperienceState() {
  const [mode, setMode] = useState<'orbit' | 'walk'>('orbit');
  const [perspective, setPerspective] = useState<'first' | 'third'>('first');
  const [themeVolume, setThemeVolume] = useState(0.35);
  const [fluteVolume, setFluteVolume] = useState(0.65);
  const [tourStep, setTourStep] = useState(-1);
  const [tourPaused, setTourPaused] = useState(false);
  const [tourArrived, setTourArrived] = useState(false);
  const [seat, setSeat] = useState<{ x: number; z: number; yaw: number; kind: 'bench' | 'cushion' } | null>(null);
  const [destination, setDestination] = useState<Destination>('garden');
  const [viewRevision, setViewRevision] = useState(0);
  const [night, setNight] = useState(false),
    [sound, setSound] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [interactionNotice, setInteractionNotice] = useState('');
  const [doorsOpen, setDoorsOpen] = useState(true);
  const [bellCount, setBellCount] = useState(0),
    [feedCount, setFeedCount] = useState(0);
  const [feed, setFeed] = useState<Feed | null>(null);
  const feedSerial = useRef(0);
  const [teaCount, setTeaCount] = useState(0);
  const teaUntil = useRef(0);
  const [activeObject, setActiveObject] = useState<ObjectId | null>(null);
  const [bonsaiTurn, setBonsaiTurn] = useState(0);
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
  const interactionPoint = useRef<{ x: number; z: number } | undefined>(undefined);
  const movement = useRef({ x: 0, z: 0 });
  const playerPosition = useRef({ x: 0, y: 0, z: 19, yaw: Math.PI, speed: 0 });
  const soundBusy = useRef(false);
  useEffect(() => () => disposeAudio(), []);
  useEffect(() => {
    if (!interactionNotice) return;
    const timer = window.setTimeout(() => setInteractionNotice(''), 6000);
    return () => window.clearTimeout(timer);
  }, [interactionNotice]);
  const releasePointer = () => {
    if (document.pointerLockElement) document.exitPointerLock();
  };
  function goTo(view: Destination) {
    releasePointer();
    setDestination(view);
    setTourStep(-1);
    setSeat(null);
    setViewRevision((n) => n + 1);
    setActiveObject(null);
    setMeditating(false);
    setHovered(null);
    setInteractionNotice('');
    movement.current = { x: 0, z: 0 };
    if (view === 'dojo' && !doorsOpen) { setDoorsOpen(true); slideDoors(true); }
  }
  function changeMode(value: 'orbit' | 'walk') {
    releasePointer();
    setMode(value);
    goTo(destination);
  }
  function changePerspective() {
    setPerspective(v => v === 'first' ? 'third' : 'first');
  }
  function startTour() {
    goTo('garden');
    setMode('walk');
    setTourStep(0); setTourPaused(false); setTourArrived(false);
    if (!doorsOpen) { setDoorsOpen(true); slideDoors(true); }
  }
  function advanceTour() {
    if (tourStep >= journey.length - 1) { setTourStep(-1); return; }
    const next = tourStep + 1;
    setTourStep(next); setTourPaused(false); setTourArrived(false);
    // Camera and player stay at their current position as the next path starts.
    if (!doorsOpen) { setDoorsOpen(true); slideDoors(true); }
  }
  function stopTour() { setTourStep(-1); setTourPaused(false); setTourArrived(false); }
  function standUp() { setMeditating(false); setSeat(null); setActiveObject(null); }
  function interact(id: ObjectId, point?: { x: number; z: number }) {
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
      slideDoors(!doorsOpen);
      setInteractionNotice(doorsOpen ? 'The shoji doors slide closed.' : 'The shoji doors slide open.');
      return;
    }
    if (id === 'bell') {
      setBellCount((n) => n + 1);
      ringBell();
      setInteractionNotice(sound ? 'The bell rings across the garden.' : 'The bell sways. Enable sound to hear it.');
      return;
    }
    if (id === 'koi') {
      const serial = ++feedSerial.current;
      setFeedCount(serial);
      setFeed({ serial, at: performance.now() / 1000, ...feedingSpot(serial, point) });
      setInteractionNotice(`Food drop ${serial}. Watch the gold flecks — you can feed again anytime.`);
      return;
    }
    if (id === 'tea') {
      const now = performance.now() / 1000;
      if (now < teaUntil.current) {
        setInteractionNotice('The tea is pouring. Give the pot a moment to settle.'); return;
      }
      teaUntil.current = now + TEA_DURATION;
      setTeaCount(n => n + 1);
      pourTeaSound();
      setInteractionNotice('A warm cup is pouring. Choose a bench to sit beside the tea.');
      return;
    }
    releasePointer();
    if (id === 'cushion' || id === 'bench') {
      stopTour();
      const west = id === 'bench' && point && point.x < RETREAT.x - 1.7;
      setSeat(id === 'bench'
        ? { x: west ? RETREAT.x - 2.68 : RETREAT.x, z: west ? RETREAT.z : RETREAT.z + 2.68, yaw: west ? Math.PI / 2 : Math.PI, kind: 'bench' }
        : { x: point && point.x > 0 ? 2.3 : -2.3, z: point && point.z < -0.3 ? -1.8 : 1.2, yaw: Math.PI, kind: 'cushion' });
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
    perspective, changePerspective,
    themeVolume, setThemeVolume, fluteVolume, setFluteVolume,
    feed, teaCount, seat, standUp,
    tourStep, tourPaused, setTourPaused, tourArrived, setTourArrived, startTour, advanceTour, stopTour,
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
    bonsaiTurn,
    setBonsaiTurn,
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
    interactionPoint,
    interactionNotice,
    interact,
    blockedUI,
    releasePointer,
  };
}
export type ExperienceState = ReturnType<typeof useExperienceState>;
export function ExperienceProvider({ children }: { children: ReactNode }) {
  const value = useExperienceState();
  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}
