// Lightweight synthesized cozy audio effects (zero external assets).
const SOUND_KEY = 'cat-cafe-sound-1';

let enabled = false;
let audioCtx = null;

try {
  enabled = localStorage.getItem(SOUND_KEY) === '1';
} catch {
  enabled = false;
}

function playTone(freq, dur = 0.09, type = 'sine', peak = 0.07, delay = 0) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Ignore autoplay or unavailable audio contexts gracefully
  }
}

export function isSoundEnabled() {
  return enabled;
}

export function toggleSound() {
  enabled = !enabled;
  try {
    localStorage.setItem(SOUND_KEY, enabled ? '1' : '0');
  } catch {}
  if (enabled) playCoin();
  return enabled;
}

export function playServe() {
  playTone(520, 0.08, 'triangle', 0.06, 0);
  playTone(760, 0.1, 'sine', 0.045, 0.045);
}

export function playPet() {
  playTone(300, 0.1, 'sine', 0.055, 0);
  playTone(385, 0.11, 'sine', 0.045, 0.055);
}

export function playCoin() {
  playTone(660, 0.09, 'triangle', 0.055, 0);
  playTone(880, 0.13, 'triangle', 0.055, 0.06);
}

export function playBuy() {
  playTone(440, 0.08, 'triangle', 0.06, 0);
  playTone(554, 0.08, 'triangle', 0.06, 0.055);
  playTone(659, 0.14, 'triangle', 0.06, 0.11);
}

export function playLeave() {
  playTone(340, 0.12, 'sine', 0.04, 0);
  playTone(255, 0.16, 'sine', 0.035, 0.08);
}
