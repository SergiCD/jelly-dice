import type { DiceStyleId } from './dice-styles';

let audioContext: AudioContext | null = null;
let lastCollisionSoundAt = 0;

type SoundKind = 'tap' | 'collision' | 'settle';

export function prepareFeedback() {
  if (typeof window === 'undefined') return;

  audioContext ??= new window.AudioContext();
  if (audioContext.state === 'suspended') {
    void audioContext.resume();
  }
}

function playTone({
  type,
  frequency,
  endFrequency,
  duration,
  volume,
  delay = 0,
}: {
  type: OscillatorType;
  frequency: number;
  endFrequency: number;
  duration: number;
  volume: number;
  delay?: number;
}) {
  if (!audioContext) return;

  const startsAt = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startsAt);
  oscillator.frequency.exponentialRampToValueAtTime(
    endFrequency,
    startsAt + duration,
  );
  gain.gain.setValueAtTime(0.0001, startsAt);
  gain.gain.exponentialRampToValueAtTime(volume, startsAt + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, startsAt + duration);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startsAt);
  oscillator.stop(startsAt + duration + 0.01);
}

function playMaterialSound(
  style: DiceStyleId,
  intensity: number,
  kind: SoundKind,
  pitchOffset = 0,
) {
  prepareFeedback();
  if (!audioContext) return;

  const strength = Math.min(1, Math.max(0.18, intensity));
  const kindVolume = kind === 'tap' ? 0.75 : kind === 'settle' ? 0.68 : 1;
  const volume = strength * kindVolume;

  if (style === 'metal') {
    playTone({
      type: 'triangle',
      frequency: 760 + pitchOffset * 9,
      endFrequency: 470 + pitchOffset * 5,
      duration: kind === 'settle' ? 0.12 : 0.085,
      volume: 0.04 * volume,
    });
    playTone({
      type: 'sine',
      frequency: 1280 + pitchOffset * 14,
      endFrequency: 920 + pitchOffset * 8,
      duration: 0.055,
      volume: 0.018 * volume,
      delay: 0.004,
    });
    return;
  }

  if (style === 'water') {
    playTone({
      type: 'sine',
      frequency: 330 + pitchOffset * 4,
      endFrequency: 145 + pitchOffset * 2,
      duration: kind === 'settle' ? 0.24 : 0.18,
      volume: 0.055 * volume,
    });
    playTone({
      type: 'sine',
      frequency: 560 + pitchOffset * 5,
      endFrequency: 250 + pitchOffset * 2,
      duration: 0.13,
      volume: 0.018 * volume,
      delay: 0.025,
    });
    return;
  }

  playTone({
    type: 'sine',
    frequency: 158 + pitchOffset * 3,
    endFrequency: 76 + pitchOffset,
    duration: kind === 'settle' ? 0.24 : 0.145,
    volume: 0.065 * volume,
  });
  playTone({
    type: 'sine',
    frequency: 235 + pitchOffset * 3,
    endFrequency: 112 + pitchOffset,
    duration: 0.11,
    volume: 0.02 * volume,
    delay: 0.012,
  });
}

export function playDieTapFeedback(style: DiceStyleId) {
  playMaterialSound(style, 0.62, 'tap');
}

export function playDieImpactFeedback(style: DiceStyleId, speed: number) {
  if (speed < 1.05 || typeof window === 'undefined') return;

  const now = performance.now();
  if (now - lastCollisionSoundAt < 55) return;
  lastCollisionSoundAt = now;

  playMaterialSound(style, 0.2 + speed * 0.105, 'collision');
}

export function playSettleFeedback(valueTotal: number, style: DiceStyleId) {
  if (typeof window === 'undefined') return;

  navigator.vibrate?.([12, 24, 18]);
  playMaterialSound(style, 0.66, 'settle', valueTotal % 6);
}
