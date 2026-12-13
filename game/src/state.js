// Game state: one object the renderer reads and the fishing logic mutates.
import { SPECIES, SPOTS, GEAR, gearById, phaseForHour, SEASON_GOAL } from './config.js';
import { makeRng, clamp } from './random.js';

export function createState(seed) {
  const rng = makeRng(seed);
  return {
    rng,
    screen: 'title', // title | fish | log | shop | dayend | seasonend
    prevScreen: 'fish',
    time: 0,
    day: 1,
    clock: 5 * 60 + 40, // 05:40, first light
    coins: 40,
    earnedToday: 0,
    earnedSeason: 0,
    xp: 0,
    level: 1,
    spotId: 'reeds',
    owned: ['rod1', 'line1', 'lure1'],
    equipped: { rod: 'rod1', line: 'line1', lure: 'lure1' },
    log: {}, // speciesId -> { count, bestKg, totalCoins }
    todayCatch: [], // { speciesId, kg, coins, kept }
    totalCaught: 0,
    casts: 0,
    phase: 'idle', // idle | charging | flying | waiting | bite | fighting | caught | toast
    power: 0,
    powerDir: 1,
    aimX: 620,
    castDist: 0,
    bobber: { x: 620, y: 470, dip: 0 },
    lure: { x: 0, y: 0, t: 0, fromX: 0, fromY: 0, toX: 0, toY: 0 },
    waitTimer: 0,
    nibbleTimer: 0,
    biteTimer: 0,
    hooked: null, // { species, kg, coins, dist, tension, mood, moodTimer, snapRisk, slackRisk, jumpT }
    lastCatch: null,
    toast: null, // { text, sub, t }
    message: 'Hold to charge your cast, release to throw.',
    buttons: [],
    mouse: { x: 0, y: 0, down: false },
    keys: {},
    ripples: [],
    splashes: [],
    floaters: [], // rising text { x, y, text, color, t }
    shadows: makeShadows(rng),
    perfectCast: false,
    won: false,
    freePlay: false,
    muted: false,
    paused: false, // fish-screen overlay; fishing timers hold, ambient runs
    showHelp: false, // controls overlay; same freeze as paused
  };
}

function makeShadows(rng) {
  const list = [];
  for (let i = 0; i < 7; i++) {
    list.push({ x: rng.range(300, 880), y: rng.range(500, 700), dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(8, 26), size: rng.range(0.5, 1.3), wob: rng.range(0, 6.28) });
  }
  return list;
}

export const spotOf = (s) => SPOTS.find((x) => x.id === s.spotId);
export const phaseOf = (s) => phaseForHour(s.clock / 60);
export const rodOf = (s) => gearById(s.equipped.rod);
export const lineOf = (s) => gearById(s.equipped.line);
export const lureOf = (s) => gearById(s.equipped.lure);
export const levelForXp = (xp) => 1 + Math.floor(Math.sqrt(xp / 60));
export const goalProgress = (s) => clamp(s.earnedSeason / SEASON_GOAL, 0, 1);
export const discoveredCount = (s) => Object.keys(s.log).length;

// Which fish takes the bait: spot and time of day matter, far casts and
// better lures tilt the table toward the rare end.
export function chooseSpecies(s, distM) {
  const phase = phaseOf(s).id;
  const lure = lureOf(s);
  const weights = SPECIES.map((sp) => {
    let w = Math.pow(0.42, sp.rarity - 1) * 100;
    if (!sp.spots.includes(s.spotId)) w *= 0.06;
    if (!sp.times.includes(phase)) w *= 0.1;
    const depthWant = sp.rarity >= 3 ? 0.8 : 0.35; // rare fish hold far out
    const depthHave = clamp(distM / 44, 0, 1);
    w *= 0.45 + Math.max(0, 1 - Math.abs(depthWant - depthHave) * 1.6);
    if (sp.rarity >= 3) w *= lure.rare;
    return w;
  });
  let roll = s.rng.next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(s, species) {
  const t = Math.pow(s.rng.next(), 1.6); // most fish are modest, a few are trophies
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const sizeBonus = 0.6 + 1.1 * t;
  const coins = Math.max(1, Math.round(species.coins * sizeBonus));
  return { species, kg: Math.round(kg * 10) / 10, coins, trophy: t > 0.82 };
}

export function recordCatch(s, caught, kept) {
  const id = caught.species.id;
  const entry = s.log[id] || { count: 0, bestKg: 0, totalCoins: 0 };
  const isNew = entry.count === 0;
  const isBest = caught.kg > entry.bestKg;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, caught.kg);
  if (kept) {
    entry.totalCoins += caught.coins;
    s.coins += caught.coins;
    s.earnedToday += caught.coins;
    s.earnedSeason += caught.coins;
  }
  s.log[id] = entry;
  s.todayCatch.unshift({ speciesId: id, kg: caught.kg, coins: caught.coins, kept });
  s.totalCaught += 1;
  const xpGain = kept ? 8 + caught.species.rarity * 6 : 18 + caught.species.rarity * 12;
  s.xp += xpGain;
  const newLevel = levelForXp(s.xp);
  const leveled = newLevel > s.level;
  s.level = newLevel;
  return { isNew, isBest, xpGain, leveled };
}

export function shopItems(s) {
  return GEAR.map((g) => ({
    ...g,
    owned: s.owned.includes(g.id),
    equipped: s.equipped[g.kind] === g.id,
    affordable: s.coins >= g.price,
  }));
}
