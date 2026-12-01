import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, parseMoves, moveName, rotate, inverse } from './cube.mjs';
import engine from './vendor/min2phase.cjs';

const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const flips = [[0, 4, 5, 3, 1, 2], [3, 1, 5, 0, 4, 2], [3, 4, 2, 0, 1, 5]];
const caps = [2, 5, 9];
const byLength = (a, b) => b.best.length - a.best.length;
let remaining = 2_300_000;
let workRemaining = 55_000_000;

function accept(entry, result, map = null) {
  let moves = parseMoves(result);
  if (!moves) return;
  if (map) moves = moves.map(move => map.indexOf((move / 3) | 0) * 3 + move % 3);
  if (entry.best && moves.length >= entry.best.length) return;
  if (!entry.cube.clone().apply(moves).isSolved()) throw Error('Invalid solution for ' + entry.id);
  entry.best = moves;
  mkdirSync(join(output, entry.id), { recursive: true });
  writeFileSync(join(output, entry.id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}

function run(entry, search, allowance, map = null, resume = false) {
  const probes = Math.min(remaining, allowance);
  if (probes <= 0 || workRemaining <= 0 || (resume && search.workExhausted)) return;
  search.workLimit = Math.min(workRemaining, 900_000 + allowance * 180);
  const facelets = map ? rotate(entry.cube, map).toFacelets() : entry.facelets;
  const max = entry.best ? entry.best.length - 1 : 27;
  const result = resume ? search.next(probes, probes, 0) : search.solution(facelets, max, probes, probes, 0);
  remaining -= search.probe;
  workRemaining -= search.work;
  accept(entry, result, map);
}

engine.initFull();
const entries = readdirSync(input).sort().map(id => {
  const facelets = readFileSync(join(input, id, 'cube.txt'), 'utf8').trim();
  const entry = { id, facelets, cube: Cube.fromFacelets(facelets), best: null, search: new engine.Search() };
  run(entry, entry.search, 12000);
  if (!entry.best) run(entry, entry.search, 12_000, null, true);
  if (!entry.best) {
    const fallback = new engine.Search();
    fallback.workLimit = 2_500_000;
    const result = fallback.solution(entry.facelets, 30, 25_000, 0);
    workRemaining -= fallback.work;
    remaining -= fallback.probe;
    accept(entry, result);
  }
  if (!entry.best) throw Error('No initial solution for ' + id);
  return entry;
});

for (const entry of [...entries].sort(byLength)) {
  if (entry.best.length <= 15) continue;
  const probes = entry.best.length >= 18 ? 62_000 : entry.best.length === 17 ? 31_000 : 9_000;
  run(entry, entry.search, probes, null, true);
}
for (const entry of [...entries].sort(byLength)) {
  if (entry.best.length <= 15) continue;
  for (const [index, map] of flips.entries()) {
    const length = entry.best.length;
    if (length <= 15) break;
    const search = new engine.Search();
    search.preMoveLimit = caps[index];
    search.order = index + 1;
    search.phase2Limit = [10, 12, 13][index];
    search.allowOppositePremoves = index === 1;
    run(entry, search, length >= 18 ? 36_000 : length === 17 ? 8_000 : 3_000, map);
  }
}
for (const entry of [...entries].sort(byLength)) {
  if (entry.best.length <= 16) break;
  run(entry, entry.search, entry.best.length >= 18 ? 58_000 : 27_000, null, true);
}
for (const entry of [...entries].sort(byLength)) {
  if (entry.best.length <= 15 || remaining <= 0 || workRemaining <= 0) break;
  const flipped = inverse(entry.cube);
  for (const preMoveLimit of [4, 10]) {
    const search = new engine.Search();
    search.preMoveLimit = preMoveLimit;
    search.order = preMoveLimit === 4 ? 3 : 1;
    search.phase1Floor = preMoveLimit === 4 ? 10 : 11;
    search.phase2Limit = preMoveLimit === 4 ? 10 : 9;
    search.allowOppositePremoves = true;
    const probes = Math.min(remaining, entry.best.length >= 18 ? 54_000 : 26_000);
    if (probes <= 0 || workRemaining <= 0) break;
    search.workLimit = Math.min(workRemaining, 900_000 + probes * 180);
    const raw = search.solution(flipped.toFacelets(), entry.best.length - 1, probes, probes);
    remaining -= search.probe;
    workRemaining -= search.work;
    const moves = parseMoves(raw);
    if (moves) accept(entry, moves.reverse().map(m => moveName(((m / 3) | 0) * 3 + 2 - m % 3)).join(' '));
  }
}
for (const entry of entries) console.log(entry.id, entry.best.length);
console.log("Search work used", 55_000_000 - workRemaining, "probes used", 2_300_000 - remaining);
