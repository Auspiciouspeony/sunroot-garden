// Sunroot Garden — synthesised sounds (WebAudio, no audio files).
// One clear job: every blip the garden makes, all generated in code.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', vol = 0.12) {
  const ac = audio();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ac.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(vol, ac.currentTime + at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.05);
}

function splash() {
  const ac = audio();
  if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * 0.18);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  const gain = ac.createGain();
  gain.gain.value = 0.15;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() { tone(520, 0, 0.12, 'triangle', 0.14); tone(780, 0.06, 0.1, 'triangle', 0.1); },
  water() { splash(); tone(300, 0.05, 0.15, 'sine', 0.05); },
  harvest() { tone(660, 0, 0.1, 'triangle', 0.12); tone(880, 0.08, 0.1, 'triangle', 0.12); tone(1320, 0.16, 0.16, 'triangle', 0.1); },
  coin() { tone(990, 0, 0.09, 'square', 0.06); tone(1320, 0.07, 0.14, 'square', 0.05); },
  error() { tone(160, 0, 0.16, 'sawtooth', 0.07); },
  day() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.16, 'triangle', 0.1)); },
  rain() { splash(); splash(); },
  click() { tone(440, 0, 0.05, 'triangle', 0.07); },
  // Quest complete: a rising little fanfare, brighter than the day jingle.
  quest() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.18, 'triangle', 0.12)); },
  // Golden sprout: a bright two-note chime.
  gold() { tone(1047, 0, 0.12, 'sine', 0.12); tone(1568, 0.09, 0.2, 'sine', 0.1); },
};
