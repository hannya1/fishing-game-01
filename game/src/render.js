// All drawing: harbor scene, fisher, fish, HUD, sidebar log, shop and cards.
// Canvas 1200x750; the right 298px is a permanent catch-log sidebar so the
// day's worth is visible in every frame.
import { VIEW, SPOTS, SPECIES, GEAR, RARITY, RARITY_COLOR, SEASON_GOAL, SEASON_DAYS, speciesById } from './config.js';
import { clamp, fmtClock } from './random.js';
import { spotOf, phaseOf, rodOf, lineOf, lureOf, goalProgress, discoveredCount, shopItems } from './state.js';
import { ROD_TIP, distToX, xToDist, moodInfo, fishX } from './fishing.js';

const W = VIEW.w, H = VIEW.h, SW = VIEW.sceneW, WY = VIEW.waterY;
const INK = '#12222e';
let ctx = null;
let S = null;

function text(str, x, y, size = 18, color = '#fff', align = 'left', weight = 700, font = 'system-ui, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,20,30,0.45)';
  ctx.fillText(str, x + 1.5, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function panel(x, y, w, h, fill = 'rgba(13,32,46,0.88)', stroke = 'rgba(255,255,255,0.18)', r = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke();
}
function button(id, x, y, w, h, label, opts = {}) {
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  const fill = opts.disabled ? 'rgba(70,84,94,0.85)' : hover ? (opts.hover || '#ffb36b') : (opts.fill || '#e8834e');
  panel(x, y, w, h, fill, 'rgba(255,255,255,0.35)', 12);
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#c8d2d8' : (opts.color || '#fff8ec'), 'center', 800);
  if (!opts.disabled) S.buttons.push({ id, x, y, w, h });
  return hover;
}
function bar(x, y, w, h, frac, fill, back = 'rgba(255,255,255,0.16)') {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = back; ctx.fill();
  if (frac > 0) {
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2);
    ctx.fillStyle = fill; ctx.fill();
  }
}

// ---------- fish ----------
export function drawFish(c, sp, x, y, scale, flip = 1, wag = 0, ghost = false) {
  const L = 120 * sp.len * scale, D = 62 * sp.deep * scale * 1.7;
  c.save();
  c.translate(x, y);
  c.scale(flip, 1);
  if (ghost) c.globalAlpha = 0.4;
  const wagX = Math.sin(wag) * L * 0.05;
  // tail
  c.fillStyle = sp.fin;
  c.beginPath();
  c.moveTo(-L * 0.42, 0);
  c.quadraticCurveTo(-L * 0.72, -D * 0.75 + wagX, -L * 0.78, -D * 0.62 + wagX);
  c.quadraticCurveTo(-L * 0.62, 0, -L * 0.78, D * 0.62 + wagX);
  c.quadraticCurveTo(-L * 0.72, D * 0.75 + wagX, -L * 0.42, 0);
  c.fill();
  // body
  const grad = c.createLinearGradient(0, -D / 2, 0, D / 2);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.62, sp.body); grad.addColorStop(1, sp.belly);
  c.fillStyle = grad;
  c.beginPath();
  c.moveTo(L * 0.52, 0);
  c.quadraticCurveTo(L * 0.3, -D * 0.58, -L * 0.12, -D * 0.5);
  c.quadraticCurveTo(-L * 0.46, -D * 0.34, -L * 0.48, 0);
  c.quadraticCurveTo(-L * 0.46, D * 0.34, -L * 0.12, D * 0.5);
  c.quadraticCurveTo(L * 0.3, D * 0.58, L * 0.52, 0);
  c.fill();
  if (sp.ray) { // wide wings
    c.fillStyle = sp.body;
    c.beginPath();
    c.moveTo(L * 0.3, -D * 0.1);
    c.quadraticCurveTo(-L * 0.1, -D * 1.15, -L * 0.55, -D * 0.2);
    c.quadraticCurveTo(-L * 0.2, D * 0.12, L * 0.3, D * 0.16);
    c.fill();
  }
  // dorsal + side fin
  c.fillStyle = sp.fin;
  c.beginPath();
  c.moveTo(-L * 0.05, -D * 0.46);
  c.quadraticCurveTo(L * 0.12, -D * 0.86, L * 0.3, -D * 0.4);
  c.quadraticCurveTo(L * 0.1, -D * 0.3, -L * 0.05, -D * 0.46);
  c.fill();
  c.beginPath();
  c.ellipse(L * 0.08, D * 0.18, L * 0.09, D * 0.13, 0.6 + Math.sin(wag * 1.3) * 0.25, 0, 6.29);
  c.fill();
  // pattern, clipped to the body
  c.save();
  c.beginPath();
  c.moveTo(L * 0.52, 0);
  c.quadraticCurveTo(L * 0.3, -D * 0.58, -L * 0.12, -D * 0.5);
  c.quadraticCurveTo(-L * 0.46, -D * 0.34, -L * 0.48, 0);
  c.quadraticCurveTo(-L * 0.46, D * 0.34, -L * 0.12, D * 0.5);
  c.quadraticCurveTo(L * 0.3, D * 0.58, L * 0.52, 0);
  c.clip();
  if (sp.pattern === 'stripes' || sp.pattern === 'bands') {
    c.fillStyle = 'rgba(18,34,46,0.34)';
    for (let i = 0; i < 5; i++) {
      const bx = L * (0.34 - i * 0.17);
      c.beginPath();
      c.ellipse(bx, 0, L * 0.045, D * 0.56, 0.22, 0, 6.29);
      c.fill();
    }
  } else if (sp.pattern === 'spots') {
    c.fillStyle = sp.id === 'koi' ? 'rgba(232,106,78,0.85)' : 'rgba(18,34,46,0.3)';
    const spots = [[0.3, -0.18], [0.12, 0.14], [-0.05, -0.24], [-0.22, 0.1], [0.22, 0.26], [-0.34, -0.12]];
    for (const [sx, sy] of spots) { c.beginPath(); c.arc(L * sx, D * sy, D * 0.13, 0, 6.29); c.fill(); }
  } else if (sp.pattern === 'glow') {
    c.fillStyle = 'rgba(160,255,240,0.9)';
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(L * (0.36 - i * 0.15), Math.sin(i * 1.7) * D * 0.16, Math.max(2, D * 0.055), 0, 6.29); c.fill(); }
    c.strokeStyle = 'rgba(160,255,240,0.55)'; c.lineWidth = Math.max(2, D * 0.05);
    c.beginPath(); c.moveTo(L * 0.44, 0); c.quadraticCurveTo(0, D * 0.2, -L * 0.46, 0); c.stroke();
  }
  c.restore();
  // gill + eye + mouth
  c.strokeStyle = 'rgba(18,34,46,0.35)'; c.lineWidth = Math.max(1.6, D * 0.04);
  c.beginPath(); c.arc(L * 0.3, 0, D * 0.34, -1.1, 1.1); c.stroke();
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(L * 0.38, -D * 0.14, Math.max(3, D * 0.11), 0, 6.29); c.fill();
  c.fillStyle = INK;
  c.beginPath(); c.arc(L * 0.4, -D * 0.14, Math.max(1.8, D * 0.06), 0, 6.29); c.fill();
  c.strokeStyle = 'rgba(18,34,46,0.6)';
  c.beginPath(); c.arc(L * 0.47, D * 0.08, D * 0.1, 0.4, 2.4); c.stroke();
  if (sp.teeth) {
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      const tx = L * (0.44 - i * 0.05);
      c.beginPath(); c.moveTo(tx, D * 0.13); c.lineTo(tx - L * 0.02, D * 0.13); c.lineTo(tx - L * 0.01, D * 0.24); c.fill();
    }
  }
  if (sp.whiskers) {
    c.strokeStyle = 'rgba(240,248,255,0.85)'; c.lineWidth = Math.max(1.6, D * 0.035);
    for (const sgn of [-1, 1]) {
      c.beginPath();
      c.moveTo(L * 0.48, D * 0.1 * sgn);
      c.quadraticCurveTo(L * 0.72, D * 0.3 * sgn, L * 0.86, D * 0.12 * sgn + Math.sin(wag) * 3);
      c.stroke();
    }
  }
  if (sp.crown) {
    c.fillStyle = '#ffd75e';
    const cx = L * 0.34, cy = -D * 0.52, cw = L * 0.16, ch = D * 0.34;
    c.beginPath();
    c.moveTo(cx - cw / 2, cy); c.lineTo(cx - cw / 2, cy - ch * 0.6); c.lineTo(cx - cw / 6, cy - ch * 0.25);
    c.lineTo(cx, cy - ch); c.lineTo(cx + cw / 6, cy - ch * 0.25); c.lineTo(cx + cw / 2, cy - ch * 0.6);
    c.lineTo(cx + cw / 2, cy); c.closePath(); c.fill();
  }
  c.restore();
}

