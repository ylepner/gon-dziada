// Tiny WebAudio synth: no audio files, game works fine muted.
let ctx = null;
let noiseBuf = null;
let muted = false;
try { muted = localStorage.getItem('gd_muted') === '1'; } catch (e) { /* ignore */ }

export function initAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
  } catch (e) { ctx = null; }
}

// Mobile browsers only unlock audio on a finished tap (touchend / click), not on touchstart.
// Also: iOS mutes Web Audio when the ringer switch is on silent, unless a media element is playing.
let silentEl = null;
function silentWavUrl() {
  const n = 800; // ~0.1 s of silence @8 kHz
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const s = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVE'); s(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  s(36, 'data'); v.setUint32(40, n, true);
  new Uint8Array(buf, 44).fill(128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

export function installAudioUnlock() {
  const unlock = () => {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      initAudio();
      if (!silentEl) {
        silentEl = new Audio(silentWavUrl());
        silentEl.loop = true;
        silentEl.setAttribute('playsinline', '');
      }
      silentEl.play().catch(() => {});
      if (ctx) {
        const b = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = b; src.connect(ctx.destination); src.start(0);
      }
    } catch (e) { /* ignore */ }
  };
  ['touchend', 'pointerup', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));
}

function tone(freq, dur, type = 'square', vol = 0.06, slideTo = 0, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.1, delay = 0) {
  if (!ctx || muted) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  s.buffer = noiseBuf;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(g).connect(ctx.destination);
  s.start(t); s.stop(t + dur);
}

// Jingle Bells chorus (public domain). [note, beats]; note 0 = rest
const N = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0 };
const JINGLE = [
  ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['E', 1], ['E', 2],
  ['E', 1], ['G', 1], ['C', 1.5], ['D', 0.5], ['E', 4],
  ['F', 1], ['F', 1], ['F', 1.5], ['F', 0.5], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5],
  ['E', 1], ['D', 1], ['D', 1], ['E', 1], ['D', 2], ['G', 2],
  ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['E', 1], ['E', 2],
  ['E', 1], ['G', 1], ['C', 1.5], ['D', 0.5], ['E', 4],
  ['F', 1], ['F', 1], ['F', 1.5], ['F', 0.5], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5],
  ['G', 1], ['G', 1], ['F', 1], ['D', 1], ['C', 4],
];

function melody(notes, beat = 0.26) {
  let t = 0;
  notes.forEach(([n, b]) => {
    if (n) {
      tone(N[n], b * beat * 0.9, 'triangle', 0.07, 0, t);
      tone(N[n] * 2, b * beat * 0.6, 'sine', 0.025, 0, t);
    }
    t += b * beat;
  });
  return t;
}

const SOUNDS = {
  carol: () => melody(JINGLE),
  jump: () => tone(300, 0.14, 'square', 0.05, 640),
  banana: () => { tone(880, 0.07, 'square', 0.05); tone(1320, 0.1, 'square', 0.05, 0, 0.06); },
  throw: () => tone(500, 0.16, 'triangle', 0.08, 160),
  hit: () => { noise(0.18, 0.12); tone(220, 0.2, 'sawtooth', 0.06, 70); },
  stumble: () => tone(160, 0.25, 'sawtooth', 0.07, 60),
  shoes: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.1, 'square', 0.05, 0, i * 0.07)),
  tick: () => tone(660, 0.05, 'square', 0.03),
  empty: () => tone(120, 0.1, 'square', 0.05),
  lights: () => { noise(0.25, 0.07); tone(700, 0.7, 'sawtooth', 0.06, 40); },
  lightson: () => { tone(200, 0.4, 'sawtooth', 0.04, 900); },
  catch: () => { noise(0.15, 0.1); tone(180, 0.25, 'square', 0.07, 90); },
  win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.16, 'square', 0.06, 0, i * 0.11)),
  bubble: () => tone(440, 0.05, 'triangle', 0.04),
};

export const CAROL_SECONDS = JINGLE.reduce((s, [, b]) => s + b, 0) * 0.26;

export const sfx = {
  play(name) { try { SOUNDS[name]?.(); } catch (e) { /* ignore */ } },
  get muted() { return muted; },
  toggle() {
    muted = !muted;
    try { localStorage.setItem('gd_muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
    return muted;
  },
};
