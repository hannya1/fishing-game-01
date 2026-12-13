// Deterministic screenshot scenes (?shot=cover|bite|catch|shop): real game
// states arranged so each frame shows a different part of the loop.
import { speciesById } from './config.js';
import { recordCatch } from './state.js';

function seedLedger(s) {
  s.screen = 'fish';
  s.day = 3;
  s.coins = 486;
  s.level = 3;
  s.xp = 260;
  s.earnedSeason = 1120;
  s.earnedToday = 0;
  s.owned = ['rod1', 'rod2', 'line1', 'line2', 'lure1', 'lure2'];
  s.equipped = { rod: 'rod2', line: 'line2', lure: 'lure2' };
  const catches = [
    ['bream', 1.6, 44], ['pike', 3.4, 71], ['koi', 2.8, 118], ['catfish', 3.1, 52],
  ];
  for (const [id, kg, coins] of catches) {
    recordCatch(s, { species: speciesById(id), kg, coins, trophy: false }, true);
  }
  s.earnedToday = catches.reduce((a, c) => a + c[2], 0);
  s.earnedSeason = 1120;
  s.coins = 486;
}

export function applyShot(s, shot) {
  if (!shot) return;
  s.frozen = true; // hold the arranged state; ambient animation still runs
  seedLedger(s);
  if (shot === 'cover') {
    // Mid-fight at dawn: big fish on a taut line, ledger full beside it.
    s.spotId = 'channel';
    s.clock = 6 * 60 + 20;
    s.phase = 'fighting';
    s.castDist = 30;
    s.hooked = {
      species: speciesById('sturgeon'), kg: 11.8, coins: 176, trophy: true,
      dist: 17, tension: 64, mood: 'run', moodTimer: 99, snapRisk: 0, slackRisk: 0,
      jumpT: 0.16, fightTime: 9,
    };
    s.message = 'Hooked a Channel Sturgeon! Hold to reel, ease off when it runs.';
  } else if (shot === 'bite') {
    s.spotId = 'reeds';
    s.clock = 17 * 60 + 40;
    s.phase = 'bite';
    s.biteTimer = 99;
    s.castDist = 24;
    s.bobber.x = 592; s.bobber.y = 492; s.bobber.dip = 16;
    s.message = 'BITE! Click or press SPACE to hook it!';
    s.ripples.push({ x: 592, y: 492, r: 40, max: 64, t: 0.2 });
  } else if (shot === 'catch') {
    s.spotId = 'mangrove';
    s.clock = 21 * 60 + 10;
    s.phase = 'caught';
    s.lastCatch = { species: speciesById('eel'), kg: 2.6, coins: 104, trophy: true, fightTime: 12 };
    s.message = 'A Lantern Eel under the mangrove roots!';
  } else if (shot === 'shop') {
    s.spotId = 'pier';
    s.clock = 10 * 60 + 30;
    s.screen = 'shop';
    s.phase = 'idle';
  }
}
