// Balance check with egg pickups on the track: node tools/sim-eggs.js
import { CFG } from '../src/config.js';
import { createSim, step, eggHit, shoes, trip, banana } from '../src/sim.js';

function run({ eggs0, pickupEvery, stumbleEveryM, bananaEveryM, shoesEveryM, throwEvery = 40 }) {
  const s = createSim();
  let eggs = eggs0, nextPick = pickupEvery || 1e9, nextTrip = stumbleEveryM, nextBan = bananaEveryM, nextShoe = shoesEveryM, nextThrow = 40, thrown = 0;
  const dt = 1 / 60;
  while (!s.caught && s.t < 600) {
    step(s, dt);
    if (pickupEvery && s.m > nextPick && eggs < CFG.EGG_MAX) { eggs++; nextPick += pickupEvery; }
    if (stumbleEveryM && s.m > nextTrip) { trip(s); nextTrip += stumbleEveryM; }
    if (bananaEveryM && s.m > nextBan) { banana(s); nextBan += bananaEveryM; }
    if (shoesEveryM && s.m > nextShoe) { shoes(s); nextShoe += shoesEveryM; }
    if (eggs > 0 && s.m > nextThrow && s.gap < 50 && s.dSlow <= 0) { eggHit(s); eggs--; thrown++; nextThrow += throwEvery; }
  }
  return `${s.t.toFixed(0)}s  ${s.m.toFixed(0)}m  eggs thrown ${thrown}`;
}
const good = { stumbleEveryM: 150, bananaEveryM: 8, shoesEveryM: 80 };
const avg = { stumbleEveryM: 60, bananaEveryM: 15, shoesEveryM: 120 };
console.log('BEFORE (5 eggs, no pickups)  good:', run({ ...good, eggs0: 5 }), '| avg:', run({ ...avg, eggs0: 5 }));
console.log('NOW    (3 eggs + pickup/57m) good:', run({ ...good, eggs0: 3, pickupEvery: 57 }), '| avg:', run({ ...avg, eggs0: 3, pickupEvery: 57 }));

for (const e of [90, 120, 150]) console.log(`pickup every ${e}m  good:`, run({ ...good, eggs0: 3, pickupEvery: e }), '| avg:', run({ ...avg, eggs0: 3, pickupEvery: e }));
