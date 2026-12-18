// audio.js — tiny WebAudio post-office sounds, no files, no network.
let ctx = null, muted = false;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx?.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.12, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), amp = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t); amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(amp).connect(ctx.destination); osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  pick() { tone(660, 0.07, "triangle", 0.08, 880); },
  deliver() { tone(180, 0.16, "square", 0.1, 90); tone(520, 0.1, "triangle", 0.1, null, 0.05); }, // stamp slam
  sorted() { [523, 659, 784].forEach((f, i) => tone(f, 0.12, "triangle", 0.11, null, i * 0.07)); },
  hit() { tone(140, 0.2, "sawtooth", 0.13, 60); },
  faceHit() { tone(220, 0.28, "sawtooth", 0.14, 55); tone(90, 0.3, "square", 0.1, 45, 0.03); },
  draw() { tone(900, 0.06, "sine", 0.05, 1300); },
  turn() { tone(440, 0.1, "triangle", 0.09); tone(587, 0.12, "triangle", 0.09, null, 0.09); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.24, "triangle", 0.13, null, i * 0.13)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.26, "triangle", 0.12, null, i * 0.15)); },
};
