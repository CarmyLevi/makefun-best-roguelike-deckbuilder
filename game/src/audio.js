// Synthesized sound for GLOOMCARDS: every effect and the ambient music loop
// are WebAudio oscillators and noise, so the game ships no audio files and
// still sounds wet, deep and alive. Sound starts on the first interaction.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.15, vol = 0.3, delay = 0 }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.12, vol = 0.25, freq = 1200, delay = 0 }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  playCard() { noiseBurst({ dur: 0.08, vol: 0.18, freq: 2400 }); tone({ freq: 520, freqEnd: 780, type: 'triangle', dur: 0.09, vol: 0.12 }); },
  hit() { noiseBurst({ dur: 0.1, vol: 0.3, freq: 500 }); tone({ freq: 160, freqEnd: 60, type: 'square', dur: 0.12, vol: 0.18 }); },
  bigHit() { noiseBurst({ dur: 0.22, vol: 0.4, freq: 320 }); tone({ freq: 110, freqEnd: 40, type: 'sawtooth', dur: 0.25, vol: 0.22 }); },
  block() { tone({ freq: 880, type: 'triangle', dur: 0.08, vol: 0.15 }); tone({ freq: 1320, type: 'triangle', dur: 0.1, vol: 0.1, delay: 0.04 }); },
  blocked() { tone({ freq: 700, freqEnd: 500, type: 'square', dur: 0.07, vol: 0.08 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.16, vol: 0.12, delay: i * 0.06 })); },
  poison() { tone({ freq: 300, freqEnd: 140, type: 'sawtooth', dur: 0.18, vol: 0.1 }); },
  death() { tone({ freq: 400, freqEnd: 50, type: 'sawtooth', dur: 0.4, vol: 0.2 }); noiseBurst({ dur: 0.3, vol: 0.2, freq: 240 }); },
  draw() { noiseBurst({ dur: 0.05, vol: 0.08, freq: 3200 }); },
  click() { tone({ freq: 660, type: 'triangle', dur: 0.05, vol: 0.1 }); },
  coin() { tone({ freq: 1175, type: 'sine', dur: 0.08, vol: 0.12 }); tone({ freq: 1568, type: 'sine', dur: 0.14, vol: 0.1, delay: 0.05 }); },
  flow() { tone({ freq: 440, freqEnd: 880, type: 'sine', dur: 0.14, vol: 0.1 }); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.25, vol: 0.16, delay: i * 0.11 })); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.3, vol: 0.16, delay: i * 0.14 })); },
  potion() { tone({ freq: 500, freqEnd: 900, type: 'sine', dur: 0.12, vol: 0.12 }); },
  charge() { tone({ freq: 180, freqEnd: 720, type: 'sawtooth', dur: 0.45, vol: 0.1 }); tone({ freq: 90, freqEnd: 180, type: 'triangle', dur: 0.45, vol: 0.12 }); },
  enrage() { tone({ freq: 110, freqEnd: 55, type: 'sawtooth', dur: 0.5, vol: 0.2 }); noiseBurst({ dur: 0.35, vol: 0.22, freq: 200 }); },
  turn() { tone({ freq: 392, type: 'triangle', dur: 0.07, vol: 0.08 }); },
};

// A slow, drowned arpeggio in D minor with a low drone: two oscillators and
// a timer, quiet enough to sit under the game.
const SCALE = [146.83, 174.61, 220.0, 261.63, 293.66, 349.23, 440.0];
const PATTERN = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 6, 5, 3, 2, 1];

export function startMusic() {
  const ac = ensureContext();
  if (!ac || musicTimer) return;
  const step = () => {
    if (!muted) {
      const note = SCALE[PATTERN[musicStep % PATTERN.length] % SCALE.length];
      tone({ freq: note, type: 'sine', dur: 0.9, vol: 0.05 });
      if (musicStep % 8 === 0) tone({ freq: 73.42, type: 'triangle', dur: 3.4, vol: 0.05 });
      if (musicStep % 4 === 2) tone({ freq: note * 2, type: 'sine', dur: 0.4, vol: 0.02 });
    }
    musicStep++;
  };
  step();
  musicTimer = setInterval(step, 460);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

export function unlockAudio() {
  const ac = ensureContext();
  if (ac && ac.state === 'suspended') ac.resume();
}
