'use client';

import { useCallback, useState } from 'react';
import { RotateCcw } from 'lucide-react';

import { DiceScene } from '@/components/dice/dice-scene';
import { Button } from '@/components/ui/button';

export default function Home() {
  const [rollRequest, setRollRequest] = useState(0);
  const [resetRequest, setResetRequest] = useState(0);
  const [value, setValue] = useState(1);
  const [isRolling, setIsRolling] = useState(false);

  const roll = () => {
    setIsRolling(true);
    setRollRequest((request) => request + 1);
  };

  const reset = () => {
    setIsRolling(false);
    setValue(1);
    setResetRequest((request) => request + 1);
  };

  const handleRollStart = useCallback(() => setIsRolling(true), []);
  const handleSettled = useCallback((nextValue: number) => {
    setValue(nextValue);
    setIsRolling(false);
  }, []);

  return (
    <main className="relative h-dvh min-h-[480px] overflow-hidden bg-background text-foreground">
      <div className="absolute inset-0">
        <DiceScene
          rollRequest={rollRequest}
          resetRequest={resetRequest}
          onRollStart={handleRollStart}
          onSettled={handleSettled}
        />
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-5 sm:px-8 sm:py-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-white/55">
          Jelly Dice
        </p>
        <output
          aria-live="polite"
          className="min-w-16 text-right text-sm font-medium tabular-nums text-white/80"
        >
          {isRolling ? 'Rolling…' : `Value ${value}`}
        </output>
      </header>

      <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-8">
        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-[#111427]/75 p-2 shadow-2xl shadow-black/30 backdrop-blur-xl">
          <Button
            size="lg"
            onClick={roll}
            disabled={isRolling}
            className="h-11 min-w-28 rounded-xl bg-[#b8ff5c] px-5 font-semibold text-[#111809] hover:bg-[#c7ff7f]"
          >
            Roll
          </Button>
          <Button
            size="lg"
            variant="ghost"
            onClick={reset}
            aria-label="Reset die"
            className="h-11 rounded-xl px-4 text-white/75 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>
    </main>
  );
}
