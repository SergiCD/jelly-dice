'use client';

import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useSyncExternalStore,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ArrowUpRight, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  DICE_STYLES,
  getDiceStyle,
  type DiceStyleId,
} from '@/components/dice/dice-styles';
import {
  playDieImpactFeedback,
  playDieTapFeedback,
  playSettleFeedback,
  prepareFeedback,
  setFeedbackEnabled,
} from '@/components/dice/feedback';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import type { DiceCommand } from '@/components/dice/scene-config';

const DiceScene = lazy(() =>
  import('@/components/dice/dice-scene').then((module) => ({
    default: module.DiceScene,
  })),
);

const subscribeMounted = () => () => {};
const clientMounted = () => true;
const serverSnapshot = () => false;
const motionQuery = '(prefers-reduced-motion: reduce)';
const getMotionPreference = () => window.matchMedia(motionQuery).matches;
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

class SceneBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? (
      <div className="scene-message">
        <p>The 3D scene couldn&apos;t start.</p>
        <p>Check WebGL / hardware acceleration, then reload to try again.</p>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function Home() {
  const [diceCount, setDiceCount] = useState(1);
  const [command, setCommand] = useState<DiceCommand>({ id: 0, kind: 'reset' });
  const [values, setValues] = useState<number[] | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [jellyStyle, setJellyStyle] = useState<DiceStyleId>('jelly');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    getMotionPreference,
    serverSnapshot,
  );
  const mounted = useSyncExternalStore(
    subscribeMounted,
    clientMounted,
    serverSnapshot,
  );
  const rolling = useRef(false);
  const preset = getDiceStyle(jellyStyle);

  const roll = () => {
    if (!ready || rolling.current) return;
    prepareFeedback();
    rolling.current = true;
    setValues(null);
    setIsRolling(true);
    setCommand((previous) => ({ id: previous.id + 1, kind: 'roll' }));
  };
  const reset = () => {
    rolling.current = false;
    setIsRolling(false);
    setValues(null);
    setCommand((previous) => ({ id: previous.id + 1, kind: 'reset' }));
  };
  const selectDiceCount = (count: number) => {
    if (count === diceCount || rolling.current) return;
    setDiceCount(count);
    reset();
  };
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);
  const onSettled = useCallback(
    (next: number[]) => {
      if (!rolling.current) return;
      rolling.current = false;
      setValues(next);
      setIsRolling(false);
      playSettleFeedback(
        next.reduce((sum, value) => sum + value, 0),
        jellyStyle,
      );
    },
    [jellyStyle],
  );
  const onDieImpact = useCallback(
    (speed: number) => playDieImpactFeedback(jellyStyle, speed),
    [jellyStyle],
  );
  const onDieTap = useCallback(
    () => playDieTapFeedback(jellyStyle),
    [jellyStyle],
  );

  return (
    <main className="experiment">
      <header className="experiment-header">
        <Link className="wordmark" href="/" aria-label="jelly. home">
          jelly<span>.</span>
        </Link>
        <p className="eyebrow descriptor">
          An experiment in matter &amp; chance
        </p>
        <Button
          variant="ghost"
          size="icon"
          className="sound-toggle"
          aria-label={muted ? 'Turn sound on' : 'Mute sound'}
          aria-pressed={!muted}
          onClick={() => {
            setMuted(!muted);
            setFeedbackEnabled(muted);
            if (muted) prepareFeedback();
          }}
        >
          {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </Button>
      </header>

      <section className="experiment-hero">
        <h1>
          Chance has
          <br />
          <span>texture.</span>
        </h1>
        <p>Pick your material. Give physics a push.</p>
      </section>

      <section className="experiment-stage" aria-label="Interactive dice tray">
        {mounted && (
          <SceneBoundary onFailure={onFailure}>
            <Suspense fallback={null}>
              <DiceScene
                diceCount={diceCount}
                jellyStyle={jellyStyle}
                command={command}
                reducedMotion={reducedMotion}
                onReady={onReady}
                onDieImpact={onDieImpact}
                onDieTap={onDieTap}
                onSettled={onSettled}
              />
            </Suspense>
          </SceneBoundary>
        )}
        {!ready && !failed && (
          <output className="loading-note">Preparing the experiment…</output>
        )}
      </section>

      <footer className="experiment-footer">
        <div className="material-note" aria-live="polite">
          <p className="material-name">
            {preset.name}
            <span> / 0{DICE_STYLES.indexOf(preset) + 1}</span>
          </p>
          <p>{preset.tagline}</p>
        </div>
        <output className="luck-report" aria-live="polite" aria-atomic="true">
          <span className="eyebrow">
            {isRolling
              ? 'Chaos in motion'
              : values
                ? 'Luck served'
                : 'Luck report'}
          </span>
          <span
            className={
              values ? 'result-chip--settled report-values' : 'report-values'
            }
            key={values?.join('-') ?? 'pending'}
          >
            <span
              aria-label={
                values ? 'Dice: ' + values.join(', ') : 'No result yet'
              }
            >
              {values
                ? values.join(' · ')
                : Array(diceCount).fill('—').join(' ')}
            </span>
            <span className="report-total">
              TOTAL{' '}
              <strong>
                {values ? values.reduce((a, b) => a + b, 0) : '—'}
              </strong>
            </span>
          </span>
        </output>
        <div className="experiment-controls">
          <fieldset className="count-control" disabled={isRolling || !ready}>
            <legend className="eyebrow">How many?</legend>
            <div className="control-options">
              {[1, 2, 3, 4, 5, 6].map((count) => (
                <Button
                  key={count}
                  variant="ghost"
                  className="count-option"
                  aria-label={count + (count === 1 ? ' die' : ' dice')}
                  aria-pressed={diceCount === count}
                  onClick={() => selectDiceCount(count)}
                >
                  {count}
                </Button>
              ))}
            </div>
          </fieldset>
          <fieldset className="material-control" disabled={isRolling || !ready}>
            <legend className="eyebrow">Material</legend>
            <div className="control-options">
              {DICE_STYLES.map((style) => (
                <Button
                  key={style.id}
                  variant="ghost"
                  className="material-option"
                  aria-label={style.name + ' dice'}
                  aria-pressed={jellyStyle === style.id}
                  title={style.name + ' — ' + style.tagline}
                  onClick={() => setJellyStyle(style.id)}
                >
                  <span
                    aria-hidden="true"
                    style={{ background: style.swatch }}
                  />
                </Button>
              ))}
            </div>
          </fieldset>
          <div className="action-control">
            <Button
              variant="ghost"
              className="reset-button"
              onClick={reset}
              disabled={!ready}
              aria-label="Reset dice"
            >
              <RotateCcw size={16} /> <span>Reset</span>
            </Button>
            <Button
              className="roll-button"
              disabled={isRolling || !ready}
              onClick={roll}
            >
              {isRolling ? 'ROLLING…' : "ROLL 'EM"}
              <ArrowUpRight size={20} />
            </Button>
          </div>
        </div>
        <p className="interaction-hint">
          {preset.deformationMode === 'rigid'
            ? 'Solid by nature. Random by physics.'
            : 'Tap a die for a little wobble. No pushing, just feeling.'}
        </p>
      </footer>
    </main>
  );
}
