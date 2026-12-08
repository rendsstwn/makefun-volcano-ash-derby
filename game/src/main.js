// Entry point: canvas setup, fixed-step loop, menus and screenshot poses.
import { VIEW } from './config.js';
import { createMatch, startMatch, updateWorld, setShotPose, setSeed } from './world.js';
import { drawGame } from './render.js';
import { attachInput, pollInput, input, endFrameInput } from './input.js';
import { ensureAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
setSeed(Number(params.get('seed') || 7));
const state = createMatch(1);
const shot = params.get('shot');
if (shot) setShotPose(state, shot);

function toView(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.w, rect.height / VIEW.h);
  const ox = rect.left + (rect.width - VIEW.w * scale) / 2;
  const oy = rect.top + (rect.height - VIEW.h * scale) / 2;
  return {
    x: Math.max(0, Math.min(VIEW.w, (event.clientX - ox) / scale)),
    y: Math.max(0, Math.min(VIEW.h, (event.clientY - oy) / scale)),
  };
}
attachInput(canvas, toView);
canvas.addEventListener('mousedown', () => {
  ensureAudio();
  if (state.mode === 'title' || state.mode === 'fulltime') startMatch(state);
});
window.addEventListener('keydown', () => ensureAudio());

function handleMenus() {
  const p = input.pressed;
  if (p.has('m')) toggleMute();
  if (p.has('1')) state.difficulty = 0;
  if (p.has('2')) state.difficulty = 1;
  if (p.has('3')) state.difficulty = 2;
  if ((state.mode === 'title' || state.mode === 'fulltime') && (p.has('enter') || p.has('r'))) {
    startMatch(state);
  } else if (state.mode === 'play' && p.has('p')) {
    state.paused = !state.paused;
  } else if ((state.mode === 'play' || state.mode === 'goal') && p.has('r')) {
    startMatch(state);
  }
}
let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  pollInput();
  handleMenus();
  if (shot) {
    drawGame(ctx, state, { x: 1085, y: 240 });
    endFrameInput();
    return;
  }
  acc += dt;
  const step = 1 / 60;
  let guard = 0;
  while (acc >= step && guard < 6) {
    updateWorld(state, input, step);
    acc -= step; guard++;
  }
  drawGame(ctx, state, input.mouse);
  const label = state.mode === 'fulltime' ? 'Full time' : state.mode === 'title' ? 'Title screen' : 'Match in play';
  status.textContent = `${label}. Bromo Embers ${state.score[0]}, Kelud Rhinos ${state.score[1]}. ${state.commentary}`;
  endFrameInput();
}
requestAnimationFrame(frame);
