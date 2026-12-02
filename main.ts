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
let workRemaining = 46_000_000;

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

// Each lane keeps a resumable search, including its premove traversal.
const lanes = [];
for (const entry of entries) {
  for (let axis = 0; axis < 3; axis++) {
    const search = new engine.Search();
    search.axisMask = (1 << axis) | (1 << (axis + 3));
    search.order = axis;
    search.preMoveLimit = [7, 12, 9][axis];
    search.allowOppositePremoves = true;
    lanes.push({entry, search, rate:0, estimate:Infinity, work:0, dry:0, started:false, done:false});
  }
}
let budget = 46_000_000 - (46_000_000 - workRemaining) + 10_000_000;
let extending = false;
function advance(lane) {
  const {entry,search} = lane;
  if (entry.best.length <= 14 || budget <= 0) return;
  search.workLimit = Math.min(budget, 900_000);
  const limit = entry.best.length - 1;
  if (lane.started) search.sol = Math.min(search.sol, limit + 1);
  const answer = lane.started
    ? search.next(9_000, 9_000, 0)
    : search.solution(entry.facelets, limit, 9_000, 9_000, 0);
  lane.started = true;
  budget -= search.work;
  lane.work += search.work;
  lane.rate = 0.5 * lane.rate + 0.5 * search.productive * 1e6 / Math.max(1, search.work);
  lane.estimate = Math.min(lane.estimate, search.bestEstimate);
  const old = entry.best.length;
  accept(entry,answer);
  lane.dry = search.productive === 0 && old === entry.best.length ? lane.dry + 1 : 0;
  lane.done = search.workExhausted || answer === 'Error 7' || lane.dry >= 3 || lane.work >= (extending ? 7_000_000 : 4_000_000);
}
for (const lane of lanes) advance(lane);
while (budget > 0) {
  const active = lanes.filter(lane => !lane.done && lane.entry.best.length > 14);
  if (!active.length) break;
  const priority = lane => (lane.entry.best.length - 15) * 4
    + 3 * Math.min(2, lane.entry.best.length - lane.estimate)
    + Math.log1p(lane.rate) - lane.work / 400_000;
  active.sort((a,b) => priority(b) - priority(a));
  advance(active[0]);
}

extending = true;
// Reopen resumable lanes after their first retirement, preserving incumbents.
budget = Math.max(0, 60_000_000 - engine.workUsed());
const deeper = lanes.filter(lane => !lane.search.workExhausted && lane.started && lane.entry.best.length > 15);
for (const lane of deeper) { lane.done = false; lane.dry = 0; }
while (budget > 0) {
  const active = deeper.filter(lane => !lane.done && lane.entry.best.length > 15);
  if (!active.length) break;
  active.sort((a,b) => (b.entry.best.length - a.entry.best.length)*500_000 + a.work-b.work);
  advance(active[0]);
}
for (const entry of entries) console.log(entry.id, entry.best.length);
console.log("Search work used", 46_000_000 - workRemaining, "probes used", 2_300_000 - remaining);
