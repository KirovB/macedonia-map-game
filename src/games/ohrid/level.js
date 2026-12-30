// Builds one trip: Bay of Bones, Ohrid old town, Kaneo. Everything has a fixed place `d` (distance from the start).
export const LANE = 2.9;
export const LANES = [-LANE, 0, LANE];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

export function buildLevel(hard, rain) {
  const items = [], stations = [];
  let d = 13, lane = 1, pearls = 0;
  const G = hard ? 17 : 14; // room to react between two things
  const add = (type, l, at, extra = {}) => { const it = { type, lane: l, x: LANES[l], y: 0, d: at, phase: Math.random() * 6, ...extra }; items.push(it); if (type === 'pearl') pearls++; return it; };
  const row = (l, at, n, y = 0, gap = 2.1) => { for (let i = 0; i < n; i++) add('pearl', l, at + i * gap, { y }); return at + n * gap; };
  // pearls that show how high and how far to jump
  const arc = (l, at, len, h, n) => { for (let i = 0; i < n; i++) { const s = (i + 0.5) / n; add('pearl', l, at - len / 2 + s * len, { y: 4 * h * s * (1 - s) }); } };
  const other = (l) => pick([0, 1, 2].filter((k) => k !== l));
  const next = (l) => (l === 1 ? pick([0, 2]) : 1);

  const P = {
    line() { d = row(lane, d, 5); lane = next(lane); d = row(lane, d + 2.5, 5) + 4; },
    snake() { for (let i = 0; i < 3; i++) { d = row(lane, d, 3) + 1.6; lane = next(lane); } d += 3; },
    rock() { add('rock', lane, d + 6); lane = next(lane); d = row(lane, d + 2, 5) + 4; },
    pair() { const free = next(lane); [0, 1, 2].filter((l) => l !== free).forEach((l) => add('rock', l, d + 8 + Math.random())); lane = free; d = row(free, d + 4, 5) + G * 0.5; },
    slalom() { for (let i = 0; i < 3; i++) { add('rock', lane, d + 5); lane = next(lane); row(lane, d + 3, 3); d += G; } },
    log() { const at = d + 9; add('log', lane, at); arc(lane, at, 8, 1.9, 5); add('rock', other(lane), at + 1); d = at + 11; },
    rope() { const at = d + 10; add('rope', 1, at, { x: 0 }); for (const l of hard ? [lane] : [0, 1, 2]) arc(l, at, 8, 1.9, 5); d = at + 12; },
    ropes() { for (let i = 0; i < 2; i++) { const at = d + 9; add('rope', 1, at, { x: 0 }); arc(lane, at, 8, 1.9, 4); d = at + 7; } d += 7; },
    ramp() { const at = d + 8; add('ramp', lane, at); arc(lane, at + 9.5, 18, 3.9, 9); for (const l of [0, 1, 2]) add('rock', l, at + 9 + (l % 2)); d = at + 25; for (const l of [0, 1, 2]) if (l !== lane) row(l, at - 3, 1); },
    fisher() { add('fisher', lane, d + 13); const l = next(lane); add('rock', l === 1 ? 2 - lane : 1, d + 24); lane = l === 1 ? lane : l; d = row(lane, d + 17, 5) + 6; },
    drift() { const at = d + 10; add('drift', 1, at); arc(1, at, 8, 1.9, 5); d = at + 12; },
    chest() { add('chest', lane, d + 14); const o = [0, 1, 2].filter((l) => l !== lane); o.forEach((l) => add('rock', l, d + 14)); add('log', lane, d + 6); d += 26; },
    fish() { add('fish', lane, d + 14); row(lane, d, 4); d += 26; },
    rain() { for (let i = 0; i < 14; i++) add('fish', i % 3 === 0 ? 1 : pick([0, 1, 2]), d + 6 + i * 4, { rain: true }); d += 72; },
    power(kind) { const l = next(lane); lane = l; add('power', l, d + 5, { kind }); d += 10; for (let i = 0; i < 3; i++) row(i, d + (i % 2) * 5, 6); d += 22; },
  };
  const gate = () => { const from = d; d += hard ? 106 : 82; add('gate', 1, d, { x: 0 }); for (let i = 0; i < 3; i++) row(i, from + 6 + i * 13, 4); d += 24; lane = 1; };
  const station = (id) => { d += 32; stations.push({ id, d }); d += 24; lane = 1; };

  // 1. calm morning, one new thing at a time
  P.line(); P.rock(); P.snake(); d += 18; P.rock(); P.rock(); P.power('magnet'); gate();
  P.rope(); P.pair(); P.fish(); P.ramp(); gate();
  station('bay');
  // 2. busy bay in front of the town
  shuffle(['fisher', 'log', 'slalom', 'snake']).forEach((k) => P[k]()); P.power('bubble'); if (rain) P.rain(); gate();
  shuffle(['pair', 'ramp', 'rope']).forEach((k) => P[k]()); P.chest(); gate();
  if (hard) { shuffle(['drift', 'fisher', 'pair']).forEach((k) => P[k]()); gate(); }
  station('town');
  // 3. sunset run to Kaneo
  P.power('trout'); shuffle(['slalom', 'drift', 'ropes']).forEach((k) => P[k]()); gate();
  shuffle(['ramp', 'fisher', 'pair', 'fish']).forEach((k) => P[k]()); P.power(pick(['magnet', 'trout'])); P.snake(); gate();
  if (hard) { shuffle(['slalom', 'drift', 'ropes']).forEach((k) => P[k]()); gate(); }
  station('kaneo');
  items.sort((a, b) => a.d - b.d);
  return { items, stations, length: stations[2].d, totalPearls: pearls, gates: items.filter((i) => i.type === 'gate').length };
}
