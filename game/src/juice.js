// juice.js — fourteen synthesized sounds, zero audio files. Every cue is
// WebAudio oscillators + filtered noise; the slam thump drops in pitch as
// the comedy tier rises, flips climb a little ladder, glasses ding brass.
let ctx = null, master = null, noiseBuf = null, muted = false;

export function unlockAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { /* silent tavern is still a tavern */ }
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
  whoosh: () => noise(0.18, 0.06, "bandpass", 400, 1200),              // windup
  slam: (tier) => { tone("sine", [120, 110, 95, 80][tier], 45, 0.25, 0.5);
                    noise(0.06, 0.25, "lowpass", 800, 300); },        // heavy card
  flip: (i) => noise(0.09, 0.12, "highpass", 2000 + 400 * i, 3200),    // chain ladder
  startle: () => tone("square", 600, 950, 0.22, 0.08),                 // "Hoot?!"
  glassesDing: () => { tone("sine", 2637, 2637, 0.3, 0.06);
                       tone("sine", 3951, 3951, 0.22, 0.04); },
  featherBurst: () => noise(0.3, 0.3, "lowpass", 1200, 300),
  glassesWhistle: () => tone("sine", 1800, 700, 0.7, 0.05),
  bowtieFlutter: () => noise(0.5, 0.05, "bandpass", 900, 700),
  seatThud: () => { tone("sine", 90, 50, 0.15, 0.35);
                    tone("sawtooth", 300, 180, 0.2, 0.03); },
  spiral: () => tone("sine", 1200, 300, 0.9, 0.08),
  chime: () => [1319, 1568, 1760, 1976, 2349].forEach(
    (f, i) => tone("sine", f, f, 0.5, 0.07, i * 0.07)),               // lantern sparkle
  win: () => [523, 659, 784, 1047].forEach(
    (f, i) => tone("sawtooth", f, f, i === 3 ? 0.7 : 0.2, 0.1, i * 0.18)),
  lose: () => { [220, 175, 147].forEach((f, i) => tone("triangle", f, f, 0.32, 0.12, i * 0.3));
                tone("square", 500, 420, 0.12, 0.06, 0.95);
                tone("square", 500, 420, 0.12, 0.06, 1.15); },        // smug hoots
  click: () => tone("sine", 700, 500, 0.08, 0.07),
  // beak snap: pitch drops as the chain (and the shadow) grows
  snap: (tier) => { tone("square", [1400, 1100, 850, 620][tier], 300, 0.09, 0.16);
                    noise(0.05, 0.2, "highpass", 2400, 3600); },
  // banking the pot: coins into the enamel plaque, safe at last
  bank: () => [1568, 2093, 2637].forEach(
    (f, i) => tone("sine", f, f, 0.32, 0.09, i * 0.08)),
};
