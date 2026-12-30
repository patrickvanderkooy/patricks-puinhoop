let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.16, type = 'sine', delay = 0, gainPeak = 0.12) {
  const ctx = getCtx();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.03);
}

export function playJoin() {
  playTone(523.25, 0.12, 'triangle', 0, 0.1);
  playTone(659.25, 0.16, 'triangle', 0.09, 0.1);
}

export function playStart() {
  playTone(440, 0.14, 'triangle', 0, 0.12);
  playTone(554.37, 0.14, 'triangle', 0.12, 0.12);
  playTone(659.25, 0.24, 'triangle', 0.24, 0.14);
}

export function playCorrect() {
  playTone(587.33, 0.12, 'sine', 0, 0.13);
  playTone(880, 0.22, 'sine', 0.1, 0.13);
}

export function playWrong() {
  playTone(260, 0.18, 'sawtooth', 0, 0.09);
  playTone(195, 0.28, 'sawtooth', 0.14, 0.09);
}

export function playStreak() {
  playTone(659.25, 0.1, 'triangle', 0, 0.12);
  playTone(783.99, 0.1, 'triangle', 0.08, 0.12);
  playTone(1046.5, 0.25, 'triangle', 0.16, 0.14);
}

export function playJoker() {
  playTone(493.88, 0.1, 'square', 0, 0.07);
  playTone(739.99, 0.1, 'square', 0.09, 0.07);
  playTone(987.77, 0.2, 'square', 0.18, 0.08);
}

export function playAllDone() {
  playTone(523.25, 0.12, 'triangle', 0, 0.11);
  playTone(659.25, 0.12, 'triangle', 0.1, 0.11);
  playTone(783.99, 0.22, 'triangle', 0.2, 0.12);
}

export function playPerfect() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
    playTone(freq, 0.18, 'triangle', idx * 0.09, 0.12);
  });
}

export function playDrumroll() {
  for (let i = 0; i < 12; i++) {
    const delay = i * 0.08;
    const gain = 0.04 + (i / 12) * 0.08;
    playTone(140 + (i % 2) * 18, 0.06, 'triangle', delay, gain);
  }
}

export function playWin() {
  playTone(523.25, 0.16, 'triangle', 0, 0.14);
  playTone(659.25, 0.16, 'triangle', 0.15, 0.14);
  playTone(783.99, 0.16, 'triangle', 0.3, 0.14);
  playTone(1046.5, 0.45, 'triangle', 0.45, 0.16);
}

export function playApplause() {
  const ctx = getCtx();
  if (!ctx) return;

  const duration = 0.7;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    const envelope = Math.sin((i / bufferSize) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * envelope * 0.12;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;

  const gain = ctx.createGain();
  gain.gain.value = 0.35;

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  noise.start();
}
