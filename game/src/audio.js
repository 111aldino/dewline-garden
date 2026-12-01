// Tiny WebAudio synth — no audio files. Sounds are built from
// oscillators and filtered noise, and stay silent until the player
// interacts (browser autoplay rules).

let ctx = null;
let muted = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function resumeAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') c.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gainPeak = 0.16, when = 0, slideTo = null) {
  const c = ensureContext();
  if (!c || muted) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gainPeak, filterFreq, when = 0) {
  const c = ensureContext();
  if (!c || muted) return;
  const t0 = c.currentTime + when;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = c.createGain();
  gain.gain.setValueAtTime(gainPeak, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t0);
}

export function play(name) {
  if (muted) return;
  resumeAudio();
  switch (name) {
    case 'plant':
      tone(180, 0.12, 'triangle', 0.22, 0, 90);
      noiseBurst(0.08, 0.08, 900);
      break;
    case 'water':
      noiseBurst(0.35, 0.12, 1400);
      tone(520, 0.2, 'sine', 0.05, 0, 340);
      break;
    case 'harvest':
      tone(660, 0.12, 'sine', 0.16);
      tone(880, 0.16, 'sine', 0.16, 0.09);
      tone(1320, 0.22, 'sine', 0.12, 0.18);
      break;
    case 'clear':
      noiseBurst(0.14, 0.14, 600);
      tone(120, 0.1, 'square', 0.06, 0, 70);
      break;
    case 'buy':
      tone(990, 0.09, 'square', 0.07);
      tone(1320, 0.12, 'square', 0.07, 0.07);
      break;
    case 'sell':
      tone(784, 0.1, 'triangle', 0.14);
      tone(1046, 0.14, 'triangle', 0.14, 0.08);
      tone(1568, 0.2, 'triangle', 0.1, 0.16);
      break;
    case 'bell':
      tone(523, 0.5, 'sine', 0.14);
      tone(784, 0.4, 'sine', 0.08, 0.02);
      break;
    case 'refill':
      noiseBurst(0.3, 0.1, 800);
      tone(300, 0.25, 'sine', 0.06, 0, 520);
      break;
    case 'error':
      tone(200, 0.14, 'square', 0.08, 0, 150);
      break;
    case 'click':
      tone(700, 0.05, 'sine', 0.06);
      break;
    default:
      break;
  }
}