// ---------- scenery ----------
function skyAndWater() {
  const ph = phaseOf(S);
  const sky = ctx.createLinearGradient(0, 0, 0, WY);
  sky.addColorStop(0, ph.sky[0]); sky.addColorStop(0.62, ph.sky[1]); sky.addColorStop(1, ph.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, SW, WY);
  // sun / moon + reflection column
  const sunX = ph.id === 'morning' ? 690 : ph.id === 'night' ? 720 : 640;
  ctx.fillStyle = ph.sun;
  ctx.globalAlpha = 0.28;
  ctx.beginPath(); ctx.arc(sunX, ph.sunY, 74, 0, 6.29); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(sunX, ph.sunY, ph.id === 'night' ? 30 : 42, 0, 6.29); ctx.fill();
  if (ph.id === 'night') {
    ctx.fillStyle = ph.sky[0];
    ctx.beginPath(); ctx.arc(sunX + 16, ph.sunY - 8, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 137.5) % SW, sy = (i * 89.3) % 300;
      ctx.globalAlpha = 0.35 + ((i * 7) % 10) / 16;
      ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }
  // clouds
  ctx.fillStyle = ph.id === 'night' ? 'rgba(30,44,74,0.8)' : 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + S.time * (4 + i)) % (SW + 220)) - 110;
    const cy = 138 + i * 30;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.55, 0, 0, 6.29); ctx.fill();
    }
  }
  // far mountains + lighthouse headland
  ctx.fillStyle = ph.id === 'morning' ? 'rgba(90,130,150,0.55)' : 'rgba(24,38,64,0.65)';
  ctx.beginPath();
  ctx.moveTo(0, WY); ctx.lineTo(120, 300); ctx.lineTo(260, 372); ctx.lineTo(420, 282);
  ctx.lineTo(560, 368); ctx.lineTo(700, 316); ctx.lineTo(SW, 392); ctx.lineTo(SW, WY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = ph.id === 'morning' ? 'rgba(60,100,110,0.8)' : 'rgba(16,30,50,0.9)';
  ctx.beginPath();
  ctx.moveTo(742, WY); ctx.quadraticCurveTo(800, 356, 902, 372); ctx.lineTo(902, WY); ctx.closePath(); ctx.fill();
  // lighthouse
  ctx.save(); ctx.translate(828, 372);
  ctx.fillStyle = '#e8e2d4'; ctx.fillRect(-13, -86, 26, 86);
  ctx.fillStyle = '#c94e4e'; ctx.fillRect(-13, -70, 26, 16); ctx.fillRect(-13, -36, 26, 16);
  ctx.fillStyle = '#2b3a4a'; ctx.fillRect(-16, -98, 32, 13);
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-8, -94, 16, 8);
  if (ph.id === 'night' || ph.id === 'dusk') {
    const beam = ctx.createLinearGradient(0, -90, -330, -40);
    beam.addColorStop(0, 'rgba(255,233,168,0.4)'); beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(-8, -94); ctx.lineTo(-340, -150); ctx.lineTo(-340, -10); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // water
  const water = ctx.createLinearGradient(0, WY, 0, H);
  water.addColorStop(0, ph.water[0]); water.addColorStop(1, ph.water[1]);
  ctx.fillStyle = water; ctx.fillRect(0, WY, SW, H - WY);
  // sun glitter
  ctx.fillStyle = ph.sun;
  for (let i = 0; i < 46; i++) {
    const gy = WY + 8 + i * 6.4;
    const spread = 16 + i * 2.6;
    const gx = sunX + Math.sin(S.time * 1.7 + i * 2.4) * spread * 0.7;
    ctx.globalAlpha = Math.max(0.04, 0.4 - i * 0.008);
    ctx.fillRect(gx - spread / 2, gy, spread, 2.6);
  }
  ctx.globalAlpha = 1;
  // wave strokes
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const wy = WY + 34 + row * 40;
    ctx.beginPath();
    for (let x = 0; x <= SW; x += 26) {
      const yy = wy + Math.sin(x * 0.02 + S.time * 1.4 + row * 1.8) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // underwater fish shadows
  for (const sh of S.shadows) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.translate(sh.x, sh.y + Math.sin(S.time * 1.3 + sh.wob) * 5);
    ctx.scale(sh.dir, 1);
    ctx.fillStyle = '#0d2436';
    ctx.beginPath(); ctx.ellipse(0, 0, 34 * sh.size, 11 * sh.size, 0, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-30 * sh.size, 0); ctx.lineTo(-48 * sh.size, -13 * sh.size); ctx.lineTo(-48 * sh.size, 13 * sh.size);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // birds
  if (ph.id !== 'night') {
    ctx.strokeStyle = 'rgba(24,38,54,0.75)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 260 + S.time * 22) % (SW + 160)) - 80;
      const by = 92 + i * 26 + Math.sin(S.time * 2 + i) * 6;
      const flap = Math.sin(S.time * 7 + i * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function spotProps() {
  const id = S.spotId;
  if (id === 'reeds') {
    for (let i = 0; i < 26; i++) {
      const x = 292 + i * 24 + ((i * 37) % 13);
      if (x > 884) break;
      const hgt = 66 + ((i * 53) % 58);
      const sway = Math.sin(S.time * 1.2 + i) * 5;
      ctx.strokeStyle = i % 3 ? '#4e7a3a' : '#6d9a4e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, WY + 44); ctx.quadraticCurveTo(x + sway, WY + 44 - hgt * 0.6, x + sway * 1.7, WY + 44 - hgt); ctx.stroke();
      if (i % 3 === 0) { ctx.fillStyle = '#7a4a2b'; ctx.beginPath(); ctx.ellipse(x + sway * 1.7, WY + 36 - hgt, 5, 15, sway * 0.03, 0, 6.29); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(90,150,90,0.75)';
    for (const [x, y, r] of [[420, 560, 30], [640, 620, 38], [790, 545, 26], [520, 672, 34]]) {
      ctx.beginPath(); ctx.ellipse(x, y + Math.sin(S.time + x) * 2, r, r * 0.32, 0, 0.3, 6.0); ctx.fill();
    }
  } else if (id === 'pier') {
    ctx.fillStyle = '#5d4630';
    for (const x of [356, 520, 684, 828]) ctx.fillRect(x, WY - 66, 20, 190);
    ctx.fillStyle = '#7a5c3e'; ctx.fillRect(330, WY - 86, 572, 20);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = 338; x < 896; x += 42) ctx.fillRect(x, WY - 86, 3, 20);
    ctx.fillStyle = '#a8763e';
    ctx.fillRect(742, WY - 128, 46, 42); ctx.fillRect(792, WY - 116, 36, 30);
    ctx.strokeStyle = 'rgba(60,40,20,0.7)'; ctx.lineWidth = 3;
    ctx.strokeRect(742, WY - 128, 46, 42); ctx.strokeRect(792, WY - 116, 36, 30);
    ctx.fillStyle = '#c94e4e'; ctx.beginPath(); ctx.arc(560, WY + 96, 15, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(546, WY + 90, 28, 9);
  } else if (id === 'channel') {
    // fishing boat riding the current
    const bob = Math.sin(S.time * 1.1) * 5;
    ctx.save(); ctx.translate(782, WY + 6 + bob); ctx.rotate(Math.sin(S.time * 0.9) * 0.02);
    ctx.fillStyle = '#8c4a3a';
    ctx.beginPath(); ctx.moveTo(-96, 0); ctx.lineTo(96, 0); ctx.lineTo(70, 40); ctx.lineTo(-66, 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d4'; ctx.fillRect(-96, -9, 192, 10);
    ctx.fillStyle = '#5d4630'; ctx.fillRect(-4, -104, 8, 96);
    ctx.fillStyle = 'rgba(255,248,236,0.95)';
    ctx.beginPath(); ctx.moveTo(6, -100); ctx.lineTo(6, -16); ctx.lineTo(72, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c94e6d';
    ctx.beginPath(); ctx.moveTo(-6, -96); ctx.lineTo(-6, -20); ctx.lineTo(-52, -20); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(826, WY + 150 + Math.sin(S.time * 1.6) * 4, 14, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2b3a4a'; ctx.fillRect(820, WY + 126 + Math.sin(S.time * 1.6) * 4, 12, 16);
  } else if (id === 'mangrove') {
    for (const bx of [330, 520, 720, 856]) {
      ctx.strokeStyle = '#3d4c3a'; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(bx, WY - 150); ctx.quadraticCurveTo(bx + 8, WY - 60, bx, WY + 30); ctx.stroke();
      ctx.lineWidth = 7;
      for (const dx of [-44, -20, 22, 48]) {
        ctx.beginPath(); ctx.moveTo(bx, WY - 6);
        ctx.quadraticCurveTo(bx + dx * 0.6, WY + 42, bx + dx, WY + 96);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(46,110,72,0.92)';
      for (const [ox, oy, r] of [[0, -176, 62], [-52, -146, 44], [54, -148, 46]]) {
        ctx.beginPath(); ctx.ellipse(bx + ox, WY + oy, r, r * 0.62, 0, 0, 6.29); ctx.fill();
      }
    }
    if (phaseOf(S).id === 'night' || phaseOf(S).id === 'dusk') {
      ctx.fillStyle = '#ffe9a8';
      for (let i = 0; i < 22; i++) {
        const fx = 320 + ((i * 173 + Math.sin(S.time * 0.7 + i * 3) * 26) % 560);
        const fy = WY - 60 + ((i * 67) % 130) + Math.cos(S.time + i) * 8;
        ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(S.time * 1.6 + i * 2.1));
        ctx.beginPath(); ctx.arc(fx, fy, 3, 0, 6.29); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
}

function dockAndFisher() {
  // dock
  ctx.fillStyle = '#6d5136';
  ctx.fillRect(0, WY - 8, 292, 22);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  for (let x = 8; x < 292; x += 38) ctx.fillRect(x, WY - 8, 3, 22);
  ctx.fillStyle = '#543e28';
  ctx.fillRect(36, WY + 12, 18, 120); ctx.fillRect(232, WY + 12, 18, 120);
  // tackle box + bucket of bait
  ctx.fillStyle = '#c94e4e'; ctx.fillRect(52, WY - 40, 58, 32);
  ctx.fillStyle = '#8c3232'; ctx.fillRect(52, WY - 40, 58, 9);
  ctx.fillStyle = '#4e7fc9';
  ctx.beginPath(); ctx.moveTo(196, WY - 8); ctx.lineTo(204, WY - 42); ctx.lineTo(238, WY - 42); ctx.lineTo(246, WY - 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#cfe6f5'; ctx.beginPath(); ctx.ellipse(221, WY - 42, 17, 5, 0, 0, 6.29); ctx.fill();
  // fisher
  const bend = S.phase === 'fighting' && S.hooked ? clamp(S.hooked.tension / 130, 0, 1)
    : S.phase === 'charging' ? 0.35 + S.power / 220 : 0.12;
  const lean = bend * 14;
  const fx = 150, fy = WY - 8;
  ctx.strokeStyle = '#2b3a4a'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx, fy - 62); ctx.lineTo(fx - 16, fy - 4); ctx.stroke(); // back leg
  ctx.beginPath(); ctx.moveTo(fx, fy - 62); ctx.lineTo(fx + 24, fy - 4); ctx.stroke(); // front leg
  ctx.fillStyle = '#22303e';
  ctx.fillRect(fx - 30, fy - 10, 26, 10); ctx.fillRect(fx + 14, fy - 10, 28, 10); // boots
  // jacket body leaning into the fight
  ctx.save();
  ctx.translate(fx, fy - 62); ctx.rotate(lean * 0.006);
  ctx.fillStyle = '#e8834e';
  ctx.beginPath(); ctx.roundRect(-21, -64, 44, 68, 15); ctx.fill();
  ctx.fillStyle = '#c9652f'; ctx.fillRect(-21, -18, 44, 10);
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(4, -82, 19, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2b20';
  ctx.beginPath(); ctx.arc(4, -90, 19, 3.4, 6.1); ctx.fill();
  ctx.fillStyle = '#ffd75e'; // sou'wester hat
  ctx.beginPath(); ctx.ellipse(4, -94, 30, 8, -0.08, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -102, 17, 12, 0, 3.14, 6.29); ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(15, -82, 2.6, 0, 6.29); ctx.fill();
  ctx.restore();
  // arms to the rod grip
  const grip = { x: 196 + lean * 0.4, y: 330 + bend * 16 };
  ctx.strokeStyle = '#e8834e'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(fx + 14, fy - 108); ctx.quadraticCurveTo(178, 348, grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#d9753f';
  ctx.beginPath(); ctx.moveTo(fx + 8, fy - 96); ctx.quadraticCurveTo(172, 366, grip.x - 14, grip.y + 18); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 8, 0, 6.29); ctx.fill();
  // rod, bending toward the fish
  const tip = { x: ROD_TIP.x + bend * 46, y: ROD_TIP.y + bend * 88 };
  S._tip = tip;
  ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 34);
  ctx.quadraticCurveTo(grip.x + 44, grip.y - 66, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#7a5c3e'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 34);
  ctx.quadraticCurveTo(grip.x + 44, grip.y - 66, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#2b3a4a';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 22, 13, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#c9d6df'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 22, 8, S.time * (S.phase === 'fighting' && S.mouse.down ? 9 : 0.6), S.time * 0.6 + 4); ctx.stroke();
}

function lineAndBobber() {
  const tip = S._tip || ROD_TIP;
  let end = null;
  if (S.phase === 'flying') end = { x: S.lure.x, y: S.lure.y };
  else if (['waiting', 'bite'].includes(S.phase)) end = { x: S.bobber.x, y: S.bobber.y - S.bobber.dip * 0.4 };
  else if (S.phase === 'fighting' && S.hooked) end = { x: fishX(S) - 52 * S.hooked.species.len, y: fishSurfaceY() };
  else if (S.phase === 'idle' || S.phase === 'charging') end = { x: tip.x + 26, y: tip.y + 66 + Math.sin(S.time * 2) * 4 };
  if (!end) return;
  const tension = S.phase === 'fighting' && S.hooked ? S.hooked.tension : 30;
  const sag = clamp(120 - tension * 1.05, 4, 120);
  ctx.strokeStyle = S.phase === 'fighting'
    ? (tension > 92 ? '#ff5a4e' : tension > 72 ? '#ffb36b' : 'rgba(255,255,255,0.92)')
    : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = S.phase === 'fighting' ? 2.6 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (S.phase === 'waiting' || S.phase === 'bite' || S.phase === 'flying') {
    const bx = end.x, by = end.y;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e83e3e';
    ctx.beginPath(); ctx.arc(bx, by, 10, 3.14, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd75e'; ctx.fillRect(bx - 2, by - 24, 4, 15);
  }
}

function fishSurfaceY() {
  const h = S.hooked;
  if (!h) return WY + 40;
  const jump = h.jumpT > 0 ? Math.sin((0.85 - h.jumpT) / 0.85 * Math.PI) * 120 : 0;
  return WY + 44 + h.dist * 0.8 - jump;
}

function fightScene() {
  const h = S.hooked;
  if (!h) return;
  const fx = fishX(S), fy = fishSurfaceY();
  const scale = 0.42 + h.species.len * 0.3 + clamp(h.kg / 34, 0, 0.34);
  // shadow under the fish, then the fish breaking the surface
  ctx.fillStyle = 'rgba(8,26,40,0.4)';
  ctx.beginPath(); ctx.ellipse(fx, WY + 58 + h.dist * 0.8, 86 * scale, 15, 0, 0, 6.29); ctx.fill();
  drawFish(ctx, h.species, fx, fy, scale, -1, S.time * 11);
  if (h.jumpT <= 0) { // waterline foam over the belly
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 9; i++) {
      const ox = (i - 4) * 17 * scale + Math.sin(S.time * 6 + i * 2) * 5;
      ctx.beginPath(); ctx.ellipse(fx + ox, fy + 16 * scale, 13, 4.5, 0, 0, 6.29); ctx.fill();
    }
  }
}

function effects() {
  for (const r of S.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.65 * (1 - r.t / 1.6)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.19, 0, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,248,255,0.92)';
  for (const p of S.splashes) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of S.floaters) {
    ctx.globalAlpha = 1 - Math.max(0, f.t - 1.4) / 0.8;
    text(f.text, f.x, f.y - f.t * 34, 21, f.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

function aimMarker() {
  if (S.phase !== 'idle' && S.phase !== 'charging') return;
  const x = S.aimX, y = WY + 26 + xToDist(x) * 1.15;
  const pulse = 1 + Math.sin(S.time * 3.4) * 0.12;
  ctx.strokeStyle = 'rgba(255,215,94,0.95)'; ctx.lineWidth = 3.4;
  for (const r of [20, 36, 54]) {
    ctx.beginPath(); ctx.ellipse(x, y, r * pulse, r * 0.32 * pulse, 0, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.29); ctx.fill();
  panel(x - 62, y - 58, 124, 34, 'rgba(13,32,46,0.82)');
  text(`${xToDist(x).toFixed(0)} m · ${xToDist(x) > 30 ? 'DEEP' : xToDist(x) > 18 ? 'MID' : 'NEAR'}`, x, y - 40, 17, '#ffe9a8', 'center', 800);
  if (S.phase === 'charging') {
    // power meter beside the fisher
    panel(238, 452, 30, 196, 'rgba(13,32,46,0.85)');
    const frac = S.power / 100;
    ctx.fillStyle = frac > 0.85 ? '#ff5a4e' : frac > 0.55 ? '#ffb36b' : '#7fd069';
    ctx.beginPath(); ctx.roundRect(243, 452 + 196 * (1 - frac) + 5, 20, 196 * frac - 8, 8); ctx.fill();
    text('POWER', 253, 436, 15, '#fff', 'center', 800);
    text(`${Math.round(S.power)}%`, 253, 666, 17, '#ffe9a8', 'center', 800);
  }
}

function fightHud() {
  const h = S.hooked;
  if (!h) return;
  const mood = moodInfo(h.mood);
  const line = lineOf(S);
  panel(228, 596, 650, 104, 'rgba(10,26,40,0.9)');
  drawFish(ctx, h.species, 292, 636, 0.42, 1, S.time * 8);
  text(`${h.species.name} · ${h.kg.toFixed(1)} kg`, 356, 620, 21, '#fff', 'left', 800);
  text(`${h.dist.toFixed(1)} m to the dock`, 356, 648, 17, '#bfe0f2', 'left', 700);
  const moodColor = h.mood === 'rest' ? '#a8e6a1' : h.mood === 'surge' ? '#ff8a7a' : '#ffd75e';
  text(mood.label, 852, 616, 22, moodColor, 'right', 900);
  text(mood.hint, 852, 640, 15, '#e8f2f8', 'right', 700);
  // tension meter with green zone and snap zone
  const mx = 248, mw = 610, my = 672;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, 17, 8); ctx.fill();
  ctx.fillStyle = 'rgba(127,208,105,0.55)';
  ctx.fillRect(mx + mw * 0.35, my, mw * 0.43, 17);
  ctx.fillStyle = 'rgba(255,90,78,0.65)';
  ctx.fillRect(mx + mw * (line.cap / (line.cap + 24)), my, mw * (24 / (line.cap + 24)), 17);
  const frac = clamp(h.tension / (line.cap + 24), 0, 1);
  ctx.fillStyle = h.tension > line.cap ? '#ff5a4e' : h.tension > 78 ? '#ffb36b' : '#7fd8e8';
  ctx.beginPath(); ctx.roundRect(mx, my, Math.max(17, mw * frac), 17, 8); ctx.fill();
  text('LINE TENSION', mx, my - 13, 14, '#bfe0f2', 'left', 800);
  text(h.tension < 11 ? 'SLACK! Reel or it shakes free' : h.tension > line.cap ? 'SNAPPING! Release!' : 'Hold = reel · Release = ease off',
    mx + mw, my - 13, 15, h.tension > line.cap || h.tension < 11 ? '#ff8a7a' : '#e8f2f8', 'right', 800);
}

function topHud() {
  const ph = phaseOf(S);
  panel(12, 10, 878, 52, 'rgba(10,26,40,0.78)');
  text(`DAY ${S.day} of ${SEASON_DAYS}`, 28, 36, 20, '#ffe9a8', 'left', 900);
  text(`${fmtClock(S.clock)} · ${ph.name}`, 196, 36, 19, '#fff', 'left', 800);
  text(spotOf(S).name, 452, 36, 20, '#fff', 'center', 900);
  text(`Lv ${S.level}`, 640, 36, 18, '#a8e6e0', 'left', 800);
  // coin purse
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(726, 36, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.beginPath(); ctx.arc(726, 36, 9, 0, 6.29); ctx.fill();
  text(`${S.coins}`, 748, 36, 21, '#ffe9a8', 'left', 900);
  if (S.muted) {
    // Two short lines in the Caught corner, so the indicator fits the HUD
    // strip without pushing the coin purse or spot name around.
    text(`Caught ${S.totalCaught}`, 874, 25, 16, '#bfe0f2', 'right', 800);
    text('🔇 MUTED (M)', 874, 47, 14, '#ff8a7a', 'right', 900);
  } else {
    text(`Caught ${S.totalCaught}`, 874, 36, 18, '#bfe0f2', 'right', 800);
  }
  // spot tabs
  SPOTS.forEach((spot, i) => {
    const x = 12 + i * 222, y = 70;
    const locked = S.level < spot.unlock;
    const active = S.spotId === spot.id;
    panel(x, y, 212, 42, active ? 'rgba(232,131,78,0.95)' : 'rgba(10,26,40,0.72)', active ? '#ffd75e' : 'rgba(255,255,255,0.2)');
    text(locked ? `🔒 ${spot.name} · Lv${spot.unlock}` : `${i + 1} · ${spot.name}`, x + 106, y + 21, 17, locked ? '#9fb4c0' : '#fff', 'center', 800);
    S.buttons.push({ id: `spot:${spot.id}`, x, y, w: 212, h: 42 });
  });
}

function messageBar() {
  panel(12, 704, 878, 38, 'rgba(10,26,40,0.82)');
  text(S.message, 28, 723, 18, '#f4f9fc', 'left', 700);
  text('Hold/Space cast · L log · B shop · ? H help', 874, 723, 15, '#9fc4d8', 'right', 700);
}

function sidebar() {
  const x = SW;
  ctx.fillStyle = '#0e2436';
  ctx.fillRect(x, 0, W - x, H);
  ctx.fillStyle = '#e8834e';
  ctx.fillRect(x, 0, 4, H);
  text('MISTFALL', x + 150, 34, 30, '#ffe9a8', 'center', 900, 'Georgia, serif');
  text('HARBOR', x + 150, 66, 30, '#fff', 'center', 900, 'Georgia, serif');
  text('catch log & dock ledger', x + 150, 92, 15, '#9fc4d8', 'center', 600);
  // season goal
  panel(x + 16, 108, 266, 66, 'rgba(255,255,255,0.06)');
  text(`SEASON GOAL · ${SEASON_GOAL} coins`, x + 30, 128, 15, '#bfe0f2', 'left', 800);
  bar(x + 30, 142, 238, 14, goalProgress(S), '#ffd75e');
  text(`${S.earnedSeason} earned`, x + 30, 164, 15, '#ffe9a8', 'left', 800);
  text(`Day ${S.day}/${SEASON_DAYS}`, x + 268, 164, 15, '#bfe0f2', 'right', 700);
  // today's catch
  text("TODAY'S CATCH", x + 16, 196, 18, '#fff', 'left', 900);
  text(`${S.todayCatch.length} fish`, x + 282, 196, 16, '#9fc4d8', 'right', 700);
  let y = 216;
  if (S.todayCatch.length === 0) {
    panel(x + 16, y, 266, 58, 'rgba(255,255,255,0.05)');
    text('Nothing yet — the harbor', x + 150, y + 20, 16, '#9fc4d8', 'center', 600);
    text('is waiting for your first cast.', x + 150, y + 42, 16, '#9fc4d8', 'center', 600);
    y += 68;
  } else {
    for (const c of S.todayCatch.slice(0, 5)) {
      const sp = speciesById(c.speciesId);
      panel(x + 16, y, 266, 46, 'rgba(255,255,255,0.06)');
      drawFish(ctx, sp, x + 52, y + 23, 0.3, 1, S.time * 4);
      text(sp.name, x + 92, y + 15, 15.5, '#fff', 'left', 800);
      text(`${c.kg.toFixed(1)} kg`, x + 92, y + 34, 14, '#9fc4d8', 'left', 600);
      text(c.kept ? `+${c.coins}` : 'released', x + 270, y + 34, 16, c.kept ? '#ffd75e' : '#a8e6e0', 'right', 900);
      y += 52;
    }
  }
  panel(x + 16, 492, 266, 54, 'rgba(255,215,94,0.13)', 'rgba(255,215,94,0.4)');
  text("DAY'S WORTH", x + 30, 510, 15, '#ffe9a8', 'left', 800);
  text(`${S.earnedToday} coins`, x + 30, 532, 22, '#fff', 'left', 900);
  text(`${discoveredCount(S)}/${SPECIES.length} species`, x + 270, 532, 15, '#bfe0f2', 'right', 700);
  // equipped gear
  text('GEAR', x + 16, 568, 16, '#fff', 'left', 900);
  text(`${rodOf(S).name} · ${lineOf(S).name}`, x + 16, 592, 15, '#bfe0f2', 'left', 600);
  text(lureOf(S).name, x + 16, 614, 15, '#bfe0f2', 'left', 600);
  button('log', x + 16, 632, 128, 48, '📖 LOG (L)', { fill: '#2d5a78', hover: '#3a7396', size: 17 });
  button('shop', x + 154, 632, 128, 48, '🛒 SHOP (B)', { fill: '#2d5a78', hover: '#3a7396', size: 17 });
  text(`Level ${S.level} · ${S.xp} XP`, x + 150, 706, 15, '#9fc4d8', 'center', 700);
}

function toast() {
  if (!S.toast) return;
  const a = S.toast.t < 0.25 ? S.toast.t / 0.25 : S.toast.t > 2.7 ? Math.max(0, (3.2 - S.toast.t) / 0.5) : 1;
  ctx.globalAlpha = a;
  panel(251, 128, 400, 76, 'rgba(10,26,40,0.92)', 'rgba(255,215,94,0.55)');
  text(S.toast.text, 451, 156, 27, '#ffe9a8', 'center', 900);
  if (S.toast.sub) text(S.toast.sub, 451, 186, 16, '#e8f2f8', 'center', 600);
  ctx.globalAlpha = 1;
}

function caughtCard() {
  const c = S.lastCatch;
  if (!c) return;
  ctx.fillStyle = 'rgba(6,16,26,0.45)';
  ctx.fillRect(0, 0, SW, H);
  const pop = 1 + Math.sin(Math.min(1, S.time * 3) * Math.PI) * 0.02;
  ctx.save();
  ctx.translate(451, 368); ctx.scale(pop, pop); ctx.translate(-451, -368);
  panel(201, 138, 500, 460, 'rgba(13,36,54,0.97)', RARITY_COLOR[c.species.rarity], 20);
  text('CAUGHT!', 451, 176, 34, '#ffe9a8', 'center', 900);
  // rarity stars
  for (let i = 0; i < 5; i++) {
    text('★', 391 + i * 30, 212, 26, i < c.species.rarity ? RARITY_COLOR[c.species.rarity] : 'rgba(255,255,255,0.22)', 'center', 900);
  }
  const scale = 0.9 + c.species.len * 0.55 + clamp(c.kg / 30, 0, 0.45);
  ctx.fillStyle = 'rgba(79,163,196,0.25)';
  ctx.beginPath(); ctx.ellipse(451, 318, 205, 74, 0, 0, 6.29); ctx.fill();
  drawFish(ctx, c.species, 451, 312, scale, 1, S.time * 6);
  text(c.species.name, 451, 408, 31, '#fff', 'center', 900);
  text(`${RARITY[c.species.rarity]}${c.trophy ? ' · TROPHY SIZE!' : ''}`, 451, 440, 18, RARITY_COLOR[c.species.rarity], 'center', 800);
  text(`${c.kg.toFixed(1)} kg`, 331, 482, 24, '#bfe0f2', 'center', 900);
  text('weight', 331, 508, 14, '#9fc4d8', 'center', 600);
  text(`${c.coins} coins`, 571, 482, 24, '#ffd75e', 'center', 900);
  text('market value', 571, 508, 14, '#9fc4d8', 'center', 600);
  const known = S.log[c.species.id];
  text(known ? `In your log: ${known.count} caught · best ${known.bestKg.toFixed(1)} kg` : '★ NEW SPECIES for your log! ★',
    451, 540, 17, known ? '#9fc4d8' : '#a8e6a1', 'center', 800);
  ctx.restore();
  button('sell', 226, 612, 218, 58, `SELL · +${c.coins}`, { size: 21 });
  button('release', 458, 612, 218, 58, 'RELEASE · +XP', { fill: '#2d7a6d', hover: '#3a9a8a', size: 21 });
}

function titleScreen() {
  skyAndWater(); spotProps(); dockAndFisher(); effects();
  ctx.fillStyle = 'rgba(8,20,34,0.34)';
  ctx.fillRect(0, 0, SW, H);
  text('MISTFALL HARBOR', 451, 150, 74, '#fff8ec', 'center', 900, 'Georgia, serif');
  text('Cast at dawn. Read the bobber. Wrestle the deep.', 451, 204, 24, '#ffe9a8', 'center', 700);
  const cards = [
    ['🎯 CAST', 'Aim the golden ripple,\nhold to charge power'],
    ['👀 READ', 'Nibbles lie — hook only\nthe bursting BITE! ring'],
    ['🎣 REEL', 'Hold to reel, ease off\nwhen the fish runs'],
    ['🪙 TRADE', 'Sell the catch, buy gear,\nfill the species log'],
  ];
  cards.forEach(([head, body], i) => {
    const x = 36 + i * 216;
    panel(x, 468, 200, 118, 'rgba(10,26,40,0.88)');
    text(head, x + 100, 496, 21, '#ffe9a8', 'center', 900);
    body.split('\n').forEach((line, j) => text(line, x + 100, 530 + j * 24, 16.5, '#e8f2f8', 'center', 600));
  });
  text(`Season: ${SEASON_DAYS} days to earn ${SEASON_GOAL} coins and lift the Harbor Cup · ${SPECIES.length} species · 4 spots · dawn to night`,
    451, 624, 18, '#fff', 'center', 700);
  button('start', 326, 648, 250, 62, '▶ START FISHING', { size: 24 });
}

function logScreen() {
  ctx.fillStyle = '#0e2436'; ctx.fillRect(0, 0, SW, H);
  text('📖 CATCH LOG', 36, 48, 36, '#ffe9a8', 'left', 900);
  text(`${discoveredCount(S)} of ${SPECIES.length} species · ${S.totalCaught} fish landed · season earnings ${S.earnedSeason} coins`,
    36, 86, 18, '#bfe0f2', 'left', 600);
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 28 + col * 292, y = 112 + row * 128;
    const entry = S.log[sp.id];
    panel(x, y, 278, 116, entry ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)', entry ? RARITY_COLOR[sp.rarity] : 'rgba(255,255,255,0.12)');
    drawFish(ctx, sp, x + 82, y + 46, 0.52, 1, S.time * 3 + i, !entry);
    text(entry ? sp.name : '???', x + 168, y + 30, 17, entry ? '#fff' : '#7a94a6', 'left', 800);
    text(RARITY[sp.rarity], x + 168, y + 54, 14.5, RARITY_COLOR[sp.rarity], 'left', 800);
    if (entry) {
      text(`×${entry.count} · best ${entry.bestKg.toFixed(1)} kg`, x + 20, y + 92, 15.5, '#bfe0f2', 'left', 700);
      text(`${entry.totalCoins} coins`, x + 258, y + 92, 15.5, '#ffd75e', 'right', 800);
    } else {
      text(`${sp.spots.map((id) => SPOTS.find((s) => s.id === id).name).join(' / ')}`, x + 20, y + 92, 14, '#7a94a6', 'left', 600);
    }
  });
  button('back', 356, 636, 190, 54, '← BACK TO DOCK', { size: 18 });
}

function shopScreen() {
  ctx.fillStyle = '#0e2436'; ctx.fillRect(0, 0, SW, H);
  text('🛒 DOCK SHOP', 36, 48, 36, '#ffe9a8', 'left', 900);
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(724, 48, 15, 0, 6.29); ctx.fill();
  text(`${S.coins} coins`, 748, 48, 24, '#ffe9a8', 'left', 900);
  text('Gear changes the cast, the fight and what bites. Sell fish to afford the good stuff.', 36, 86, 17.5, '#bfe0f2', 'left', 600);
  const kinds = [['rod', '🎣 RODS'], ['line', '🧵 LINES'], ['lure', '🪱 LURES']];
  const items = shopItems(S);
  kinds.forEach(([kind, label], col) => {
    const x = 28 + col * 292;
    text(label, x + 139, 124, 20, '#fff', 'center', 900);
    items.filter((g) => g.kind === kind).forEach((g, row) => {
      const y = 146 + row * 158;
      panel(x, y, 278, 144, g.equipped ? 'rgba(232,131,78,0.22)' : 'rgba(255,255,255,0.06)',
        g.equipped ? '#ffb36b' : 'rgba(255,255,255,0.16)');
      text(g.name, x + 20, y + 28, 20, '#fff', 'left', 900);
      text(g.stat, x + 20, y + 58, 15.5, '#bfe0f2', 'left', 600);
      if (g.equipped) text('✓ EQUIPPED', x + 20, y + 112, 18, '#a8e6a1', 'left', 900);
      else if (g.owned) button(`buy:${g.id}`, x + 20, y + 88, 150, 42, 'EQUIP', { fill: '#2d5a78', size: 17 });
      else button(`buy:${g.id}`, x + 20, y + 88, 190, 42, `BUY · ${g.price} coins`,
        { disabled: !g.affordable, size: 17 });
      if (!g.owned && !g.affordable) text('sell more fish!', x + 258, y + 109, 14, '#ff8a7a', 'right', 700);
    });
  });
  button('back', 356, 636, 190, 54, '← BACK TO DOCK', { size: 18 });
}

function dayEndScreen() {
  skyAndWater(); spotProps(); dockAndFisher(); effects();
  ctx.fillStyle = 'rgba(6,16,26,0.55)'; ctx.fillRect(0, 0, SW, H);
  panel(201, 150, 500, 430, 'rgba(13,36,54,0.97)', 'rgba(255,215,94,0.5)', 20);
  text(`DAY ${S.day} DONE`, 451, 202, 40, '#ffe9a8', 'center', 900);
  text('The harbor lamps come on. The ledger:', 451, 244, 18, '#bfe0f2', 'center', 600);
  const rows = [
    ['Fish caught today', `${S.todayCatch.length}`],
    ["Day's worth", `${S.earnedToday} coins`],
    ['Season earnings', `${S.earnedSeason} / ${SEASON_GOAL} coins`],
    ['Species in log', `${discoveredCount(S)} / ${SPECIES.length}`],
    ['Coin purse', `${S.coins} coins`],
  ];
  rows.forEach(([k, v], i) => {
    text(k, 261, 300 + i * 42, 19, '#e8f2f8', 'left', 600);
    text(v, 641, 300 + i * 42, 20, '#ffd75e', 'right', 900);
  });
  bar(261, 522, 380, 16, goalProgress(S), '#ffd75e');
  button('nextday', 326, 552 - 40, 250, 0 + 56, `▶ DAY ${S.day + 1} — FIRST LIGHT`, { size: 20 });
}

function seasonEndScreen() {
  skyAndWater(); spotProps(); dockAndFisher(); effects();
  ctx.fillStyle = 'rgba(6,16,26,0.5)'; ctx.fillRect(0, 0, SW, H);
  panel(176, 130, 550, 470, 'rgba(13,36,54,0.97)', S.won ? '#ffd75e' : 'rgba(255,255,255,0.3)', 20);
  text(S.won ? '🏆 HARBOR CUP!' : 'SEASON OVER', 451, 190, 44, S.won ? '#ffd75e' : '#fff', 'center', 900);
  text(S.won ? 'Mistfall Harbor names you its finest fisher.' : `The cup slips away — ${SEASON_GOAL - S.earnedSeason} coins short.`,
    451, 240, 19, '#e8f2f8', 'center', 600);
  const rows = [
    ['Season earnings', `${S.earnedSeason} coins`],
    ['Fish landed', `${S.totalCaught}`],
    ['Species discovered', `${discoveredCount(S)} / ${SPECIES.length}`],
    ['Final level', `${S.level}`],
  ];
  rows.forEach(([k, v], i) => {
    text(k, 246, 304 + i * 44, 20, '#e8f2f8', 'left', 600);
    text(v, 656, 304 + i * 44, 21, '#ffd75e', 'right', 900);
  });
  button('freeplay', 226, 500, 220, 56, 'KEEP FISHING', { fill: '#2d7a6d', hover: '#3a9a8a', size: 19 });
  button('restart', 466, 500, 220, 56, '↻ NEW SEASON', { size: 19 });
}

// Pause and help dim only the scene, like the caught card: the sidebar
// ledger stays readable and the player keeps their bearings.
function pauseOverlay() {
  ctx.fillStyle = 'rgba(6,16,26,0.55)';
  ctx.fillRect(0, 0, SW, H);
  panel(251, 268, 400, 214, 'rgba(13,36,54,0.97)', 'rgba(255,215,94,0.55)', 20);
  text('⏸ PAUSED', 451, 330, 46, '#ffe9a8', 'center', 900);
  text(`Day ${S.day} · ${fmtClock(S.clock)} · ${spotOf(S).name}`, 451, 378, 18, '#bfe0f2', 'center', 700);
  text('Click or press P / Esc / Enter to resume', 451, 426, 18, '#e8f2f8', 'center', 700);
}

function helpOverlay() {
  ctx.fillStyle = 'rgba(6,16,26,0.62)';
  ctx.fillRect(0, 0, SW, H);
  panel(151, 104, 600, 542, 'rgba(13,36,54,0.97)', 'rgba(255,215,94,0.55)', 20);
  text('🎣 HOW TO FISH', 451, 150, 34, '#ffe9a8', 'center', 900);
  const rows = [
    ['Mouse / ← →', 'Aim — land on the golden ripple'],
    ['Hold + release', 'Charge power, release to cast'],
    ['Click / Space', 'Hook on BITE! — nibbles spook fish'],
    ['Hold / release', 'Reel / ease off — mind the tension'],
    ['1 – 4', 'Switch fishing spot'],
    ['L', 'Catch log'],
    ['B', 'Dock shop'],
    ['P / Esc', 'Pause / resume'],
    ['M', 'Mute / unmute sound'],
    ['H', 'Show / hide this help'],
  ];
  rows.forEach(([key, what], i) => {
    const y = 206 + i * 40;
    text(key, 336, y, 18, '#ffd75e', 'right', 900);
    text(what, 360, y, 18, '#e8f2f8', 'left', 600);
  });
  text('Press H or Esc, or click, to close', 451, 612, 17, '#9fc4d8', 'center', 700);
}

export function render(c, s) {
  ctx = c; S = s;
  s.buttons = [];
  ctx.clearRect(0, 0, W, H);
  if (s.screen === 'title') { titleScreen(); sidebar(); }
  else if (s.screen === 'log') { logScreen(); sidebar(); }
  else if (s.screen === 'shop') { shopScreen(); sidebar(); }
  else if (s.screen === 'dayend') { dayEndScreen(); sidebar(); }
  else if (s.screen === 'seasonend') { seasonEndScreen(); sidebar(); }
  else {
    skyAndWater();
    spotProps();
    aimMarker();
    dockAndFisher();
    if (s.phase === 'fighting') fightScene();
    lineAndBobber();
    effects();
    if (s.phase === 'bite') {
      const r = 44 + Math.sin(s.time * 14) * 9;
      ctx.strokeStyle = '#ffdf6b'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(s.bobber.x, s.bobber.y, r, r * 0.42, 0, 0, 6.29); ctx.stroke();
      text('!', s.bobber.x, s.bobber.y - 74, 64, '#ffdf6b', 'center', 900);
    }
    if (s.phase === 'idle') {
      panel(306, 560, 380, 52, 'rgba(10,26,40,0.85)', 'rgba(255,215,94,0.5)');
      text('HOLD mouse / SPACE to charge your cast', 496, 586, 19, '#ffe9a8', 'center', 800);
    }
    topHud();
    if (s.phase === 'fighting') fightHud();
    else messageBar();
    toast();
    if (s.phase === 'caught') caughtCard();
    sidebar();
  }
  // Overlays last so they sit above every screen; help above pause.
  if (s.paused) pauseOverlay();
  if (s.showHelp) helpOverlay();
}
