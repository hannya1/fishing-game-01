// Fishing mechanics: cast, read the bobber, hook on the real bite, then a
// tension fight where the fish telegraphs runs, rests and surges.
import { VIEW, SEASON_DAYS, SEASON_GOAL, SPOTS, gearById } from './config.js';
import { clamp } from './random.js';
import { rodOf, lineOf, lureOf, chooseSpecies, rollCatch, recordCatch, phaseOf } from './state.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: 252, y: 268 };
export const distToX = (distM) => 300 + (distM / 46) * 560; // metres -> scene x
export const xToDist = (x) => clamp(((x - 300) / 560) * 46, 4, 46);

function ripple(s, x, y, big = false) {
  s.ripples.push({ x, y, r: big ? 10 : 5, max: big ? 64 : 34, t: 0 });
}
function splash(s, x, y, n = 14, power = 1) {
  for (let i = 0; i < n; i++) {
    s.splashes.push({
      x, y, vx: s.rng.range(-70, 70) * power, vy: s.rng.range(-190, -60) * power,
      r: s.rng.range(1.6, 4.2), t: 0, life: s.rng.range(0.35, 0.8),
    });
  }
}
function floater(s, x, y, text, color = '#ffe9a8') {
  s.floaters.push({ x, y, text, color, t: 0 });
}
export function showToast(s, text, sub = '') {
  s.toast = { text, sub, t: 0 };
}

export function startCharge(s) {
  if (s.screen !== 'fish' || s.phase !== 'idle') return;
  s.phase = 'charging';
  s.power = 0;
  s.powerDir = 1;
  s.message = 'Release to cast — land on the golden ripple for a perfect cast!';
}

export function releaseCast(s) {
  if (s.phase !== 'charging') return;
  const rod = rodOf(s);
  const want = xToDist(s.aimX);
  const reach = 6 + (s.power / 100) * (rod.cast - 6);
  const error = s.rng.range(-3.2, 3.2) / rod.control;
  s.castDist = clamp(Math.min(reach, want + Math.abs(error) * 0.4) + error * 0.35, 5, 46);
  s.perfectCast = Math.abs(s.castDist - want) < 1.6 && s.power > 35;
  const toX = distToX(s.castDist);
  const toY = VIEW.waterY + 26 + s.castDist * 1.15;
  s.lure = { x: ROD_TIP.x, y: ROD_TIP.y, t: 0, fromX: ROD_TIP.x, fromY: ROD_TIP.y, toX, toY };
  s.phase = 'flying';
  s.casts += 1;
  s.message = s.perfectCast ? 'Perfect cast! The ripple rings gold…' : 'Cast away. Watch the bobber…';
  sfx.cast();
}

function landLure(s) {
  s.bobber.x = s.lure.toX;
  s.bobber.y = s.lure.toY;
  s.bobber.dip = 0;
  s.phase = 'waiting';
  const lure = lureOf(s);
  const base = s.rng.range(1.6, 3.9) / lure.bite;
  s.waitTimer = s.perfectCast ? base * 0.45 : base;
  s.nibbleTimer = s.rng.range(0.7, 1.6);
  ripple(s, s.bobber.x, s.bobber.y, s.perfectCast);
  splash(s, s.bobber.x, s.bobber.y, 10, 0.7);
  if (s.perfectCast) floater(s, s.bobber.x, s.bobber.y - 42, 'PERFECT CAST', '#ffd75e');
  sfx.plop();
  advanceClock(s, 14);
}

function advanceClock(s, minutes) {
  s.clock += minutes;
  if (s.clock >= 22 * 60 && s.phase !== 'fighting' && s.phase !== 'caught') {
    endDay(s);
  }
}

export function endDay(s) {
  s.phase = 'idle';
  s.hooked = null;
  if (s.day >= SEASON_DAYS && !s.freePlay) {
    s.won = s.earnedSeason >= SEASON_GOAL;
    s.screen = 'seasonend';
    sfx.dayEnd();
  } else {
    s.screen = 'dayend';
    sfx.dayEnd();
  }
}

export function nextDay(s) {
  s.day += 1;
  s.clock = 5 * 60 + 40;
  s.earnedToday = 0;
  s.todayCatch = [];
  s.screen = 'fish';
  s.phase = 'idle';
  s.message = `Day ${s.day} — first light on the harbor. Cast when ready.`;
  showToast(s, `DAY ${s.day}`, phaseOf(s).name + ' · the fish are waking');
}

function beginBite(s) {
  s.phase = 'bite';
  s.biteTimer = 1.3; // the real bite: a short, readable window
  s.bobber.dip = 16;
  ripple(s, s.bobber.x, s.bobber.y, true);
  splash(s, s.bobber.x, s.bobber.y, 18, 1);
  floater(s, s.bobber.x, s.bobber.y - 58, 'BITE!', '#ffdf6b');
  s.message = 'BITE! Click or press SPACE to hook it!';
  sfx.bite();
}

