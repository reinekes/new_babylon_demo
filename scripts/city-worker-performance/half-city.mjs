import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {buildingKey, housingOf} from '../../definitions.js';

// Earlier checkpoint of the same playthrough and terrain as the 1004-person city.
const source = new URL('../../roadmap/evidence/2026-12-02/settlement/year165-pop505.json', import.meta.url);
const destination = process.argv[2];
if (!destination) throw Error('Usage: node scripts/city-worker-performance/half-city.mjs OUTPUT.json');
const state = JSON.parse(await readFile(source, 'utf8'));
assert.equal(state.world.seed, 1524547168);
assert.equal(state.citizens.length, 505);
assert.equal(state.buildings.length, 274);

// These five adults have no living partner or direct relatives, own no load
// and are not assigned to a delivery, gathering job or construction project.
const departing = new Set([1334, 1388, 1468, 1839, 1895]);
const removedSites = new Set([
  '22,32', '43,25', '26,26', '29,22',                         // vacant cottages
  '40,32', '28,27', '39,34', '42,32', '39,36', '41,36', '41,28', // vacant collective houses
  '34,22', '27,40', '38,43',                                 // unstaffed canal tiles
]);
const living = new Set(state.citizens.map(c => c.id));
for (const c of state.citizens) {
  const relatives = [c.partner, ...c.parents].filter(id => living.has(id));
  if (departing.has(c.id)) {
    assert.equal(relatives.length, 0);
    assert.ok(['home', 'toHome'].includes(c.phase));
    assert.deepEqual(c.cargo, {});
    assert.deepEqual(c.buildCargo, {});
    for (const key of ['waterTrip', 'pantryTrip', 'districtJob', 'siteDuty', 'freightCart', 'tradeJob', 'saleJob', 'manualGathering', 'craftSite']) assert.ok(!c[key], key);
  } else {
    assert.ok(relatives.every(id => !departing.has(id)));
    for (const key of ['home', 'work', 'workplace', 'store', 'site', 'sitePort', 'pantryOrigin', 'freightCart', 'craftSite', 'saleMarket', 'tradeMarket']) assert.ok(!removedSites.has(c[key]), key);
    for (const key of ['target', 'station', 'origin']) assert.ok(!removedSites.has(c.waterTrip?.[key]));
  }
}
for (const job of state.district.jobs) {
  if (job.remaining > 0) assert.ok(!removedSites.has(job.source) && !removedSites.has(job.target));
}
for (const job of state.gathering.jobs) assert.ok(!departing.has(job.citizen) && !removedSites.has(job.work));
for (const pet of state.pests.sites) assert.ok(!removedSites.has(pet.key));
for (const b of state.buildings) {
  if (removedSites.has(buildingKey(b))) assert.ok(!b.construction && !b.canalCleaning && !b.stock);
}
state.citizens = state.citizens.filter(c => !departing.has(c.id));
state.buildings = state.buildings.filter(b => !removedSites.has(buildingKey(b)));
state.lifeAnalytics.people = state.lifeAnalytics.people.filter(p => !departing.has(p.id));
state.population = state.citizens.length;
state.capacity = housingOf(state);
assert.equal(state.population, 500);
assert.equal(state.buildings.length, 260);
await writeFile(destination, JSON.stringify(state), {flag: 'wx'});
