let audioCtx = null;
<<<<<<< HEAD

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
=======
let muted = false;

export function setMuted(value) {
  muted = Boolean(value);
}

export function isMuted() {
  return muted;
}

export function unlockAudio() {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(freq, duration = 0.15, type = 'sine', volume = 0.3, delay = 0) {
  if (muted) return;
  try {
    const ctx = unlockAudio();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, volume), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {}
    };

    osc.start(now);
    osc.stop(now + duration + 0.05);
  } catch {}
}

export function playCorrect() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, 'triangle', 0.4, i * 0.08));
}
export function playWrong() {
  tone(220, 0.3, 'sawtooth', 0.4, 0);
  tone(165, 0.4, 'sawtooth', 0.4, 0.15);
  tone(110, 0.5, 'square', 0.3, 0.3);
}
export function playTick() {
  tone(880, 0.08, 'square', 0.25, 0);
}
export function playTimeout() {
  tone(330, 0.4, 'sawtooth', 0.4, 0);
  tone(220, 0.5, 'sawtooth', 0.4, 0.2);
  tone(165, 0.6, 'sawtooth', 0.35, 0.4);
}
export function playStart() {
  [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.25, 'triangle', 0.4, i * 0.12));
}
export function playWin() {
  const melody = [
    [523.25, 0.15],
    [659.25, 0.15],
    [783.99, 0.15],
    [1046.5, 0.3],
    [783.99, 0.15],
    [1046.5, 0.5],
  ];
  let t = 0;
  melody.forEach(([f, d]) => {
    tone(f, d, 'triangle', 0.45, t);
    t += d * 0.9;
  });
}
export function playJoin() {
  tone(880, 0.12, 'sine', 0.3, 0);
  tone(1174.66, 0.18, 'sine', 0.3, 0.08);
}
export function playClick() {
  tone(600, 0.04, 'square', 0.15, 0);
}
export function playQuestion() {
  tone(440, 0.08, 'sine', 0.25, 0);
  tone(660, 0.1, 'sine', 0.25, 0.06);
  tone(880, 0.12, 'sine', 0.25, 0.12);
}
export function playAllDone() {
  tone(523.25, 0.15, 'triangle', 0.4, 0);
  tone(659.25, 0.15, 'triangle', 0.4, 0.1);
  tone(783.99, 0.3, 'triangle', 0.45, 0.2);
}
export function playCountdown(num) {
  const freq = num === 3 ? 440 : num === 2 ? 550 : num === 1 ? 660 : 880;
  tone(freq, 0.25, 'square', 0.4, 0);
}
export function playApplause() {
  for (let i = 0; i < 15; i++) {
    tone(800 + Math.random() * 400, 0.05, 'square', 0.15, i * 0.08);
  }
}
export function playStreak() {
  tone(659.25, 0.15, 'triangle', 0.4, 0);
  tone(783.99, 0.15, 'triangle', 0.45, 0.1);
  tone(1046.5, 0.25, 'triangle', 0.5, 0.2);
  tone(1318.5, 0.3, 'triangle', 0.45, 0.3);
}
export function playDrumroll() {
  for (let i = 0; i < 30; i++) {
    tone(100 + Math.random() * 50, 0.05, 'square', 0.2, i * 0.05);
  }
}
export function playPerfect() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.2, 'triangle', 0.45, i * 0.1));
}
>>>>>>> origin/main
