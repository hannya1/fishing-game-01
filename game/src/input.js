// Mouse and keyboard: buttons first, then the cast / hook / reel gestures.
import { VIEW } from './config.js';
import { clamp } from './random.js';
import { startCharge, releaseCast, tryHook } from './fishing.js';
import { ensureAudio } from './audio.js';

export function attachInput(canvas, s, onAction) {
  const toGame = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (VIEW.w / rect.width),
      y: (e.clientY - rect.top) * (VIEW.h / rect.height),
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    s.mouse.x = p.x; s.mouse.y = p.y;
    if (s.screen === 'fish' && (s.phase === 'idle' || s.phase === 'charging')) {
      s.aimX = clamp(p.x, 330, 872);
    }
  });
  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    const p = toGame(e);
    s.mouse.x = p.x; s.mouse.y = p.y;
    const hit = [...s.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit) { onAction(hit.id); return; }
    s.mouse.down = true;
    if (s.screen !== 'fish') return;
    if (s.phase === 'idle') startCharge(s);
    else if (s.phase === 'waiting' || s.phase === 'bite') tryHook(s);
  });
  window.addEventListener('mouseup', () => {
    if (s.mouse.down && s.phase === 'charging') releaseCast(s);
    s.mouse.down = false;
  });
  window.addEventListener('keydown', (e) => {
    ensureAudio();
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    s.keys[key] = true;
    if (key === ' ') {
      e.preventDefault();
      if (s.screen === 'fish') {
        if (s.phase === 'idle') startCharge(s);
        else if (s.phase === 'waiting' || s.phase === 'bite') tryHook(s);
      }
    } else if (key === 'l' && s.screen === 'fish') onAction('log');
    else if (key === 'b' && s.screen === 'fish') onAction('shop');
    else if (key === 'escape' && (s.screen === 'log' || s.screen === 'shop')) onAction('back');
    else if (['1', '2', '3', '4'].includes(key) && s.screen === 'fish') {
      onAction(`spot:${['reeds', 'pier', 'channel', 'mangrove'][Number(key) - 1]}`);
    } else if (key === 'enter') {
      if (s.screen === 'title') onAction('start');
      else if (s.screen === 'dayend') onAction('nextday');
    } else if (key === 'arrowleft') s.aimX = clamp(s.aimX - 26, 330, 872);
    else if (key === 'arrowright') s.aimX = clamp(s.aimX + 26, 330, 872);
  });
  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    s.keys[key] = false;
    if (key === ' ' && s.phase === 'charging') releaseCast(s);
  });
}
