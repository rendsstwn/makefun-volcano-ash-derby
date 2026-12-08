// Rendering: dusk volcano stadium, striped pitch, depth-shaded players,
// scoreboard, clock, commentary ticker and match overlays. Canvas 2D only.
import { VIEW, PITCH, GOAL, TEAMS, DIFFICULTY } from './config.js';
import { clockText, matchMinute } from './world.js';

const cy = PITCH.y + PITCH.h / 2;
function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawBackdrop(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, '#1b1440'); sky.addColorStop(0.55, '#5b2450'); sky.addColorStop(1, '#c65a35');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Twin volcano silhouettes with glowing craters.
  for (const [vx, vw, vh] of [[210, 430, 96], [1030, 500, 104]]) {
    ctx.fillStyle = '#241a3d';
    ctx.beginPath();
    ctx.moveTo(vx - vw / 2, 128); ctx.lineTo(vx - 34, 128 - vh);
    ctx.lineTo(vx + 34, 128 - vh); ctx.lineTo(vx + vw / 2, 128); ctx.closePath(); ctx.fill();
    const glow = ctx.createRadialGradient(vx, 128 - vh, 2, vx, 128 - vh, 52);
    glow.addColorStop(0, 'rgba(255,150,60,0.95)'); glow.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.ellipse(vx, 128 - vh, 52, 15, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,90,0.9)';
    ctx.beginPath(); ctx.ellipse(vx, 128 - vh, 26, 6, 0, 0, 6.29); ctx.fill();
  }
  // Drifting ash.
  ctx.fillStyle = 'rgba(240,230,220,0.5)';
  for (let i = 0; i < 70; i++) {
    const ax = (hash(i) * VIEW.w + state.time * (9 + hash(i + 90) * 16)) % VIEW.w;
    const ay = (hash(i + 40) * 300 + state.time * (7 + hash(i + 7) * 12)) % 460;
    ctx.beginPath(); ctx.arc(ax, ay, 1 + hash(i + 3) * 1.7, 0, 6.29); ctx.fill();
  }
  drawStands(ctx, state);
  drawFloodlight(ctx, 64); drawFloodlight(ctx, VIEW.w - 64);
}
function drawStands(ctx, state) {
  const top = 66, height = 48;
  const grad = ctx.createLinearGradient(0, top, 0, top + height);
  grad.addColorStop(0, '#2c2148'); grad.addColorStop(1, '#191230');
  ctx.fillStyle = grad; ctx.fillRect(0, top, VIEW.w, height);
  const bounce = state.mode === 'goal' ? 3.2 : 1 + state.crowdHeat * 14;
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 150; i++) {
      const x = 8 + i * 8.55 + (row % 2) * 4;
      const y = top + 8 + row * 10 + Math.sin(state.time * 5 + i * 0.7 + row) * bounce * hash(i + row * 31);
      const pick = hash(i * 3 + row * 101);
      ctx.fillStyle = pick < 0.34 ? '#e33b2e' : pick < 0.55 ? '#f2c14e' : pick < 0.72 ? '#0e9aa7' : '#d9d4e8';
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.29); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(10,6,24,0.88)'; ctx.fillRect(0, top + height - 15, VIEW.w, 15);
  ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('B R O M O   E M B E R S', 250, top + height - 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('★  VOLCANO ASH DERBY  ★', 640, top + height - 4);
  ctx.fillStyle = '#8fe3ea';
  ctx.fillText('K E L U D   R H I N O S', 1030, top + height - 4);
}
function drawFloodlight(ctx, x) {
  ctx.strokeStyle = '#0f0b22'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, 128); ctx.lineTo(x, 26); ctx.stroke();
  const glow = ctx.createRadialGradient(x, 22, 2, x, 22, 86);
  glow.addColorStop(0, 'rgba(255,246,200,0.85)'); glow.addColorStop(1, 'rgba(255,246,200,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, 22, 86, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff6cf';
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    ctx.beginPath(); ctx.arc(x - 13 + c * 13, 16 + r * 12, 4.6, 0, 6.29); ctx.fill();
  }
}
function drawPitch(ctx) {
  ctx.fillStyle = '#14532d'; ctx.fillRect(0, 114, VIEW.w, VIEW.h - 114);
  const apron = ctx.createLinearGradient(0, 114, 0, VIEW.h);
  apron.addColorStop(0, 'rgba(255,190,120,0.16)'); apron.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = apron; ctx.fillRect(0, 114, VIEW.w, VIEW.h - 114);
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#1d7a3a' : '#239447';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  const sheen = ctx.createLinearGradient(0, PITCH.y, 0, PITCH.y + PITCH.h);
  sheen.addColorStop(0, 'rgba(255,220,160,0.20)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(0,40,16,0.30)');
  ctx.fillStyle = sheen; ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.94)'; ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath(); ctx.moveTo(640, PITCH.y); ctx.lineTo(640, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(640, cy, 58, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(640, cy, 4, 0, 6.29); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 132), cy - 104, 132, 208);
    ctx.strokeRect(Math.min(gx, gx + dir * 52), cy - 52, 52, 104);
    ctx.beginPath(); ctx.arc(gx + dir * 92, cy, 4, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 132, cy, 46, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  for (const [x, y, a0] of [[PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, Math.PI * 1.5]]) {
    ctx.beginPath(); ctx.arc(x, y, 13, a0, a0 + Math.PI / 2); ctx.stroke();
  }
  drawGoal(ctx, PITCH.x, -1); drawGoal(ctx, PITCH.x + PITCH.w, 1);
}
function drawGoal(ctx, gx, dir) {
  const top = cy - GOAL.mouth / 2, bottom = cy + GOAL.mouth / 2;
  const back = gx + dir * GOAL.depth;
  ctx.fillStyle = 'rgba(235,245,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(gx, top); ctx.lineTo(back, top + 12); ctx.lineTo(back, bottom - 12); ctx.lineTo(gx, bottom);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    ctx.beginPath(); ctx.moveTo(gx + dir * GOAL.depth * t, top + 12 * t);
    ctx.lineTo(gx + dir * GOAL.depth * t, bottom - 12 * t); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx, top + (bottom - top) * t);
    ctx.lineTo(back, top + 12 + (bottom - top - 24) * t); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bottom); ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  for (const y of [top, bottom]) { ctx.beginPath(); ctx.arc(gx, y, 5, 0, 6.29); ctx.fill(); }
}
function drawPlayer(ctx, p, state) {
  const kit = TEAMS[p.team];
  const speed = Math.hypot(p.vx, p.vy);
  const run = Math.min(1, speed / 190);
  const swing = Math.sin(p.phase) * (4 + run * 8);
  const bob = Math.abs(Math.sin(p.phase)) * run * 2.4;
  const diveY = p.role === 'GK' ? p.diveDir * p.dive * 30 : 0;
  const x = p.x, y = p.y + diveY;
  ctx.fillStyle = 'rgba(0,30,10,0.38)';
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 17, 15, 5, 0, 0, 6.29); ctx.fill();
  if (p.team === 0 && p.idx === state.selected && state.mode === 'play') {
    ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 19 + Math.sin(state.time * 6) * 2, 7, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, p.x - 20, p.y - 40, 40, 6, 3); ctx.fill();
    ctx.fillStyle = p.stamina > 0.3 ? '#7ee787' : '#ff7b54';
    rr(ctx, p.x - 19, p.y - 39, 38 * p.stamina, 4, 2); ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y - bob);
  if (p.dive > 0.1) ctx.rotate(p.diveDir * p.dive * 1.15);
  if (p.lunge > 0.1) ctx.rotate(p.face * p.lunge * 0.4);
  ctx.lineCap = 'round';
  // Legs + boots.
  for (const s of [-1, 1]) {
    ctx.strokeStyle = kit.skin[p.idx % 4]; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(s * 4, 4); ctx.lineTo(s * 4 + swing * s * p.face, 13); ctx.stroke();
    ctx.strokeStyle = kit.socks; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(s * 4 + swing * s * p.face * 0.7, 10);
    ctx.lineTo(s * 4 + swing * s * p.face, 14); ctx.stroke();
    ctx.fillStyle = '#14141c';
    ctx.beginPath(); ctx.ellipse(s * 4 + swing * s * p.face + p.face * 3, 15.5, 5, 2.6, 0, 0, 6.29); ctx.fill();
  }
  // Shorts and torso with a sash stripe.
  ctx.fillStyle = kit.shorts; rr(ctx, -8, -3, 16, 9, 3); ctx.fill();
  const torso = ctx.createLinearGradient(-9, -22, 9, -2);
  torso.addColorStop(0, kit.shirt); torso.addColorStop(1, kit.shirtDark);
  ctx.fillStyle = torso; rr(ctx, -9.5, -23, 19, 21, 6); ctx.fill();
  ctx.save(); rr(ctx, -9.5, -23, 19, 21, 6); ctx.clip();
  ctx.fillStyle = p.team === 0 ? '#ffd23e' : '#ffffff';
  ctx.beginPath(); ctx.moveTo(-11, -10); ctx.lineTo(11, -20); ctx.lineTo(11, -16); ctx.lineTo(-11, -6);
  ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(p.idx + 1), 0, -11);
  // Arms.
  ctx.strokeStyle = kit.skin[p.idx % 4]; ctx.lineWidth = 4.6;
  for (const s of [-1, 1]) {
    const reach = p.role === 'GK' && p.dive > 0.1 ? 17 : 10;
    ctx.beginPath(); ctx.moveTo(s * 8, -19);
    ctx.lineTo(s * reach, -9 - swing * s * 0.5); ctx.stroke();
    if (p.role === 'GK') {
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath(); ctx.arc(s * reach, -9 - swing * s * 0.5, 4, 0, 6.29); ctx.fill();
    }
  }
  // Head + hair.
  ctx.fillStyle = kit.skin[p.idx % 4];
  ctx.beginPath(); ctx.arc(0, -29, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.idx % 3 === 0 ? '#101018' : '#2b1c12';
  ctx.beginPath(); ctx.arc(0, -31.5, 7, Math.PI, 6.29); ctx.fill();
  ctx.restore();
}
function drawBall(ctx, state) {
  const b = state.ball;
  ctx.fillStyle = 'rgba(0,30,10,0.4)';
  ctx.beginPath(); ctx.ellipse(b.x + 3 + b.z * 0.12, b.y + 8, Math.max(4, 10 - b.z * 0.05), 3.6, 0, 0, 6.29); ctx.fill();
  const y = b.y - b.z;
  const grad = ctx.createRadialGradient(b.x - 3, y - 4, 1, b.x, y, 10);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#c9cedb');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(b.x, y, 9.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,20,40,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#1c1c2e';
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i / 5) * 6.29;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 5.6, y + Math.sin(a) * 5.6, 2.5, 0, 6.29); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(b.x, y, 3, 0, 6.29); ctx.fill();
}
function drawScoreboard(ctx, state) {
  ctx.fillStyle = 'rgba(8,6,22,0.92)'; rr(ctx, 372, 8, 536, 52, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.75)'; ctx.lineWidth = 2; rr(ctx, 372, 8, 536, 52, 12); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAMS[0].shirt; rr(ctx, 388, 17, 16, 16, 4); ctx.fill();
  ctx.fillStyle = TEAMS[1].shirt; rr(ctx, 876, 17, 16, 16, 4); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].short}  ${state.score[0]} – ${state.score[1]}  ${TEAMS[1].short}`, 640, 40);
  ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = '#ffd98a';
  const label = state.mode === 'fulltime' ? 'FULL TIME' : state.mode === 'title' ? 'KICK-OFF SOON' : `${matchMinute(state)}'`;
  ctx.fillText(`${label}   ⏱ ${clockText(state)}`, 640, 56);
  ctx.font = '700 12px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'left'; ctx.fillText('Bromo Embers', 412, 56);
  ctx.textAlign = 'right'; ctx.fillText('Kelud Rhinos', 868, 56);
}
function drawTicker(ctx, state) {
  ctx.fillStyle = 'rgba(8,6,22,0.88)'; rr(ctx, 306, 448, 668, 26, 8); ctx.fill();
  ctx.fillStyle = '#ffd23e'; ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🎙', 318, 466);
  ctx.fillStyle = '#ffffff'; ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.fillText(state.commentary, 346, 466);
  ctx.fillStyle = 'rgba(8,6,22,0.72)'; rr(ctx, 12, 448, 284, 26, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = '600 11.5px system-ui, sans-serif';
  ctx.fillText('WASD move · J pass · L through · hold mouse shoot', 20, 465);
  ctx.fillStyle = 'rgba(8,6,22,0.72)'; rr(ctx, 984, 448, 284, 26, 8); ctx.fill();
  ctx.fillText('Shift sprint · Q switch · P pause · M mute', 996, 465);
}
function drawCharge(ctx, state, mouse) {
  if (!state.charging) return;
  const p = state.players[state.selected];
  ctx.strokeStyle = 'rgba(255,225,77,0.65)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(state.ball.x, state.ball.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 11, 0, 6.29); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; rr(ctx, p.x - 34, p.y - 58, 68, 10, 5); ctx.fill();
  const grad = ctx.createLinearGradient(p.x - 34, 0, p.x + 34, 0);
  grad.addColorStop(0, '#7ee787'); grad.addColorStop(0.65, '#ffd23e'); grad.addColorStop(1, '#ff4d2e');
  ctx.fillStyle = grad; rr(ctx, p.x - 32, p.y - 56, 64 * state.charge, 6, 3); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SHOT POWER', p.x, p.y - 62);
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,7,26,0.9)'; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.8)'; ctx.lineWidth = 2.5; rr(ctx, x, y, w, h, 18); ctx.stroke();
}
function drawTitle(ctx, state) {
  panel(ctx, 330, 128, 620, 252);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText('VOLCANO ASH DERBY', 640, 186);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Bromo Embers  vs  Kelud Rhinos  ·  7-a-side under the crater', 640, 218);
  ctx.font = '600 16px system-ui, sans-serif'; ctx.fillStyle = '#d9d4e8';
  ctx.fillText('WASD / arrows move · Shift sprint (stamina) · J or Space pass', 640, 254);
  ctx.fillText('L through-ball · hold mouse or K to charge, release to shoot', 640, 280);
  ctx.fillText('Q switch player · J tackles when defending · P pause', 640, 306);
  ctx.fillStyle = '#7ee787'; ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`▶  Press ENTER or click to kick off   ·   1/2/3 difficulty: ${DIFFICULTY[state.difficulty].label}`, 640, 348);
}
function drawFullTime(ctx, state) {
  panel(ctx, 400, 132, 480, 238);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 42px system-ui, sans-serif';
  ctx.fillText('FULL TIME', 640, 184);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].short} ${state.score[0]} – ${state.score[1]} ${TEAMS[1].short}`, 640, 224);
  const s = state.stats;
  const poss = Math.round((s.possession[0] / Math.max(1, s.possession[0] + s.possession[1])) * 100);
  ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#d9d4e8';
  ctx.fillText(`Shots ${s.shots[0]} – ${s.shots[1]}    Passes ${s.passes[0]} – ${s.passes[1]}`, 640, 262);
  ctx.fillText(`Tackles ${s.tackles[0]} – ${s.tackles[1]}    Possession ${poss}% – ${100 - poss}%`, 640, 290);
  ctx.fillStyle = '#7ee787'; ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('Press R or ENTER for the rematch', 640, 336);
}
function drawBanner(ctx, state) {
  if (state.bannerT <= 0 || state.mode === 'fulltime') return;
  const pop = 1 + Math.max(0, state.bannerT - 2.6) * 0.35;
  ctx.save(); ctx.translate(640, 238); ctx.scale(pop, pop); ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(90,10,4,0.92)';
  ctx.strokeText(state.banner, 0, 0);
  const grad = ctx.createLinearGradient(0, -70, 0, 10);
  grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.55, '#ffd23e'); grad.addColorStop(1, '#ff7b2e');
  ctx.fillStyle = grad; ctx.fillText(state.banner, 0, 0);
  ctx.font = '800 24px system-ui, sans-serif'; ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(8,6,22,0.9)'; ctx.strokeText(state.bannerSub, 0, 40);
  ctx.fillStyle = '#ffffff'; ctx.fillText(state.bannerSub, 0, 40);
  ctx.restore();
}
export function drawGame(ctx, state, mouse) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((hash(state.time * 60) - 0.5) * state.shake, (hash(state.time * 47) - 0.5) * state.shake);
  }
  drawBackdrop(ctx, state);
  drawPitch(ctx);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, state);
  drawBall(ctx, state);
  for (const pt of state.particles) {
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
    ctx.fillStyle = `hsl(${pt.hue} 90% 60%)`;
    ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
    ctx.restore();
  }
  drawCharge(ctx, state, mouse);
  ctx.restore();
  drawScoreboard(ctx, state);
  drawTicker(ctx, state);
  drawBanner(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'fulltime') drawFullTime(ctx, state);
  if (state.paused && state.mode === 'play') {
    panel(ctx, 490, 196, 300, 92);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px system-ui, sans-serif'; ctx.fillText('PAUSED', 640, 240);
    ctx.font = '600 15px system-ui, sans-serif'; ctx.fillText('P to resume · R to restart', 640, 268);
  }
}
