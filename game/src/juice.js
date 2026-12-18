// juice.js — synthesized sounds, zero audio files. Every cue is
// WebAudio oscillators + filtered noise: cards whoosh and slam, the
// beaten card thuds into the dirt, the squad rises on a creaking
// bend, and the steal lands as coins ripped out of a plaque.
let ctx = null, master = null, noiseBuf = null, muted = false;

export function unlockAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { /* silent graveyard is still a graveyard */ }
}
export function toggleMute() { muted = !muted; return muted; }

function tone(type, from, to, dur, gain, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain, filterType, from, to, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay, src = ctx.createBufferSource();
  src.buffer = noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = filterType;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master); src.start(t); src.stop(t + dur + 0.02);
}

export const sfx = {
  whoosh: () => noise(0.18, 0.06, "bandpass", 400, 1200),              // card flies
  slam: (tier) => { tone("sine", [120, 110, 95, 80][tier], 45, 0.25, 0.5);
                    noise(0.06, 0.25, "lowpass", 800, 300); },        // trick lands
  bury: () => { tone("sine", 90, 42, 0.3, 0.45);
                noise(0.22, 0.2, "lowpass", 500, 140); },             // dirt thud
  rise: () => { tone("sawtooth", 110, 440, 0.75, 0.07);
                tone("sawtooth", 165, 660, 0.75, 0.05, 0.08);
                noise(0.6, 0.1, "bandpass", 300, 900); },             // they climb out
  steal: (n) => [0, 1, 2, 3].slice(0, Math.min(4, n)).forEach((i) =>
    tone("sine", 2093 - i * 262, 2093 - i * 262, 0.3, 0.09, i * 0.09)), // coins ripped away
  startle: () => tone("square", 600, 950, 0.22, 0.08),                 // "Hoot?!"
  glassesDing: () => { tone("sine", 2637, 2637, 0.3, 0.06);
                       tone("sine", 3951, 3951, 0.22, 0.04); },
  glassesWhistle: () => tone("sine", 1800, 700, 0.7, 0.05),
  chime: () => [1319, 1568, 1760, 1976, 2349].forEach(
    (f, i) => tone("sine", f, f, 0.5, 0.07, i * 0.07)),               // lantern sparkle
  win: () => [523, 659, 784, 1047].forEach(
    (f, i) => tone("sawtooth", f, f, i === 3 ? 0.7 : 0.2, 0.1, i * 0.18)),
  lose: () => { [220, 175, 147].forEach((f, i) => tone("triangle", f, f, 0.32, 0.12, i * 0.3));
                tone("square", 500, 420, 0.12, 0.06, 0.95);
                tone("square", 500, 420, 0.12, 0.06, 1.15); },        // smug hoots
  click: () => tone("sine", 700, 500, 0.08, 0.07),
};
