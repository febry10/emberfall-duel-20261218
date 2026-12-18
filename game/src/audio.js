// Emberfall Duel — tiny WebAudio synth for sound effects.
// No audio files: every sound is built from oscillators at run time.

let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, when = 0, lowpass = 1200) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  playCard() { tone(520, 0.12, 'triangle', 0.18, 0, 780); noiseBurst(0.08, 0.06); },
  damage() { noiseBurst(0.16, 0.22, 0, 900); tone(160, 0.18, 'sawtooth', 0.12, 0, 70); },
  heal() { tone(660, 0.14, 'sine', 0.14, 0, 990); tone(880, 0.2, 'sine', 0.1, 0.08); },
  shield() { tone(300, 0.16, 'square', 0.08, 0, 420); },
  kindle() { tone(440, 0.1, 'triangle', 0.16, 0, 660); tone(660, 0.12, 'triangle', 0.16, 0.08, 990); noiseBurst(0.2, 0.1, 0.05, 2400); },
  draw() { tone(700, 0.07, 'sine', 0.08, 0, 940); },
  turn() { tone(392, 0.1, 'triangle', 0.12); },
  error() { tone(180, 0.14, 'square', 0.1, 0, 120); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.16, i * 0.13));
    noiseBurst(0.5, 0.05, 0.4, 3200);
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.08, i * 0.16));
  },
};
