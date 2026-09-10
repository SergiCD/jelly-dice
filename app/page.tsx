'use client';

import { useCallback, useRef, useState } from 'react';
import { Dices, RotateCcw } from 'lucide-react';

import { DiceScene } from '@/components/dice/dice-scene';
import { DICE_STYLES, type DiceStyleId } from '@/components/dice/dice-styles';
import {
  playDieImpactFeedback,
  playDieTapFeedback,
  playSettleFeedback,
  prepareFeedback,
} from '@/components/dice/feedback';
import { Button } from '@/components/ui/button';

const DICE_AMOUNTS = [1, 2, 3, 4, 5] as const;

export default function Home() {
  const [diceCount, setDiceCount] = useState(1);
  const [rollRequest, setRollRequest] = useState(0);
  const [resetRequest, setResetRequest] = useState(0);
  const [values, setValues] = useState([1]);
  const [isRolling, setIsRolling] = useState(false);
  const [resultPulse, setResultPulse] = useState(0);
  const [jellyStyle, setJellyStyle] = useState<DiceStyleId>('jelly');
  const activeDice = useRef(new Set<number>());
  const valuesRef = useRef(values);

  const roll = () => {
    prepareFeedback();
    activeDice.current = new Set(
      Array.from({ length: diceCount }, (_, index) => index),
    );
    setIsRolling(true);
    setRollRequest((request) => request + 1);
  };

  const reset = () => {
    activeDice.current.clear();
    setIsRolling(false);
    valuesRef.current = Array(diceCount).fill(1);
    setValues(valuesRef.current);
    setResetRequest((request) => request + 1);
  };

  const selectDiceCount = (count: number) => {
    if (count === diceCount || isRolling) return;
    activeDice.current.clear();
    setDiceCount(count);
    valuesRef.current = Array(count).fill(1);
    setValues(valuesRef.current);
    setIsRolling(false);
    setResetRequest((request) => request + 1);
  };

  const handleRollStart = useCallback((dieIndex: number) => {
    prepareFeedback();
    activeDice.current.add(dieIndex);
    setIsRolling(true);
  }, []);
  const handleSettled = useCallback(
    (dieIndex: number, nextValue: number) => {
      const next = [...valuesRef.current];
      next[dieIndex] = nextValue;
      valuesRef.current = next;
      setValues(next);

      activeDice.current.delete(dieIndex);
      if (activeDice.current.size === 0) {
        setIsRolling(false);
        setResultPulse((pulse) => pulse + 1);
        playSettleFeedback(
          valuesRef.current.reduce((total, value) => total + value, 0),
          jellyStyle,
        );
      }
    },
    [jellyStyle],
  );

  const handleDieImpact = useCallback(
    (_dieIndex: number, speed: number) => {
      playDieImpactFeedback(jellyStyle, speed);
    },
    [jellyStyle],
  );

  const handleDieTap = useCallback(
    (_dieIndex: number) => {
      playDieTapFeedback(jellyStyle);
    },
    [jellyStyle],
  );

  const resultLabel = values.join(' · ');

  return (
    <main className="relative h-dvh min-h-[580px] overflow-hidden bg-background text-foreground">
      <div className="absolute inset-0 z-0">
        <DiceScene
          diceCount={diceCount}
          jellyStyle={jellyStyle}
          rollRequest={rollRequest}
          resetRequest={resetRequest}
          onRollStart={handleRollStart}
          onDieImpact={handleDieImpact}
          onDieTap={handleDieTap}
          onSettled={handleSettled}
        />
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 sm:px-10 sm:py-7">
        <div>
          <p className="text-[18px] font-semibold tracking-[-0.04em] text-[#1d1d1f]">
            jelly<span className="text-[#ff668f]">.</span>
          </p>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#86868b]">
            Soft physics
          </p>
        </div>

        <output
          key={resultPulse}
          aria-live="polite"
          className={`rounded-full border border-white/80 bg-white/55 px-4 py-2 text-[12px] font-medium tabular-nums text-[#515154] shadow-[0_8px_30px_rgba(0,0,0,0.05)] backdrop-blur-xl ${
            resultPulse > 0 && !isRolling ? 'result-chip--settled' : ''
          }`}
        >
          {isRolling ? 'In motion' : resultLabel}
        </output>
      </header>

      <section className="pointer-events-none absolute inset-x-0 top-[84px] z-20 text-center sm:top-[96px]">
        <h1 className="text-[clamp(34px,4.2vw,64px)] font-semibold tracking-[-0.055em] text-[#1d1d1f]">
          Soft by nature.
        </h1>
        <p className="mt-1 text-[13px] tracking-[-0.015em] text-[#86868b] sm:text-sm">
          Random by physics.
        </p>
      </section>

      <p className="pointer-events-none absolute inset-x-0 bottom-[205px] z-20 text-center text-[11px] font-medium tracking-[0.02em] text-[#8b8b90] sm:bottom-[96px] sm:text-xs">
        Tap a die to make it wobble
      </p>

      <div className="absolute inset-x-0 bottom-5 z-20 flex justify-center px-4 pb-[env(safe-area-inset-bottom)] sm:bottom-7">
        <div className="flex max-w-full flex-col items-center gap-2.5 rounded-[28px] border border-white/90 bg-white/68 p-2.5 shadow-[0_20px_65px_rgba(27,27,31,0.13)] backdrop-blur-2xl sm:flex-row sm:rounded-full">
          <fieldset
            aria-label="Number of dice"
            className="flex items-center gap-1 rounded-full bg-[#ececf0]/90 p-1"
          >
            {DICE_AMOUNTS.map((count) => (
              <Button
                key={count}
                size="icon-sm"
                variant="ghost"
                aria-label={`${count} ${count === 1 ? 'die' : 'dice'}`}
                aria-pressed={diceCount === count}
                disabled={isRolling}
                onClick={() => selectDiceCount(count)}
                className={`size-9 rounded-full text-[12px] font-semibold ${
                  diceCount === count
                    ? 'bg-white text-[#1d1d1f] shadow-sm hover:bg-white'
                    : 'text-[#77777c] hover:bg-white/65 hover:text-[#1d1d1f]'
                }`}
              >
                {count}
              </Button>
            ))}
          </fieldset>

          <fieldset
            aria-label="Jelly style"
            className="flex items-center gap-1 rounded-full bg-[#ececf0]/90 p-1"
          >
            {DICE_STYLES.map((style) => (
              <Button
                key={style.id}
                size="icon-sm"
                variant="ghost"
                aria-label={`${style.label} dice`}
                aria-pressed={jellyStyle === style.id}
                title={style.label}
                onClick={() => setJellyStyle(style.id)}
                className={`size-9 rounded-full hover:bg-white/65 ${
                  jellyStyle === style.id
                    ? 'bg-white shadow-sm hover:bg-white'
                    : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className="size-4 rounded-full border border-white/70 shadow-[inset_0_1px_2px_rgba(255,255,255,0.7),0_1px_3px_rgba(0,0,0,0.12)]"
                  style={{ background: style.swatch }}
                />
              </Button>
            ))}
          </fieldset>

          <div className="flex items-center gap-2">
            <Button
              size="icon-lg"
              variant="ghost"
              onClick={reset}
              aria-label="Reset dice"
              className="size-11 rounded-full text-[#6e6e73] hover:bg-[#ededf1] hover:text-[#1d1d1f]"
            >
              <RotateCcw aria-hidden="true" />
            </Button>
            <Button
              size="lg"
              onClick={roll}
              disabled={isRolling}
              className="h-11 min-w-36 rounded-full bg-[#1d1d1f] px-6 font-semibold text-white shadow-[0_9px_24px_rgba(0,0,0,0.18)] hover:bg-black sm:min-w-40"
            >
              <Dices aria-hidden="true" />
              {isRolling ? 'Rolling…' : 'Roll'}
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
