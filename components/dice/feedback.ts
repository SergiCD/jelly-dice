import type { DiceStyleId } from './dice-styles';

let audioContext: AudioContext | null = null;
let enabled = true;
let lastSoundAt = -Infinity;
export function setFeedbackEnabled(value: boolean) {
  enabled = value;
}
export function prepareFeedback() {
  if (!enabled || typeof window === 'undefined' || !window.AudioContext) return;
  try {
    audioContext ??= new window.AudioContext();
    if (audioContext.state === 'suspended')
      void audioContext.resume().catch(() => {});
  } catch {
    /* Audio is optional; physics must work without it. */
  }
}
const timbres: Record<
  DiceStyleId,
  { frequency: number; end: number; duration: number; type: OscillatorType }
> = {
  jelly: { frequency: 158, end: 76, duration: 0.19, type: 'sine' },
  glass: { frequency: 1540, end: 1180, duration: 0.19, type: 'sine' },
  chrome: { frequency: 760, end: 470, duration: 0.1, type: 'triangle' },
  marble: { frequency: 230, end: 160, duration: 0.07, type: 'triangle' },
  ice: { frequency: 980, end: 530, duration: 0.13, type: 'sine' },
  rubber: { frequency: 112, end: 56, duration: 0.075, type: 'sine' },
  porcelain: { frequency: 1140, end: 960, duration: 0.15, type: 'sine' },
};
function play(style: DiceStyleId, intensity: number, pitch = 0) {
  if (!enabled || !audioContext || audioContext.state !== 'running') return;
  const now = performance.now();
  if (now - lastSoundAt < 65) return;
  lastSoundAt = now;
  const sound = timbres[style];
  const start = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = sound.type;
  oscillator.frequency.setValueAtTime(sound.frequency + pitch * 7, start);
  oscillator.frequency.exponentialRampToValueAtTime(
    sound.end + pitch * 3,
    start + sound.duration,
  );
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.001, Math.min(1, intensity) * 0.045),
    start + 0.005,
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, start + sound.duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
  oscillator.start(start);
  oscillator.stop(start + sound.duration + 0.01);
}
export function playDieTapFeedback(style: DiceStyleId) {
  prepareFeedback();
  play(style, 0.55);
}
export function playDieImpactFeedback(style: DiceStyleId, speed: number) {
  if (speed > 1.05) play(style, 0.2 + speed * 0.09);
}
export function playSettleFeedback(total: number, style: DiceStyleId) {
  play(style, 0.6, total % 6);
}
