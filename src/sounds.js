// ============================================
// PATRICK'S PUINHOOP — Volledig geluidssysteem
// ============================================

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

// ✅ Goed antwoord — vrolijke klimmende tonen
export function playCorrect() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, 'triangle', 0.4, i * 0.08));
}

// ❌ Fout antwoord — dalende brom + buzzer
export function playWrong() {
  tone(220, 0.3, 'sawtooth', 0.4, 0);
  tone(165, 0.4, 'sawtooth', 0.4, 0.15);
  tone(110, 0.5, 'square', 0.3, 0.3);
}

// ⏱️ Timer tik (laatste seconden)
export function playTick() {
  tone(880, 0.08, 'square', 0.25, 0);
}

// ⏰ Tijd voorbij
export function playTimeout() {
  tone(330, 0.4, 'sawtooth', 0.4, 0);
  tone(220, 0.5, 'sawtooth', 0.4, 0.2);
  tone(165, 0.6, 'sawtooth', 0.35, 0.4);
}

// 🚀 Quiz start — fanfare
export function playStart() {
  [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.25, 'triangle', 0.4, i * 0.12));
}

// 🏆 Winnaar — feestelijke melodie
export function playWin() {
  const melody = [[523.25, 0.15], [659.25, 0.15], [783.99, 0.15], [1046.5, 0.3], [783.99, 0.15], [1046.5, 0.5]];
  let t = 0;
  melody.forEach(([f, d]) => { tone(f, d, 'triangle', 0.45, t); t += d * 0.9; });
}

// 👥 Team joint lobby
export function playJoin() {
  tone(880, 0.12, 'sine', 0.3, 0);
  tone(1174.66, 0.18, 'sine', 0.3, 0.08);
}

// 🖱️ Knop indrukken
export function playClick() {
  tone(600, 0.04, 'square', 0.15, 0);
}

// 🎯 Vraag verschijnt
export function playQuestion() {
  tone(440, 0.08, 'sine', 0.25, 0);
  tone(660, 0.1, 'sine', 0.25, 0.06);
  tone(880, 0.12, 'sine', 0.25, 0.12);
}

// 🎉 ALLE teams hebben gedrukt — opluchting + buzzer
export function playAllDone() {
  tone(523.25, 0.15, 'triangle', 0.4, 0);
  tone(659.25, 0.15, 'triangle', 0.4, 0.1);
  tone(783.99, 0.3, 'triangle', 0.45, 0.2);
}

// ⏰ Aftellen 3-2-1
export function playCountdown(num) {
  const freq = num === 3 ? 440 : num === 2 ? 550 : num === 1 ? 660 : 880;
  tone(freq, 0.25, 'square', 0.4, 0);
}

// 👏 Applaus (ruis)
export function playApplause() {
  for (let i = 0; i < 15; i++) {
    tone(800 + Math.random() * 400, 0.05, 'square', 0.15, i * 0.08);
  }
}

// 🔥 Streak-geluid (vuur!)
export function playStreak() {
  tone(659.25, 0.15, 'triangle', 0.4, 0);
  tone(783.99, 0.15, 'triangle', 0.45, 0.1);
  tone(1046.5, 0.25, 'triangle', 0.5, 0.2);
  tone(1318.5, 0.3, 'triangle', 0.45, 0.3);
}

// 🎬 Spanning (drum-roll)
export function playDrumroll() {
  for (let i = 0; i < 20; i++) {
    tone(100 + Math.random() * 50, 0.05, 'square', 0.2, i * 0.05);
  }
}

// 🎊 Perfect (100% goed)
export function playPerfect() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.2, 'triangle', 0.45, i * 0.1));
}