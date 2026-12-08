// Volcano Ash Derby — shared constants: pitch geometry, kits, match length.
export const VIEW = { w: 1280, h: 480 };
export const PITCH = { x: 86, y: 118, w: 1108, h: 316 };
export const GOAL = { mouth: 104, depth: 34 };
export const MATCH_SECONDS = 150; // a full 90 minutes squeezed into 2:30 of play
export const TEAMS = [
  {
    id: 'bromo', short: 'BRO', name: 'Bromo Embers', attack: 1,
    shirt: '#e33b2e', shirtDark: '#8f1d16', shorts: '#1c1c26', socks: '#f4f1e6',
    skin: ['#8a5a3b', '#c98a5a', '#6e452a', '#e0aa7e'],
  },
  {
    id: 'kelud', short: 'KEL', name: 'Kelud Rhinos', attack: -1,
    shirt: '#0e9aa7', shirtDark: '#076670', shorts: '#f2c14e', socks: '#123a4a',
    skin: ['#c98a5a', '#8a5a3b', '#e0aa7e', '#6e452a'],
  },
];
// 7v7 formation in normalised pitch space (x toward the goal you attack).
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50, pace: 0.82 },
  { role: 'DF', x: 0.20, y: 0.24, pace: 0.94 },
  { role: 'DF', x: 0.17, y: 0.52, pace: 0.92 },
  { role: 'DF', x: 0.20, y: 0.78, pace: 0.94 },
  { role: 'MF', x: 0.40, y: 0.34, pace: 1.00 },
  { role: 'MF', x: 0.40, y: 0.68, pace: 1.00 },
  { role: 'FW', x: 0.58, y: 0.50, pace: 1.08 },
];
export const NAMES = [
  ['Raka', 'Dimas', 'Yoga', 'Bima', 'Arka', 'Galang', 'Fajar'],
  ['Seno', 'Rizal', 'Tegar', 'Wira', 'Bagas', 'Ilham', 'Dewa'],
];
export const DIFFICULTY = [
  { label: 'Friendly', aiPace: 0.86, press: 0.55, shotErr: 46 },
  { label: 'League', aiPace: 0.97, press: 0.8, shotErr: 48 },
  { label: 'Final', aiPace: 1.06, press: 1.0, shotErr: 18 },
];
export const COMMENTARY = {
  kickoff: 'Kick-off under the ash cloud — the crater rumbles approval.',
  pass: 'Neat triangles, the Embers are stroking it about.',
  through: 'Threaded through the line! The crowd rises.',
  tackle: 'Crunching challenge — the ball breaks loose.',
  save: 'The keeper throws a glove at it! What a stop.',
  post: 'Off the woodwork! The whole stand gasps.',
  goal: 'GOAL! The volcano end erupts in red smoke!',
  conceded: 'Goal for the Rhinos — silence at the crater end.',
  corner: 'Corner ball, big men up from the back.',
  throwin: 'Throw-in, taken quickly.',
  goalkick: 'Goal kick, the keeper waves everyone up.',
  fulltime: 'Full time! The ash settles on a famous night.',
};
