// Keyboard + mouse input, normalised into one state object the world reads.
export const input = {
  keys: new Set(), pressed: new Set(),
  mouse: { x: 900, y: 276, down: false, clicked: false },
  moveX: 0, moveY: 0, sprint: false,
};
const GAME_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '];
export function attachInput(canvas, toView) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (GAME_KEYS.includes(k)) e.preventDefault();
    if (!e.repeat) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const p = toView(e); input.mouse.x = p.x; input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toView(e); input.mouse.x = p.x; input.mouse.y = p.y;
    input.mouse.down = true; input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
}
export function pollInput() {
  const k = input.keys;
  input.moveX = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
  input.moveY = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
  input.sprint = k.has('shift');
}
export function consumePress(key) {
  if (!input.pressed.has(key)) return false;
  input.pressed.delete(key); return true;
}
export function endFrameInput() { input.pressed.clear(); input.mouse.clicked = false; }
