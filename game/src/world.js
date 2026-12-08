// Match world: players, ball physics, team AI, rules and the match clock.
// Pure simulation — rendering and input live in their own modules.
import { PITCH, GOAL, MATCH_SECONDS, TEAMS, FORMATION, NAMES, DIFFICULTY, COMMENTARY } from './config.js';
import { kickSound, bounceSound, whistleSound, goalSound, saveSound, setCrowd } from './audio.js';

const cx = PITCH.x + PITCH.w / 2;
const cy = PITCH.y + PITCH.h / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
let seed = 7;
export function setSeed(n) { seed = n >>> 0 || 7; }
function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

function makePlayer(team, i) {
  const f = FORMATION[i];
  const dir = TEAMS[team].attack;
  const homeX = cx + dir * (f.x - 0.5) * PITCH.w;
  const homeY = PITCH.y + f.y * PITCH.h;
  return {
    team, idx: i, role: f.role, name: NAMES[team][i], pace: f.pace,
    x: homeX, y: homeY, homeX, homeY, vx: 0, vy: 0,
    face: dir, phase: rand() * 6.28, stamina: 1, dive: 0, diveDir: 0,
    kickCd: 0, think: rand() * 0.4, lunge: 0,
  };
}
export function createMatch(difficulty = 1) {
  const state = {
    mode: 'title', paused: false, difficulty,
    players: [], ball: { x: cx, y: cy, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, spin: 0 },
    score: [0, 0], clock: 0, selected: 6, charge: 0, charging: false,
    banner: '', bannerSub: '', bannerT: 0, commentary: COMMENTARY.kickoff,
    stats: { shots: [0, 0], passes: [0, 0], tackles: [0, 0], possession: [0, 0] },
    particles: [], shake: 0, goalT: 0, restartT: 0, scorer: '',
    crowdHeat: 0.02, time: 0,
  };
  for (let t = 0; t < 2; t++) for (let i = 0; i < 7; i++) state.players.push(makePlayer(t, i));
  resetKickoff(state, 0);
  return state;
}
export function resetKickoff(state, teamWithBall) {
  for (const p of state.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.dive = 0; p.lunge = 0;
  }
  const fw = state.players[teamWithBall * 7 + 6];
  fw.x = cx - TEAMS[teamWithBall].attack * 14; fw.y = cy;
  Object.assign(state.ball, { x: cx, y: cy, vx: 0, vy: 0, z: 0, vz: 0, owner: fw, lastTouch: teamWithBall });
  state.selected = 6; state.charge = 0; state.charging = false;
}
export function startMatch(state) {
  state.score = [0, 0]; state.clock = 0; state.mode = 'play'; state.paused = false;
  state.stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0], possession: [0, 0] };
  for (const p of state.players) p.stamina = 1;
  resetKickoff(state, 0);
  say(state, COMMENTARY.kickoff);
  whistleSound(1);
}
function say(state, text) { state.commentary = text; }
function banner(state, main, sub, seconds = 2.2) {
  state.banner = main; state.bannerSub = sub; state.bannerT = seconds;
}
export function matchMinute(state) {
  return Math.min(90, Math.floor((state.clock / MATCH_SECONDS) * 90));
}
export function clockText(state) {
  const total = Math.min(90 * 60, Math.floor((state.clock / MATCH_SECONDS) * 90 * 60));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
function goalX(team) { return team === 0 ? PITCH.x + PITCH.w : PITCH.x; }
function ownGoalX(team) { return team === 0 ? PITCH.x : PITCH.x + PITCH.w; }

function kickBall(state, player, tx, ty, power, lift = 0) {
  const b = state.ball;
  const dx = tx - b.x, dy = ty - b.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  b.vx = (dx / d) * power; b.vy = (dy / d) * power;
  b.vz = lift; b.owner = null; b.lastTouch = player.team;
  player.kickCd = 0.35;
  kickSound(clamp(power / 900, 0.15, 1));
}
function bestPassTarget(state, player, through) {
  const dir = TEAMS[player.team].attack;
  let best = null, bestScore = -1e9;
  for (const mate of state.players) {
    if (mate.team !== player.team || mate === player || mate.role === 'GK') continue;
    const ahead = (mate.x - player.x) * dir;
    const openness = Math.min(...state.players.filter((q) => q.team !== player.team).map((q) => dist(mate, q)));
    const score = ahead * 1.4 + openness * 1.1 - dist(player, mate) * 0.35 + (through ? ahead * 0.8 : 0);
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}
export function passBall(state, player, through = false) {
  const mate = bestPassTarget(state, player, through);
  if (!mate) return;
  const dir = TEAMS[player.team].attack;
  const tx = mate.x + (through ? dir * 95 : mate.vx * 0.35);
  const ty = mate.y + (through ? (mate.y < cy ? 26 : -26) : mate.vy * 0.35);
  const d = Math.hypot(tx - state.ball.x, ty - state.ball.y);
  kickBall(state, player, tx, ty, clamp(d * 2.6, 260, through ? 620 : 520), through ? 90 : 0);
  state.stats.passes[player.team]++;
  say(state, through ? COMMENTARY.through : COMMENTARY.pass);
}
export function shootBall(state, player, tx, ty, power01) {
  const err = player.team === 0 ? 6 : DIFFICULTY[state.difficulty].shotErr;
  const aimY = ty + (rand() - 0.5) * err * (0.4 + power01);
  kickBall(state, player, tx, aimY, 560 + power01 * 520, 120 + power01 * 240);
  state.stats.shots[player.team]++;
  state.crowdHeat = Math.min(0.18, state.crowdHeat + 0.08);
}
function nearestToBall(state, team, excludeGk = true) {
  let best = null, bd = 1e9;
  for (const p of state.players) {
    if (p.team !== team || (excludeGk && p.role === 'GK')) continue;
    const d = dist(p, state.ball);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const want = Math.min(speed, d * 4);
  p.vx += ((dx / d) * want - p.vx) * Math.min(1, dt * 7);
  p.vy += ((dy / d) * want - p.vy) * Math.min(1, dt * 7);
  if (Math.abs(dx) > 6) p.face = dx > 0 ? 1 : -1;
}
function integratePlayer(state, p, dt) {
  p.x = clamp(p.x + p.vx * dt, PITCH.x - 26, PITCH.x + PITCH.w + 26);
  p.y = clamp(p.y + p.vy * dt, PITCH.y - 14, PITCH.y + PITCH.h + 14);
  p.phase += Math.hypot(p.vx, p.vy) * dt * 0.055;
  p.kickCd = Math.max(0, p.kickCd - dt);
  p.dive = Math.max(0, p.dive - dt * 1.6);
  p.lunge = Math.max(0, p.lunge - dt * 3);
  if (state.ball.owner !== p) p.stamina = clamp(p.stamina + dt * 0.045, 0, 1);
}
function aiThink(state, p, dt) {
  const b = state.ball;
  const diff = DIFFICULTY[state.difficulty];
  const myTeamHasBall = b.owner && b.owner.team === p.team;
  const iAmOwner = b.owner === p;
  const speed = 196 * p.pace * (p.team === 1 ? diff.aiPace : 0.98) * (0.72 + p.stamina * 0.28);
  if (p.role === 'GK') {
    const gx = ownGoalX(p.team) + TEAMS[p.team].attack * 26;
    const ty = clamp(cy + (b.y - cy) * 0.62, cy - GOAL.mouth / 2 + 8, cy + GOAL.mouth / 2 - 8);
    moveToward(p, gx, ty, 240, dt);
    const ballComing = Math.sign(b.vx) === -TEAMS[p.team].attack && Math.abs(b.x - gx) < 210;
    if (ballComing && Math.abs(b.y - p.y) > 26 && p.dive <= 0) {
      p.dive = 1; p.diveDir = b.y > p.y ? 1 : -1;
    }
    if (iAmOwner) {
      p.think -= dt;
      if (p.think <= 0) { passBall(state, p, true); p.think = 1; }
    }
    return;
  }
  if (iAmOwner) {
    const gx = goalX(p.team);
    const lane = cy + Math.sin(state.time * 0.7 + p.idx) * 70;
    moveToward(p, gx, lane, speed * (p.stamina > 0.25 ? 1.04 : 0.88), dt);
    p.stamina = clamp(p.stamina - dt * 0.05, 0, 1);
    p.think -= dt;
    const pressure = Math.min(...state.players.filter((q) => q.team !== p.team).map((q) => dist(p, q)));
    const range = Math.abs(gx - p.x);
    if (range < 305 && Math.abs(p.y - cy) < 155 && p.think <= 0.25) {
      shootBall(state, p, gx, cy + (p.y < cy ? 34 : -34), 0.55 + rand() * 0.4);
      p.think = 1.2;
    } else if (p.think <= 0 && (pressure < 82 || rand() < 0.4)) {
      passBall(state, p, rand() < 0.3);
      p.think = 0.9 + rand() * 0.8;
    }
    return;
  }
  const presser = nearestToBall(state, p.team);
  const second = state.players
    .filter((q) => q.team === p.team && q.role !== 'GK' && q !== presser)
    .sort((a, z) => dist(a, b) - dist(z, b))[0];
  if (!myTeamHasBall && p === presser && b.owner) {
    moveToward(p, b.x + b.vx * 0.12, b.y + b.vy * 0.12, speed * (0.98 + diff.press * 0.3), dt);
    p.stamina = clamp(p.stamina - dt * 0.07, 0, 1);
    if (dist(p, b) < 34 && p.kickCd <= 0 && rand() < 0.09) tackle(state, p);
    return;
  }
  if (!myTeamHasBall && p === second && b.owner) {
    const gx = ownGoalX(p.team);
    const danger = Math.abs(b.x - gx) < PITCH.w * 0.38;
    if (danger) {
      moveToward(p, b.x, b.y, speed * 1.08, dt);
      if (dist(p, b) < 32 && p.kickCd <= 0 && rand() < 0.07) tackle(state, p);
    } else {
      moveToward(p, (b.x + gx) / 2, (b.y + cy) / 2, speed * 0.92, dt);
    }
    return;
  }
  if (!b.owner && p === presser) {
    moveToward(p, b.x + b.vx * 0.22, b.y + b.vy * 0.22, speed * 1.02, dt);
    return;
  }
  const shiftX = (b.x - cx) * (myTeamHasBall ? 0.34 : 0.2);
  const shiftY = (b.y - cy) * 0.24;
  const runX = myTeamHasBall && p.role !== 'DF' ? TEAMS[p.team].attack * 46 : 0;
  moveToward(p, p.homeX + shiftX + runX, p.homeY + shiftY, speed * 0.86, dt);
}
function tackle(state, p) {
  const b = state.ball;
  if (!b.owner || b.owner.team === p.team) return;
  p.lunge = 1;
  state.stats.tackles[p.team]++;
  if (rand() < 0.78) {
    const former = b.owner;
    former.kickCd = 0.65;
    if (rand() < 0.62) {
      b.owner = p;
      if (p.team === 0) state.selected = p.idx;
    } else {
      b.owner = null;
      b.vx = TEAMS[p.team].attack * (170 + rand() * 190);
      b.vy = (rand() - 0.5) * 320;
    }
    b.lastTouch = p.team;
    say(state, COMMENTARY.tackle);
    bounceSound();
  } else {
    p.kickCd = 0.7;
  }
}
function humanControl(state, input, dt) {
  const b = state.ball;
  let me = state.players[state.selected];
  if (b.owner && b.owner.team === 0) { me = b.owner; state.selected = me.idx; }
  else if (!b.owner || b.owner.team === 1) {
    const near = nearestToBall(state, 0);
    if (near && dist(near, b) < dist(me, b) - 130) { me = near; state.selected = me.idx; }
  }
  if (input.pressed.has('q')) {
    const squad = state.players.slice(0, 7).filter((p) => p.role !== 'GK')
      .sort((a, z) => dist(a, b) - dist(z, b));
    const at = squad.indexOf(me);
    me = squad[(at + 1) % squad.length] || me;
    state.selected = me.idx;
  }
  const sprinting = input.sprint && me.stamina > 0.04 && (input.moveX || input.moveY);
  const speed = 232 * me.pace * (sprinting ? 1.38 : 1) * (0.74 + me.stamina * 0.26);
  if (sprinting) me.stamina = clamp(me.stamina - dt * 0.16, 0, 1);
  if (input.moveX || input.moveY) {
    const len = Math.hypot(input.moveX, input.moveY);
    me.vx += ((input.moveX / len) * speed - me.vx) * Math.min(1, dt * 10);
    me.vy += ((input.moveY / len) * speed - me.vy) * Math.min(1, dt * 10);
    if (input.moveX) me.face = input.moveX;
  } else { me.vx *= Math.pow(0.0018, dt); me.vy *= Math.pow(0.0018, dt); }
  const mine = b.owner === me;
  if (mine && (input.pressed.has('j') || input.pressed.has(' '))) passBall(state, me, false);
  if (mine && input.pressed.has('l')) passBall(state, me, true);
  const wantCharge = mine && (input.mouse.down || input.keys.has('k'));
  if (wantCharge) {
    state.charging = true;
    state.charge = clamp(state.charge + dt * 1.5, 0, 1);
  } else if (state.charging) {
    if (mine) shootBall(state, me, input.mouse.x, input.mouse.y, 0.25 + state.charge * 0.75);
    state.charging = false; state.charge = 0;
  }
  if (!mine && (input.pressed.has('j') || input.pressed.has(' ')) && dist(me, b) < 52) tackle(state, me);
  return me;
}
function ballPhysics(state, dt) {
  const b = state.ball;
  if (b.owner) {
    const o = b.owner;
    const lead = 17 + Math.hypot(o.vx, o.vy) * 0.045;
    const tx = o.x + o.face * lead;
    const ty = o.y + 9 + Math.sin(o.phase * 2) * 2;
    b.x += (tx - b.x) * Math.min(1, dt * 16);
    b.y += (ty - b.y) * Math.min(1, dt * 16);
    b.z = Math.max(0, b.z - dt * 300); b.vx = o.vx; b.vy = o.vy;
    state.stats.possession[o.team] += dt;
    return;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z += b.vz * dt; b.vz -= 620 * dt;
  if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 130 ? -b.vz * 0.42 : 0; }
  const friction = b.z > 2 ? 0.35 : 1.55;
  const damp = Math.exp(-friction * dt);
  b.vx *= damp; b.vy *= damp;
  b.spin += Math.hypot(b.vx, b.vy) * dt * 0.05;
  // Posts: four circles that ring when struck.
  for (const gx of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const gy of [cy - GOAL.mouth / 2, cy + GOAL.mouth / 2]) {
      const d = Math.hypot(b.x - gx, b.y - gy);
      if (d < 11 && b.z < 46) {
        const nx = (b.x - gx) / (d || 1), ny = (b.y - gy) / (d || 1);
        const dot = b.vx * nx + b.vy * ny;
        b.vx = (b.vx - 2 * dot * nx) * 0.72;
        b.vy = (b.vy - 2 * dot * ny) * 0.72;
        b.x = gx + nx * 12; b.y = gy + ny * 12;
        say(state, COMMENTARY.post); bounceSound(); state.shake = 3;
      }
    }
  }
  // Pickups and keeper saves.
  for (const p of state.players) {
    if (p.kickCd > 0.12) continue;
    const reach = p.role === 'GK' ? 40 + p.dive * 38 : 21;
    const px = p.x, py = p.y + (p.role === 'GK' ? p.diveDir * p.dive * 34 : 0);
    if (Math.hypot(b.x - px, b.y - py) < reach && b.z < 52) {
      const speed = Math.hypot(b.vx, b.vy);
      if (p.role === 'GK' && speed > 330) {
        b.vx = TEAMS[p.team].attack * (190 + rand() * 170);
        b.vy = (b.y < cy ? -1 : 1) * (150 + rand() * 190);
        b.vz = 130; b.lastTouch = p.team;
        say(state, COMMENTARY.save); saveSound(); state.crowdHeat = 0.14;
      } else if (speed < 640 || p.role === 'GK') {
        b.owner = p; b.lastTouch = p.team; b.vz = 0; b.z = 0;
        if (p.team === 0) state.selected = p.idx;
      }
      break;
    }
  }
  checkBoundaries(state);
}
function restartBall(state, team, x, y, label) {
  const taker = nearestToBall(state, team) || state.players[team * 7 + 6];
  taker.x = clamp(x, PITCH.x + 8, PITCH.x + PITCH.w - 8);
  taker.y = clamp(y, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  Object.assign(state.ball, { x: taker.x, y: taker.y, vx: 0, vy: 0, z: 0, vz: 0, owner: taker, lastTouch: team });
  say(state, label);
  state.restartT = 0.8;
}
function checkBoundaries(state) {
  const b = state.ball;
  const inMouth = Math.abs(b.y - cy) < GOAL.mouth / 2;
  if (b.x > PITCH.x + PITCH.w + 8 && inMouth && b.z < 58) return goalScored(state, 0);
  if (b.x < PITCH.x - 8 && inMouth && b.z < 58) return goalScored(state, 1);
  if (b.y < PITCH.y - 8 || b.y > PITCH.y + PITCH.h + 8) {
    const team = b.lastTouch === 0 ? 1 : 0;
    restartBall(state, team, clamp(b.x, PITCH.x + 40, PITCH.x + PITCH.w - 40),
      b.y < cy ? PITCH.y + 12 : PITCH.y + PITCH.h - 12, COMMENTARY.throwin);
    return;
  }
  if (b.x < PITCH.x - 10 || b.x > PITCH.x + PITCH.w + 10) {
    const defending = b.x < cx ? 0 : 1;
    if (b.lastTouch === defending) {
      const team = defending === 0 ? 1 : 0;
      restartBall(state, team, b.x < cx ? PITCH.x + 22 : PITCH.x + PITCH.w - 22,
        b.y < cy ? PITCH.y + 18 : PITCH.y + PITCH.h - 18, COMMENTARY.corner);
    } else {
      restartBall(state, defending, ownGoalX(defending) + TEAMS[defending].attack * 74, cy, COMMENTARY.goalkick);
    }
  }
}
function goalScored(state, team) {
  state.score[team]++;
  state.mode = 'goal'; state.goalT = 3.1; state.shake = 6;
  state.scorer = state.ball.lastTouch === team
    ? (state.players.find((p) => p.team === team && p.role === 'FW') || {}).name || ''
    : 'Own goal';
  banner(state, team === 0 ? 'GOAL!' : 'GOAL — RHINOS',
    `${TEAMS[0].short} ${state.score[0]} – ${state.score[1]} ${TEAMS[1].short}   ·   ${matchMinute(state)}'  ${state.scorer}`, 3);
  say(state, team === 0 ? COMMENTARY.goal : COMMENTARY.conceded);
  goalSound(); whistleSound(1);
  for (let i = 0; i < 130; i++) {
    state.particles.push({
      x: cx + (rand() - 0.5) * 700, y: PITCH.y - 30 - rand() * 60,
      vx: (rand() - 0.5) * 90, vy: 60 + rand() * 150,
      life: 2.4 + rand() * 1.4, hue: [8, 44, 184, 0][i % 4], size: 3 + rand() * 5, rot: rand() * 6.28,
    });
  }
}
export function updateWorld(state, input, dt) {
  state.time += dt;
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.shake = Math.max(0, state.shake - dt * 14);
  state.crowdHeat = Math.max(0.02, state.crowdHeat - dt * 0.03);
  setCrowd(state.crowdHeat + (state.ball.owner && state.ball.owner.team === 0 ? 0.015 : 0));
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt; pt.rot += dt * 5; pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  if (state.mode === 'goal') {
    state.goalT -= dt;
    state.clock = Math.min(MATCH_SECONDS, state.clock + dt);
    for (const p of state.players) {
      const celebrate = p.team === (state.ball.lastTouch);
      moveToward(p, p.x + (celebrate ? Math.sin(state.time * 6 + p.idx) * 30 : 0), p.y, celebrate ? 60 : 20, dt);
      integratePlayer(state, p, dt);
    }
    if (state.goalT <= 0) {
      if (state.clock >= MATCH_SECONDS) return finishMatch(state);
      state.mode = 'play';
      resetKickoff(state, state.ball.lastTouch === 0 ? 1 : 0);
    }
    return;
  }
  if (state.mode !== 'play' || state.paused) return;
  state.clock += dt;
  state.restartT = Math.max(0, state.restartT - dt);
  if (state.clock >= MATCH_SECONDS) return finishMatch(state);
  const me = humanControl(state, input, dt);
  for (const p of state.players) {
    if (p !== me) aiThink(state, p, dt);
    integratePlayer(state, p, dt);
  }
  ballPhysics(state, dt);
}
function finishMatch(state) {
  state.mode = 'fulltime';
  state.clock = MATCH_SECONDS;
  const [a, b] = state.score;
  banner(state, 'FULL TIME', a === b ? 'Honours even under the ash' :
    `${a > b ? TEAMS[0].name : TEAMS[1].name} take the derby`, 999);
  say(state, COMMENTARY.fulltime);
  whistleSound(3); setCrowd(0.1);
}
// Deterministic poses for the maker's screenshots: real states of this world.
export function setShotPose(state, shot) {
  startMatch(state);
  state.mode = 'play';
  const place = (team, idx, fx, fy) => {
    const p = state.players[team * 7 + idx];
    p.x = PITCH.x + fx * PITCH.w; p.y = PITCH.y + fy * PITCH.h;
    p.vx = 0; p.vy = 0; return p;
  };
  if (shot === 'cover' || shot === 'attack') {
    state.score = [2, 1]; state.clock = MATCH_SECONDS * (shot === 'cover' ? 0.74 : 0.865);
    state.stats = { shots: [9, 6], passes: [84, 61], tackles: [7, 9], possession: [58, 42] };
    place(0, 0, 0.05, 0.5); place(0, 1, 0.3, 0.22); place(0, 2, 0.34, 0.55);
    place(0, 3, 0.3, 0.82); place(0, 4, 0.55, 0.3); place(0, 5, 0.6, 0.72);
    const fw = place(0, 6, 0.76, 0.47); fw.face = 1;
    place(1, 0, 0.945, 0.44); place(1, 1, 0.8, 0.3); place(1, 2, 0.84, 0.62);
    place(1, 3, 0.78, 0.82); place(1, 4, 0.66, 0.44); place(1, 5, 0.7, 0.66);
    place(1, 6, 0.45, 0.5);
    state.selected = 6;
    if (shot === 'cover') {
      Object.assign(state.ball, { x: fw.x + 22, y: fw.y + 10, vx: 0, vy: 0, z: 0, owner: fw, lastTouch: 0 });
      state.charge = 0.62; state.charging = true;
      say(state, 'Fajar shapes to shoot — the crater end holds its breath…');
    } else {
      const gk = state.players[7]; gk.dive = 0.95; gk.diveDir = -1;
      Object.assign(state.ball, {
        x: PITCH.x + PITCH.w * 0.9, y: cy - 30, vx: 640, vy: -60, z: 34, vz: 60, owner: null, lastTouch: 0,
      });
      say(state, COMMENTARY.save);
    }
  } else if (shot === 'goal') {
    state.score = [3, 1]; state.clock = MATCH_SECONDS * 0.936;
    state.stats = { shots: [11, 6], passes: [96, 68], tackles: [8, 10], possession: [61, 39] };
    place(0, 6, 0.82, 0.42); place(0, 4, 0.7, 0.6); place(0, 5, 0.74, 0.28);
    Object.assign(state.ball, { x: PITCH.x + PITCH.w + 16, y: cy - 18, vx: 0, vy: 0, z: 6, owner: null, lastTouch: 0 });
    state.mode = 'goal'; state.goalT = 3; state.scorer = 'Fajar';
    banner(state, 'GOAL!', `BRO 3 – 1 KEL   ·   84'  Fajar`, 3);
    say(state, COMMENTARY.goal);
    for (let i = 0; i < 150; i++) {
      state.particles.push({
        x: 180 + rand() * 920, y: 90 + rand() * 260, vx: (rand() - 0.5) * 60,
        vy: 30 + rand() * 90, life: 3, hue: [8, 44, 184, 0][i % 4], size: 3 + rand() * 5, rot: rand() * 6.28,
      });
    }
  } else if (shot === 'fulltime') {
    state.score = [3, 1];
    state.stats = { shots: [11, 6], passes: [104, 73], tackles: [9, 11], possession: [62, 38] };
    const fw = place(0, 6, 0.86, 0.66);
    Object.assign(state.ball, { x: fw.x + 24, y: fw.y + 10, vx: 0, vy: 0, z: 0, owner: fw, lastTouch: 0 });
    finishMatch(state);
  }
  return state;
}
