import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSeedState } from '../js/data.js';
const seed = JSON.parse(readFileSync(new URL('../seed.json', import.meta.url), 'utf8'));
const counts = state => [
  state.runs.length,
  state.runs.reduce((n, r) => n + r.issues.length, 0),
  state.runs.reduce((n, r) => n + r.issues.filter(i => i.done).length, 0),
  state.pullItems.length,
  state.runs.filter(r => r.tab === 'Physical TBR').length
];
for (const state of [seed, createSeedState()]) {
  assert.deepEqual(counts(state), [49, 689, 166, 9, 28]);
  const run = id => state.runs.find(r => r.id === id);
  const lead = run('marvel-xmen-leadup');
  assert.equal(lead.issues.find(i => i.parentId)?.title, 'Uncanny X-Men #526 — Transonic');
  assert.equal(lead.issues.filter(i => !i.isGroup).length, 96);
  const second = run('marvel-second-coming');
  assert.equal(second.lane, 'finished');
  assert.equal(second.issues.filter(i => i.done).length, 15);
}
assert.equal(seed.sync.deviceId, '');
console.log('canonical-v36: PASS');
