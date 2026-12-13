// Synthesized sound: no audio files, everything is oscillators and filtered noise.
const MASTER_GAIN = 0.5;
let ctx = null;
let master = null;
let ambientStarted = false;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : MASTER_GAIN; // a mute set before first sound still holds
  master.connect(ctx.destination);
  startWaves();
}

// One master gain feeds every sfx and the ambient waves, so muting here
// silences the whole game; the short ramp avoids a click on toggle.
export function setMuted(next) {
  muted = !!next;
  if (!master) return; // remembered above, applied when audio first starts
  master.gain.setTargetAtTime(muted ? 0 : MASTER_GAIN, ctx.currentTime, 0.02);
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, freqFrom, freqTo, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(freqFrom, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqTo), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

function startWaves() {
  if (!ctx || ambientStarted) return;
  ambientStarted = true;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  cast() { noise(0.45, 0.16, 1600, 500); },
  plop() { tone(320, 0.18, 'sine', 0.22, 90); noise(0.16, 0.1, 900, 300); },
  nibble() { tone(880, 0.07, 'triangle', 0.1); },
  bite() { tone(1320, 0.16, 'triangle', 0.26); tone(1760, 0.22, 'triangle', 0.2, null, 0.09); noise(0.3, 0.18, 1200, 400); },
  hook() { noise(0.25, 0.2, 2000, 700); tone(520, 0.14, 'square', 0.08, 780); },
  reelTick() { tone(1900, 0.03, 'square', 0.045); },
  splash(big = false) { noise(big ? 0.6 : 0.3, big ? 0.3 : 0.16, 1100, 280); },
  snap() { tone(1400, 0.1, 'sawtooth', 0.2, 200); noise(0.2, 0.2, 2400, 600); },
  escape() { tone(500, 0.4, 'triangle', 0.16, 180); },
  catchJingle(rarity = 1) {
    const base = 523 + rarity * 40;
    [0, 4, 7, 12].forEach((step, i) => tone(base * Math.pow(2, step / 12), 0.34, 'triangle', 0.2, null, i * 0.1));
    if (rarity >= 4) [16, 19, 24].forEach((step, i) => tone(base * Math.pow(2, step / 12), 0.5, 'sine', 0.18, null, 0.42 + i * 0.12));
  },
  coin() { tone(1568, 0.1, 'square', 0.09); tone(2093, 0.22, 'square', 0.09, null, 0.07); },
  buy() { sfx.coin(); tone(1046, 0.25, 'triangle', 0.16, null, 0.14); },
  deny() { tone(220, 0.2, 'square', 0.1, 160); },
  click() { tone(700, 0.05, 'triangle', 0.08); },
  dayEnd() { [392, 330, 262].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, null, i * 0.22)); },
};