export function tryHook(s) {
  if (s.phase === 'waiting') {
    // Hooking at a nibble scares the fish: reading beats mashing.
    s.phase = 'idle';
    s.message = 'Too soon — that was only a nibble. The fish spooked.';
    showToast(s, 'SPOOKED', 'Wait for the big splash and the BITE! ring');
    splash(s, s.bobber.x, s.bobber.y, 8, 0.6);
    sfx.escape();
    return;
  }
  if (s.phase !== 'bite') return;
  const species = chooseSpecies(s, s.castDist);
  const caught = rollCatch(s, species);
  s.hooked = {
    ...caught,
    dist: Math.max(10, s.castDist),
    tension: 42,
    mood: 'run',
    moodTimer: s.rng.range(1.1, 1.9),
    snapRisk: 0,
    slackRisk: 0,
    jumpT: 0,
    fightTime: 0,
  };
  s.phase = 'fighting';
  s.message = `Hooked a ${species.name}! Hold to reel, ease off when it runs.`;
  splash(s, s.bobber.x, s.bobber.y, 26, 1.3);
  sfx.hook();
}

const MOODS = {
  run: { label: 'RUNNING', hint: 'Ease off!', pull: 1 },
  rest: { label: 'RESTING', hint: 'Reel now!', pull: 0.25 },
  surge: { label: 'SURGING', hint: 'Let it run!', pull: 1.7 },
  dive: { label: 'DIVING', hint: 'Keep steady tension', pull: 0.7 },
};
export const moodInfo = (mood) => MOODS[mood];

function nextMood(s, h) {
  const f = h.species.fight;
  const roll = s.rng.next();
  h.mood = roll < 0.34 ? 'rest' : roll < 0.68 ? 'run' : roll < 0.86 ? 'dive' : 'surge';
  h.moodTimer = s.rng.range(1.0, 2.1) / Math.sqrt(f);
  if (h.mood === 'surge') { splash(s, fishX(s), VIEW.waterY + 30, 20, 1.2); sfx.splash(); }
  if (h.mood === 'rest') floater(s, fishX(s), VIEW.waterY - 30, 'TIRED — REEL!', '#a8e6a1');
}

export const fishX = (s) => distToX(s.hooked ? s.hooked.dist : s.castDist);

function updateFight(s, dt, reeling) {
  const h = s.hooked;
  const line = lineOf(s);
  const rod = rodOf(s);
  h.fightTime += dt;
  h.moodTimer -= dt;
  if (h.moodTimer <= 0) nextMood(s, h);
  const pull = MOODS[h.mood].pull * h.species.fight;
  if (reeling) {
    h.tension += (18 + pull * 21) * dt / rod.control;
    const gain = (h.mood === 'rest' ? 7.6 : h.mood === 'dive' ? 4.6 : h.mood === 'surge' ? 1.7 : 3.4) * rod.control;
    h.dist -= gain * dt * (h.tension > line.cap * 0.92 ? 0.35 : 1);
    if (Math.random() < dt * 9) sfx.reelTick();
  } else {
    h.tension -= 42 * dt;
    h.dist += pull * 0.85 * dt;
  }
  // The green zone: steady tension tires the fish faster.
  if (h.tension >= 35 && h.tension <= 78 && reeling) h.dist -= 1.8 * dt;
  h.tension = clamp(h.tension, 0, line.cap + 24);
  h.dist = clamp(h.dist, 0, 52);
  h.jumpT = Math.max(0, h.jumpT - dt);
  if (h.mood === 'surge' && s.rng.chance(dt * 0.55)) {
    h.jumpT = 0.85;
    splash(s, fishX(s), VIEW.waterY + 34, 22, 1.4);
    sfx.splash(true);
  }
  if (h.tension > line.cap) {
    h.snapRisk += dt * 1.5;
    if (h.snapRisk > 0.55) return loseFish(s, 'snap');
  } else h.snapRisk = Math.max(0, h.snapRisk - dt * 2);
  if (h.tension < 11) {
    h.slackRisk += dt;
    if (h.slackRisk > 2.4) return loseFish(s, 'slack');
  } else h.slackRisk = Math.max(0, h.slackRisk - dt * 2);
  if (h.dist > 50) return loseFish(s, 'runaway');
  if (h.dist <= 2.6) return landFish(s);
  s.bobber.x = fishX(s);
  s.bobber.y = VIEW.waterY + 30 + h.dist * 1.05;
}

function loseFish(s, why) {
  const name = s.hooked.species.name;
  s.hooked = null;
  s.phase = 'idle';
  const lines = {
    snap: ['LINE SNAPPED!', `The ${name} tore free. Ease off in the red.`],
    slack: ['IT SLIPPED THE HOOK', `Too much slack — the ${name} shook free.`],
    runaway: ['IT RAN TO DEEP WATER', `The ${name} outran your line.`],
  };
  showToast(s, lines[why][0], lines[why][1]);
  s.message = lines[why][1];
  if (why === 'snap') sfx.snap(); else sfx.escape();
  advanceClock(s, 10);
}

function landFish(s) {
  const h = s.hooked;
  s.lastCatch = { species: h.species, kg: h.kg, coins: h.coins, trophy: h.trophy, fightTime: h.fightTime };
  s.hooked = null;
  s.phase = 'caught';
  splash(s, 330, VIEW.waterY + 16, 34, 1.6);
  sfx.splash(true);
  sfx.catchJingle(h.species.rarity);
  advanceClock(s, 8);
}

