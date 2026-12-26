let audioCtx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function getCtx() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, duration = 0.15, type = 'sine', volume = 0.3, delay = 0) {
  if (muted) return;
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  } catch (e) {}
}

export function playCorrect() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, 'triangle', 0.35, i * 0.09)); }
export function playWrong() { tone(220, 0.25, 'sawtooth', 0.25, 0); tone(165, 0.35, 'sawtooth', 0.25, 0.12); }
export function playTick() { tone(880, 0.06, 'square', 0.18, 0); }
export function playTimeout() { tone(330, 0.4, 'sawtooth', 0.3, 0); tone(220, 0.5, 'sawtooth', 0.3, 0.2); }
export function playStart() { [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.35, i * 0.12)); }
export function playWin() {
  const melody = [[523.25, 0.15], [659.25, 0.15], [783.99, 0.15], [1046.5, 0.3], [783.99, 0.15], [1046.5, 0.5]];
  let t = 0;
  melody.forEach(([f, d]) => { tone(f, d, 'triangle', 0.4, t); t += d * 0.9; });
}
export function playJoin() { tone(880, 0.12, 'sine', 0.25, 0); tone(1174.66, 0.18, 'sine', 0.25, 0.08); }
export function playClick() { tone(600, 0.04, 'square', 0.12, 0); }
export function playQuestion() { tone(440, 0.08, 'sine', 0.2, 0); tone(660, 0.1, 'sine', 0.2, 0.06); }