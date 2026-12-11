// Pure chase model (no Phaser) so it can be tuned and tested in node.
import { CFG } from './config.js';

export function createSim() {
  return { m: 0, gap: CFG.START_GAP, t: 0, dSlow: 0, boost: 0, stumble: 0, caught: false };
}

export function modeAt(m) {
  const total = CFG.FAST_COUNT + CFG.SLOW_COUNT;
  const idx = Math.floor(m / CFG.INTERVAL_M);
  const k = idx % total;
  const fast = k < CFG.FAST_COUNT;
  return {
    idx,
    fast,
    n: fast ? k + 1 : k - CFG.FAST_COUNT + 1,
    total: fast ? CFG.FAST_COUNT : CFG.SLOW_COUNT,
  };
}

export function playerSpeed(s) {
  let v = modeAt(s.m).fast ? CFG.FAST_SPEED : CFG.SLOW_SPEED;
  if (s.boost > 0) v *= CFG.SHOES_BOOST;
  if (s.stumble > 0) v *= CFG.STUMBLE_MULT;
  return v;
}

export function dziadSpeed(s) {
  const prog = Math.min(1, s.m / CFG.RACE_M);
  let v = CFG.DZIAD_SPEED * (1 - CFG.DZIAD_FATIGUE * prog);
  if (s.dSlow > 0) v *= CFG.EGG_SLOW;
  if (s.m > CFG.RACE_M * 1.3) v *= 0.7; // safety net: the game always ends
  return v;
}

export function step(s, dt) {
  s.t += dt;
  s.dSlow = Math.max(0, s.dSlow - dt);
  s.boost = Math.max(0, s.boost - dt);
  s.stumble = Math.max(0, s.stumble - dt);
  const pv = playerSpeed(s);
  const dv = dziadSpeed(s);
  s.m += pv * dt;
  s.gap += (dv - pv) * dt;
  const early = s.m < CFG.RACE_M * CFG.MIN_CATCH_PROGRESS;
  const minGap = early ? CFG.EARLY_MIN_GAP : 0;
  if (s.gap < minGap) s.gap = minGap;
  if (!early && s.gap <= CFG.CATCH_GAP) s.caught = true;
  return pv;
}

export const eggHit = (s) => { s.dSlow = CFG.EGG_SLOW_S; };
export const shoes = (s) => { s.boost = CFG.SHOES_S; };
export const trip = (s) => { s.stumble = CFG.STUMBLE_S; };
export const banana = (s) => { s.gap = Math.max(s.gap - CFG.BANANA_GAP_BONUS, 0); };
