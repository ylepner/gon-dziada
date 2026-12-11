// Quick balance check: node tools/sim-test.js
import { CFG } from '../src/config.js';
import { createSim, step, eggHit, shoes, trip, banana } from '../src/sim.js';

function run({ stumbleEveryM, eggs, bananaEveryM, shoesEveryM, seed }) {
  const s = createSim();
  let nextTrip = stumbleEveryM, nextBan = bananaEveryM, nextShoe = shoesEveryM, eggsLeft = eggs, nextEgg = 60;
  let relayT = null, lightsT = null;
  const dt = 1 / 60;
  while (!s.caught && s.t < 400) {
    step(s, dt);
    if (stumbleEveryM && s.m > nextTrip) { trip(s); nextTrip += stumbleEveryM; }
    if (bananaEveryM && s.m > nextBan) { banana(s); nextBan += bananaEveryM; }
    if (shoesEveryM && s.m > nextShoe) { shoes(s); nextShoe += shoesEveryM; }
    if (eggsLeft > 0 && s.m > nextEgg && s.gap < 50) { eggHit(s); eggsLeft--; nextEgg += 45; }
    if (lightsT === null && s.m > CFG.RACE_M * CFG.LIGHTS_OUT_AT) lightsT = s.t;
    if (relayT === null && s.m > CFG.RACE_M * CFG.RELAY_AT) relayT = s.t;
  }
  return { time: s.t.toFixed(0) + 's', dist: s.m.toFixed(0) + 'm', lights: lightsT?.toFixed(0), relay: relayT?.toFixed(0), caught: s.caught };
}

console.log('good player   ', run({ stumbleEveryM: 150, eggs: 5, bananaEveryM: 8, shoesEveryM: 80 }));
console.log('average player', run({ stumbleEveryM: 60, eggs: 3, bananaEveryM: 15, shoesEveryM: 120 }));
console.log('bad player    ', run({ stumbleEveryM: 25, eggs: 0, bananaEveryM: 0, shoesEveryM: 0 }));
console.log('worst (no eggs, trips a lot)', run({ stumbleEveryM: 15, eggs: 0, bananaEveryM: 0, shoesEveryM: 0 }));
