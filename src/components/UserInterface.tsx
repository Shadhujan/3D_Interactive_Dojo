import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Coffee,
  PersonStanding,
  ChevronRight,
  Compass,
  DoorOpen,
  Footprints,
  HelpCircle,
  Leaf,
  Moon,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import { useExperience } from '../experience/useExperience';
import { objectInfo, views, type Destination, type ObjectId } from '../experience/config';
import { journey } from '../experience/journey';
import { BonsaiPreview } from './scene/exterior/Bonsai';

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = dialog.current;
    node?.showModal();
    const cancel = (event: Event) => {
      event.preventDefault();
      closeRef.current();
    };
    node?.addEventListener('cancel', cancel);
    return () => {
      node?.removeEventListener('cancel', cancel);
      node?.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog ref={dialog} className="panel" aria-labelledby="panel-title">
      <button className="icon-button panel-close" aria-label="Close panel" onClick={onClose}>
        <X size={20} />
      </button>
      <p className="eyebrow">A LITTLE DISCOVERY</p>
      <h2 id="panel-title">{title}</h2>
      {children}
    </dialog>
  );
}
export function TouchControls() {
  const { movement, hovered, interact, blockedUI, interactionPoint } = useExperience();
  useEffect(() => {
    const clear = () => {
      movement.current = { x: 0, z: 0 };
    };
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      clear();
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
    };
  }, [movement]);
  if (blockedUI) return null;
  return (
    <div className="touch-controls">
      <div className="direction-pad">
        {[
          { x: 0, z: -1, name: 'Move forward', Icon: ArrowUp },
          { x: -1, z: 0, name: 'Move left', Icon: ArrowLeft },
          { x: 0, z: 1, name: 'Move backward', Icon: ArrowDown },
          { x: 1, z: 0, name: 'Move right', Icon: ArrowRight },
        ].map(({ x, z, name, Icon }) => (
          <button
            key={name}
            aria-label={name}
            style={{ gridArea: z === -1 ? 'up' : x === -1 ? 'left' : z === 1 ? 'down' : 'right' }}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              movement.current = { x, z };
            }}
            onPointerUp={() => {
              movement.current = { x: 0, z: 0 };
            }}
            onPointerCancel={() => {
              movement.current = { x: 0, z: 0 };
            }}
            onLostPointerCapture={() => {
              movement.current = { x: 0, z: 0 };
            }}
          >
            <Icon size={20} />
          </button>
        ))}
      </div>
      {hovered && (
        <button className="touch-interact" onClick={() => interact(hovered, interactionPoint.current)}>
          {objectInfo[hovered].label}
        </button>
      )}
    </div>
  );
}
function BreathingSession() {
  const [breath, setBreath] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setBreath((n) => (n + 1) % 8), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="breathing-session">
      <div className={'breathing-orb ' + (breath < 4 ? 'inhale' : '')} />
      <span aria-live="polite">{breath < 4 ? 'Breathe in' : 'Breathe out'}</span>
      <small>At your own pace.</small>
    </div>
  );
}

