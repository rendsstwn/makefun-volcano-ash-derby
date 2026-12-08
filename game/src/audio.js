// Synthesised match audio: crowd bed, kicks, whistle and goal roar.
// Everything is generated with WebAudio — no files, no network.
let ctx = null;
let crowdGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04; // brown-ish rumble
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 520; filter.Q.value = 0.55;
  crowdGain = ctx.createGain(); crowdGain.gain.value = 0.035;
  src.connect(filter).connect(crowdGain).connect(ctx.destination);
  src.start();
}
export function setCrowd(level) {
  if (!ctx || !crowdGain) return;
  const target = muted ? 0 : 0.03 + Math.min(0.16, level);
  crowdGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
}
export function toggleMute() { muted = !muted; setCrowd(0); return muted; }
function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur + 0.02);
}
export function kickSound(power = 0.5) { tone(120 + power * 60, 0.12, 'sine', 0.12 + power * 0.16, 48); }
export function bounceSound() { tone(210, 0.07, 'triangle', 0.05, 130); }
export function whistleSound(times = 1) {
  for (let i = 0; i < times; i++) setTimeout(() => tone(2350, 0.22, 'square', 0.028, 2250), i * 300);
}
export function goalSound() {
  setCrowd(0.2);
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.09), i * 110));
  setTimeout(() => setCrowd(0.02), 2600);
}
export function saveSound() { tone(340, 0.16, 'triangle', 0.08, 190); }