export function resolveCatch(s, kept) {
  if (s.phase !== 'caught' || !s.lastCatch) return;
  const result = recordCatch(s, s.lastCatch, kept);
  const c = s.lastCatch;
  s.lastCatch = null;
  s.phase = 'idle';
  if (kept) { floater(s, 360, 360, `+${c.coins} coins`, '#ffd75e'); sfx.coin(); }
  else floater(s, 360, 360, `Released · +${result.xpGain} XP`, '#a8e6e0');
  if (result.leveled) showToast(s, `LEVEL ${s.level}!`, s.level >= 3 ? 'Mangrove Bend is open' : s.level >= 2 ? 'Deep Channel is open' : 'The harbor notices you');
  s.message = kept ? `Sold the ${c.species.name} for ${c.coins} coins. Cast again!` : `Released the ${c.species.name}. The harbor approves.`;
  if (s.clock >= 22 * 60) endDay(s);
}

export function buyOrEquip(s, gearId) {
  const item = gearById(gearId);
  if (!item) return;
  if (s.owned.includes(gearId)) {
    s.equipped[item.kind] = gearId;
    sfx.click();
    return;
  }
  if (s.coins < item.price) { sfx.deny(); showToast(s, 'NOT ENOUGH COINS', `${item.name} costs ${item.price}`); return; }
  s.coins -= item.price;
  s.owned.push(gearId);
  s.equipped[item.kind] = gearId;
  showToast(s, 'NEW GEAR!', `${item.name} equipped`);
  sfx.buy();
}

export function selectSpot(s, spotId) {
  const spot = SPOTS.find((x) => x.id === spotId);
  if (!spot) return;
  if (s.level < spot.unlock) {
    sfx.deny();
    showToast(s, 'LOCKED', `${spot.name} opens at level ${spot.unlock}`);
    return;
  }
  if (s.phase !== 'idle') { showToast(s, 'LINE IN THE WATER', 'Finish this cast first'); return; }
  s.spotId = spotId;
  s.message = `${spot.name}: ${spot.blurb}`;
  advanceClock(s, 20);
  sfx.click();
}

export function update(s, dt) {
  s.time += dt;
  if (s.toast) { s.toast.t += dt; if (s.toast.t > 3.2) s.toast = null; }
  for (const r of s.ripples) { r.t += dt; r.r += (r.max - r.r) * dt * 2.2; }
  s.ripples = s.ripples.filter((r) => r.t < 1.6);
  for (const p of s.splashes) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
  s.splashes = s.splashes.filter((p) => p.t < p.life);
  for (const f of s.floaters) f.t += dt;
  s.floaters = s.floaters.filter((f) => f.t < 2.2);
  for (const sh of s.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    if (sh.x > 890) sh.dir = -1;
    if (sh.x < 300) sh.dir = 1;
  }
  // Paused / reading help: ambient life above keeps moving, but cast, bite
  // and fight timers hold still so an overlay never costs the player a fish.
  if (s.screen !== 'fish' || s.frozen || s.paused || s.showHelp) return;
  const holding = s.mouse.down || s.keys[' '];
  if (s.phase === 'charging') {
    s.power += s.powerDir * dt * 95;
    if (s.power >= 100) { s.power = 100; s.powerDir = -1; }
    if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
  } else if (s.phase === 'flying') {
    s.lure.t += dt / 0.85;
    const t = Math.min(1, s.lure.t);
    s.lure.x = s.lure.fromX + (s.lure.toX - s.lure.fromX) * t;
    s.lure.y = s.lure.fromY + (s.lure.toY - s.lure.fromY) * t - Math.sin(t * Math.PI) * 150;
    if (t >= 1) landLure(s);
  } else if (s.phase === 'waiting') {
    s.waitTimer -= dt;
    s.nibbleTimer -= dt;
    s.bobber.dip = Math.max(0, s.bobber.dip - dt * 26);
    if (s.nibbleTimer <= 0 && s.waitTimer > 0.55) {
      s.nibbleTimer = s.rng.range(0.8, 1.9);
      s.bobber.dip = 6; // a nibble: small dip, no ring, do not hook
      ripple(s, s.bobber.x, s.bobber.y);
      floater(s, s.bobber.x, s.bobber.y - 34, 'nibble…', '#cfe6f5');
      sfx.nibble();
    }
    if (s.waitTimer <= 0) beginBite(s);
  } else if (s.phase === 'bite') {
    s.biteTimer -= dt;
    s.bobber.dip = 16 + Math.sin(s.time * 26) * 4;
    if (s.biteTimer <= 0) {
      s.phase = 'idle';
      s.message = 'It got away — hook the instant the BITE! ring bursts.';
      showToast(s, 'MISSED IT', 'The bobber settles. Cast again.');
      sfx.escape();
      advanceClock(s, 10);
    }
  } else if (s.phase === 'fighting') {
    updateFight(s, dt, holding);
  }
}