export function UserInterface() {
  const state = useExperience();
  const {
    mode,
    night,
    sound,
    hovered,
    locked,
    activeObject,
    meditating,
    showHelp,
    doorsOpen,
    reducedMotion,
  } = state;
  const tour = state.tourStep >= 0 ? journey[state.tourStep] : null;
  const destination = tour?.destination ?? state.destination;
  const close = () => {
    state.setActiveObject(null);
    state.standUp();
    state.setShowHelp(false);
  };
  const actions: Record<Destination, { id: ObjectId; text: string; Icon: typeof Bell }[]> = {
    garden: [
      { id: 'bell', text: 'Ring the bell', Icon: Bell },
      { id: 'bonsai', text: 'Inspect the bonsai', Icon: Leaf },
      { id: 'doors', text: doorsOpen ? 'Close doors' : 'Open doors', Icon: DoorOpen },
    ],
    dojo: [
      { id: 'scroll', text: 'Read the scroll', Icon: Leaf },
      { id: 'cushion', text: 'Take a breath', Icon: Compass },
      { id: 'doors', text: doorsOpen ? 'Close doors' : 'Open doors', Icon: DoorOpen },
    ],
    pond: [{ id: 'koi', text: 'Feed the koi', Icon: Waves }],
    bamboo: [],
    retreat: [{ id: 'tea', text: 'Pour tea', Icon: Coffee }, { id: 'bench', text: 'Sit and breathe', Icon: Leaf }],
  };
  return (
    <div className={'hud ' + (locked ? 'is-locked ' : '') + (reducedMotion ? 'reduce-motion ' : '') + (meditating ? 'is-resting' : '')}>
      <header className="topbar">
        <button
          className="brand"
          onClick={() => {
            state.changeMode('orbit');
            state.goTo('garden');
          }}
          aria-label="Return to the garden overview"
        >
          <span className="brand-seal" aria-hidden="true">
            道
          </span>
          <span>
            DOJO<small>INTERACTIVE GARDEN</small>
          </span>
        </button>
        <div className="toolbar">
          <button
            className="icon-button"
            aria-label={night ? 'Switch to daylight' : 'Switch to night'}
            aria-pressed={night}
            title={night ? 'Daylight' : 'Night'}
            onClick={() => state.setNight(!night)}
          >
            {night ? <Moon size={19} /> : <Sun size={19} />}
          </button>
          <button
            className="icon-button"
            aria-label={sound ? 'Mute ambient sound' : 'Enable ambient sound'}
            aria-pressed={sound}
            title={sound ? 'Sound on' : 'Sound off'}
            onClick={() => void state.toggleSound()}
          >
            {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>
          <button
            className="icon-button"
            aria-label="Open controls and settings"
            title="Controls and settings"
            onClick={() => {
              state.releasePointer();
              state.setShowHelp(true);
            }}
          >
            <HelpCircle size={19} />
          </button>
        </div>
      </header>
      <section className="scene-caption" aria-live="polite">
        <p className="eyebrow">{night ? 'AFTER THE SUN SETS' : 'A MOMENT, UNHURRIED'}</p>
        <h1>{tour?.title ?? views[destination].title}</h1>
        <p className="caption-copy">{tour?.text ?? views[destination].subtitle}</p>
        <div className="scene-actions">
          {actions[destination].map(({ id, text, Icon }) => (
            <button key={id} onClick={() => state.interact(id)}>
              <Icon size={16} />
              {text}
            </button>
          ))}
          {!tour && destination === 'garden' && <button onClick={state.startTour}><Footprints size={16} />Guided walk</button>}
        </div>
        {tour && <div className="tour-controls">
          <small>Guided walk · {state.tourStep + 1} of {journey.length}</small>
          {state.tourArrived
            ? <button onClick={state.advanceTour}>{state.tourStep === journey.length - 1 ? 'Finish walk' : 'Continue'} <ChevronRight size={15} /></button>
            : <button onClick={() => state.setTourPaused(v => !v)}>{state.tourPaused ? 'Resume walk' : 'Pause walk'}</button>}
          <button onClick={state.stopTour}>Leave guide</button>
        </div>}
      </section>
      {mode === 'walk' && (
        <div className={'reticle ' + (hovered ? 'has-target' : '')} aria-hidden="true" />
      )}
      {hovered && !state.blockedUI && (
        <div className="interaction-hint">
          {mode === 'walk' ? <kbd>E</kbd> : <span className="hint-dot" />}
          {objectInfo[hovered].label}
        </div>
      )}
      <div className="activity-status" role="status">
        {state.audioError || state.interactionNotice}
      </div>
      <footer className="bottom-hud">
        <div className="navigation-row">
          <nav className="destinations" aria-label="Explore the garden">
            {(Object.keys(views) as Destination[]).map((key, i) => (
              <button
                key={key}
                aria-current={key === destination ? 'location' : undefined}
                onClick={() => state.goTo(key)}
              >
                <span className="view-number">0{i + 1}</span>
                <span>
                  {views[key].label}
                </span>
                {key === destination && <ChevronRight size={15} />}
              </button>
            ))}
          </nav>
          <div className="view-controls">
          {mode === 'walk' && <button className="mode-button perspective-button" onClick={state.changePerspective} title="Switch perspective (V)"><PersonStanding size={18} />{state.perspective === 'first' ? 'Third person' : 'First person'}</button>}
          <button
            className="mode-button"
            onClick={() => state.changeMode(mode === 'orbit' ? 'walk' : 'orbit')}
          >
            {mode === 'orbit' ? <Footprints size={18} /> : <Compass size={18} />}
            {mode === 'orbit' ? 'Walk inside' : 'Overview'}
          </button>
          </div>
        </div>
        <div className="help-line">
          <span>
            {mode === 'orbit'
              ? 'Drag to look around · Scroll or pinch to zoom · Select an object'
              : locked
                ? 'WASD move · Shift run · Space jump · E interact · V view · Esc release'
                : 'Click the garden to walk · On touch, drag to look and use the arrows'}
          </span>
          <button onClick={() => state.goTo(destination)} aria-label="Reset camera view">
            <RotateCcw size={14} />
            Reset view
          </button>
        </div>
      </footer>
      {mode === 'walk' && <TouchControls />}
      {showHelp && (
        <Modal title="Make yourself at home." onClose={close}>
          <p>
            Explore from above, or switch to walking and follow the path through the doors. You can
            use the destination buttons to visit each part of the garden.
          </p>
          <p>
            Enable sound, then approach the pink sakura tree for wind and rustling leaves, or the
            pond or stream for flowing water. A quiet theme plays across the garden, with flute phrases near the tea garden. Switch to night for the moon and stars.
          </p>
          <div className="control-list">
            <span>Look around</span>
            <strong>Drag / mouse</strong>
            <span>Walk</span>
            <strong>W A S D / arrows</strong>
            <span>Interact nearby</span>
            <strong>E / tap</strong>
            <span>Run / jump</span>
            <strong>Shift / Space</strong>
            <span>First / third person</span>
            <strong>V / view button</strong>
            <span>Pause guided walk</span>
            <strong>P / pause button</strong>
            <span>Release mouse</span>
            <strong>Esc</strong>
          </div>
          <p>Click the teapot to pour. Click a bench or cushion to sit. During the guided walk, use Continue at each stop; moving yourself leaves the guide.</p>
          <label className="setting-label" htmlFor="theme-volume">Garden theme · {Math.round(state.themeVolume * 100)}%</label>
          <input id="theme-volume" type="range" min="0" max="1" step="0.05" value={state.themeVolume} onChange={e => state.setThemeVolume(Number(e.target.value))} />
          <label className="setting-label" htmlFor="flute-volume">Tea garden flute · {Math.round(state.fluteVolume * 100)}%</label>
          <input id="flute-volume" type="range" min="0" max="1" step="0.05" value={state.fluteVolume} onChange={e => state.setFluteVolume(Number(e.target.value))} />
          {!sound && <p>Enable sound using the speaker button to hear these layers.</p>}
          <label className="setting-label" htmlFor="sensitivity">
            Mouse sensitivity
          </label>
          <input
            id="sensitivity"
            type="range"
            min="0.0005"
            max="0.006"
            step="0.0001"
            value={state.sensitivity}
            onChange={(e) => state.setSensitivity(Number(e.target.value))}
          />
          <label className="setting-label" htmlFor="quality">
            Graphics quality
          </label>
          <select
            id="quality"
            value={state.quality}
            onChange={(e) => state.setQuality(e.target.value as 'balanced' | 'high')}
          >
            <option value="balanced">Balanced — recommended</option>
            <option value="high">High — denser grass and sharper shadows</option>
          </select>
          <label className="checkbox-setting">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => state.setReducedMotion(e.target.checked)}
            />
            Reduce motion
          </label>
          <label className="checkbox-setting">
            <input
              type="checkbox"
              checked={state.showBoundary}
              onChange={(e) => state.setShowBoundary(e.target.checked)}
            />
            Show walking boundary
          </label>
        </Modal>
      )}
      {meditating && !showHelp && <RestSession />}
      {activeObject && !meditating && !showHelp && (
        <Modal title={objectInfo[activeObject].title} onClose={close}>
          {activeObject === 'bonsai' && <BonsaiPreview />}
          <p>{objectInfo[activeObject].body}</p>
          {activeObject === 'bonsai' && (
            <button
              className="primary-button"
              onClick={() => state.setBonsaiTurn((angle) => angle + Math.PI / 2)}
            >
              Turn the pot
              <RotateCcw size={16} />
            </button>
          )}
          {meditating && <BreathingSession />}
          <button className="primary-button" onClick={close}>
            {meditating ? 'Return to the garden' : 'Keep exploring'}
            <ChevronRight size={16} />
          </button>
        </Modal>
      )}
    </div>
  );
}

function RestSession() {
  const { standUp, seat } = useExperience();
  const button = useRef<HTMLButtonElement>(null);
  const close = useRef(standUp);
  useEffect(() => { close.current = standUp; });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    button.current?.focus();
    const escape = (event: KeyboardEvent) => { if (event.code === 'Escape') close.current(); };
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('keydown', escape); previous?.focus(); };
  }, []);
  return <section className="rest-panel" aria-label="Seated breathing session">
    <p className="eyebrow">{seat?.kind === 'bench' ? 'BESIDE THE TEA' : 'A MOMENT OF STILLNESS'}</p>
    <h2>Stay a little longer.</h2>
    <BreathingSession />
    <button ref={button} className="primary-button" onClick={standUp}>Stand up <ChevronRight size={16} /></button>
  </section>;
}
