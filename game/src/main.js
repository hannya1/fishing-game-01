// Mistfall Harbor — entry point: state, input routing and the frame loop.
import { createState } from './state.js';
import { update, resolveCatch, buyOrEquip, selectSpot, nextDay, showToast } from './fishing.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx, setMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261213);
let state = createState(seed);
applyShot(state, params.get('shot'));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function onAction(id) {
  const s = state;
  if (id === 'start') {
    s.screen = 'fish';
    s.message = 'Day 1, first light. Aim with the mouse, hold to charge, release to cast.';
    showToast(s, 'DAY 1', 'Earn 1800 coins in 7 days to lift the Harbor Cup');
    sfx.click();
  } else if (id === 'log') { s.prevScreen = s.screen; s.screen = 'log'; sfx.click(); }
  else if (id === 'shop') { s.prevScreen = s.screen; s.screen = 'shop'; sfx.click(); }
  else if (id === 'back') { s.screen = 'fish'; sfx.click(); }
  else if (id === 'sell') resolveCatch(s, true);
  else if (id === 'release') resolveCatch(s, false);
  else if (id === 'nextday') nextDay(s);
  else if (id === 'freeplay') {
    s.freePlay = true;
    s.day += 1;
    s.clock = 5 * 60 + 40;
    s.earnedToday = 0;
    s.todayCatch = [];
    s.screen = 'fish';
    s.phase = 'idle';
  } else if (id === 'restart') {
    Object.assign(state, createState(seed + Math.floor(Math.random() * 100000)));
    setMuted(state.muted); // fresh state starts unmuted; keep the gain in step
    state.screen = 'fish';
    showToast(state, 'NEW SEASON', 'Day 1 — first light on the harbor');
  } else if (id.startsWith('spot:')) selectSpot(s, id.slice(5));
  else if (id.startsWith('buy:')) buyOrEquip(s, id.slice(4));
}

attachInput(canvas, state, onAction);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(state, dt);
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Handle for automated playtests: read the state, drive real mouse/keys.
window.__mistfall = {
  get state() { return state; },
  set state(v) { state = v; },
  getState() {
    const s = state;
    return {
      screen: s.screen, phase: s.phase, day: s.day, clock: s.clock, coins: s.coins,
      level: s.level, totalCaught: s.totalCaught, casts: s.casts, spotId: s.spotId,
      earnedToday: s.earnedToday, earnedSeason: s.earnedSeason, won: s.won,
      paused: s.paused, showHelp: s.showHelp, muted: s.muted,
      hooked: s.hooked ? { name: s.hooked.species.name, dist: s.hooked.dist, tension: s.hooked.tension, mood: s.hooked.mood } : null,
      lastCatch: s.lastCatch ? s.lastCatch.species.name : null,
      buttons: s.buttons.map((b) => ({ ...b })),
    };
  },
};
