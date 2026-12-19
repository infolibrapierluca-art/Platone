(() => {
'use strict';
const cv = document.getElementById('c');
const g = cv.getContext('2d');
const W = 960, H = 512, T = 32, GRAV = 1800, JUMP = 640, SPEED = 230, PH = 28, PW = 20;
const LIGHT_PERIOD = 1.4; // secondi per ogni fase (acceso/spento) delle colonne di luce

const keys = { l: false, r: false, jump: false };
let jumpReq = false, shotReq = false;
let coyote = 0, jumpBuf = 0; // tolleranza di salto: poco dopo il bordo e poco prima dell'atterraggio
let state = 'title', paused = false, li = 0, L = null;
let bgCv = null, time = 0, shake = 0, msg = '', msgT = 0;
let solid = [], player = null, orbs = [], enemies = [], hazards = [], lights = [], guards = [];
let stones = [], shots = [], embers = [], dust = [], exitR = null, checkR = null, checkPos = null, checkOn = false, checkPt = null;
let lives = 3, invuln = 0, cool = 0, got = 0, need = 0;
let dead = false, respawnReq = false;

// ---------- utilità ----------
function tileSolid(tx, ty) {
  if (tx < 0 || tx >= 30) return true;
  if (ty < 0 || ty >= 16) return false;
  return solid[ty][tx];
}
function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function inside(x, y, b) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}
function lightOn(l) {
  return Math.floor(time / LIGHT_PERIOD + l.ph) % 2 === 0;
}
function wrap(text, maxW) {
  const words = text.split(' '), lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

// Sposta un box contro i solidi. Ritorna true se ha toccato il suolo o il soffitto sull'asse y.
function moveBox(e, dx, dy) {
  let hy = false;
  if (dx) {
    e.x += dx;
    const t = Math.floor(e.y / T), b = Math.floor((e.y + e.h - 1) / T);
    if (dx > 0) {
      const r = Math.floor((e.x + e.w - 1) / T);
      for (let ty = t; ty <= b; ty++) if (tileSolid(r, ty)) { e.x = r * T - e.w; break; }
    } else {
      const l = Math.floor(e.x / T);
      for (let ty = t; ty <= b; ty++) if (tileSolid(l, ty)) { e.x = (l + 1) * T; break; }
    }
  }
  if (dy) {
    e.y += dy;
    const l = Math.floor(e.x / T), r = Math.floor((e.x + e.w - 1) / T);
    if (dy > 0) {
      const b = Math.floor((e.y + e.h - 1) / T);
      for (let tx = l; tx <= r; tx++) if (tileSolid(tx, b)) { e.y = b * T - e.h; hy = true; break; }
    } else {
      const t = Math.floor(e.y / T);
      for (let tx = l; tx <= r; tx++) if (tileSolid(tx, t)) { e.y = (t + 1) * T; hy = true; break; }
    }
  }
  return hy;
}

// ---------- livelli ----------
function buildLevel(i) {
  li = i; L = LEVELS[i];
  solid = [];
  for (let y = 0; y < 16; y++) solid.push(new Array(30).fill(false));
  for (const [x, y, w, h] of L.solids)
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++)
      if (yy >= 0 && yy < 16 && xx >= 0 && xx < 30) solid[yy][xx] = true;
  hazards = (L.hazards || []).map(([x, y, w, h]) => ({ x: x * T, y: y * T, w: w * T, h: h * T }));
  lights = (L.lights || []).map(([x, y, w, h, ph]) => ({ x: x * T, y: y * T, w: w * T, h: h * T, ph }));
  orbs = L.orbs.map(([x, y]) => ({ x: x * T + T / 2, y: y * T + T / 2, got: false }));
  need = orbs.length; got = 0;
  enemies = L.enemies.map(([a, b, r]) => ({ x: a * T, y: r * T - 28, x0: a * T, x1: b * T, dir: 1, w: 26, h: 28 }));
  guards = (L.guards || []).map(([x, r]) => ({ x: x * T - 12, y: r * T - 40, w: 24, h: 40, cd: 1.5, stun: 0 }));
  stones = []; shots = []; embers = []; dust = [];
  const [sx, sy] = L.spawn;
  const start = { x: sx * T + 6, y: sy * T - PH };
  player = { x: start.x, y: start.y, w: PW, h: PH, vx: 0, vy: 0, ground: false, face: 1, anim: 0 };
  exitR = { x: L.exit[0] * T, y: L.exit[1] * T, w: T, h: T };
  // punto di controllo: colonna votiva; una volta toccata, la rinascita avviene lì
  checkPos = start; checkOn = false;
  if (L.check) {
    const [cx, cy] = L.check;
    checkR = { x: cx * T, y: (cy - 2) * T, w: T, h: 2 * T };
    checkPt = { x: cx * T, y: cy * T, cx, cy };
    checkPos = { x: cx * T + 6, y: cy * T - PH };
  } else { checkR = null; checkPt = null; }
  lives = 3; invuln = 0; cool = 0;
  coyote = 0; jumpBuf = 0;
  Art_buildBg();
}

function Art_buildBg() {
  bgCv = document.createElement('canvas');
  bgCv.width = W; bgCv.height = H;
  Art.buildBackground(bgCv.getContext('2d'), li, solid, L, W, H);
}

function respawn() {
  player.x = checkPos.x; player.y = checkPos.y;
  player.vx = 0; player.vy = 0;
}

function hurt() {
  if (invuln > 0 || dead) return;
  lives--; invuln = 1.4; shake = 0.35;
  Music.sfx('hit');
  if (lives <= 0) dead = true; else respawnReq = true;
}

function levelWon() {
  Music.sfx('win');
  if (li + 1 >= LEVELS.length) {
    state = 'end';
    setTimeout(() => Music.stop(), 2500);
    return;
  }
  buildLevel(li + 1);
  state = 'card';
}

// ---------- aggiornamento ----------
function update(dt) {
  time += dt; cool -= dt; invuln -= dt; msgT -= dt;
  const p = player;

  // salto con buffer e coyote time
  if (jumpReq) { jumpReq = false; jumpBuf = 0.12; }
  jumpBuf -= dt;
  coyote = p.ground ? 0.1 : coyote - dt;
  if (jumpBuf > 0 && coyote > 0) {
    p.vy = -JUMP; p.ground = false; coyote = 0; jumpBuf = 0;
    Music.sfx('jump');
  }
  // movimento orizzontale
  const ax = (keys.l ? -1 : 0) + (keys.r ? 1 : 0);
  p.vx = ax * SPEED;
  if (ax) { p.face = ax; p.anim += dt * 10; }
  // gravità: cade più in fretta di quanto sale; se il tasto salto viene rilasciato il salto si accorcia
  let grav = GRAV;
  if (p.vy > 0) grav = GRAV * 1.7;
  else if (!keys.jump) grav = GRAV * 2.4;
  p.vy = Math.min(900, p.vy + grav * dt);
  moveBox(p, p.vx * dt, 0);
  if (moveBox(p, 0, p.vy * dt)) { if (p.vy > 0) p.ground = true; p.vy = 0; }
  else p.ground = false;

  // punto di controllo
  if (checkR && !checkOn && overlap(p, checkR)) { checkOn = true; checkPos = { x: checkPt.cx * T + 6, y: checkPt.cy * T - PH }; msg = 'Il santuario ti accoglie: la rinascita avverrà qui'; msgT = 2.2; Music.sfx('orb'); }

  // luce lanciata (J / X / Z): dissolve le ombre, stordisce i opliti
  if (shotReq) {
    shotReq = false;
    if (cool <= 0) {
      cool = 0.35;
      shots.push({ x: p.x + p.w / 2 + p.face * 14, y: p.y + 12, vx: p.face * 520, t: 0.9 });
      Music.sfx('shot');
    }
  }
  for (const s of shots) {
    s.x += s.vx * dt; s.t -= dt;
    for (const e of enemies) if (!e.dead && inside(s.x, s.y, e)) {
      e.dead = true; s.t = 0; Music.sfx('stun');
      for (let k = 0; k < 14; k++) dust.push({ x: e.x + 13, y: e.y + 14, vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.7) * 200, life: 0.8 + Math.random() * 0.4 });
    }
    for (const q of guards) if (q.stun <= 0 && inside(s.x, s.y, q)) { q.stun = 3; s.t = 0; Music.sfx('stun'); }
  }
  shots = shots.filter(s => s.t > 0 && !tileSolid(Math.floor(s.x / T), Math.floor(s.y / T)));
  enemies = enemies.filter(e => !e.dead);

  // particelle di dissolvenza e braci del fuoco
  for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 200 * dt; d.life -= dt; }
  dust = dust.filter(d => d.life > 0);
  if (li === 1) {
    if (Math.random() < 0.4) embers.push({ x: Math.random() * W, y: H, vy: -(40 + Math.random() * 60), life: 2 + Math.random() * 2 });
    for (const e of embers) { e.y += e.vy * dt; e.x += Math.sin(time * 3 + e.life) * 10 * dt; e.life -= dt; }
    embers = embers.filter(e => e.life > 0);
  }

  // ombre: pattugliano la propria piattaforma
  const sp = L.speed || 60;
  for (const e of enemies) {
    e.x += e.dir * sp * dt;
    if (e.x > e.x1) { e.x = e.x1; e.dir = -1; }
    if (e.x < e.x0) { e.x = e.x0; e.dir = 1; }
    if (overlap(p, e)) hurt();
  }

  // opliti: lanciano pietre verso il giocatore
  for (const q of guards) {
    if (q.stun > 0) { q.stun -= dt; continue; }
    q.cd -= dt;
    if (q.cd <= 0 && Math.abs(p.x - q.x) < 10 * T) {
      q.cd = 2.2;
      stones.push({ x: q.x + 12, y: q.y + 14, vx: (p.x < q.x ? -1 : 1) * 230, t: 4 });
    }
  }
  for (const s of stones) {
    s.x += s.vx * dt; s.t -= dt;
    if (inside(s.x, s.y, p)) { hurt(); s.t = 0; }
  }
  stones = stones.filter(s => s.t > 0 && !tileSolid(Math.floor(s.x / T), Math.floor(s.y / T)));

  // pericoli fissi e luci pulsanti
  for (const h of hazards) if (overlap(p, h)) hurt();
  for (const l of lights) if (lightOn(l) && overlap(p, l)) hurt();

  // idee (stelle di luce)
  for (const o of orbs) {
    if (!o.got && Math.hypot(o.x - (p.x + p.w / 2), o.y - (p.y + p.h / 2)) < 26) {
      o.got = true; got++; Music.sfx('orb');
    }
  }

  // caduta nel vuoto
  if (p.y > H + 40) hurt();

  // uscita: si apre quando tutte le idee sono raccolte
  if (got >= need && overlap(p, exitR)) { levelWon(); return; }

  if (dead) {
    dead = false;
    buildLevel(li);
    msg = 'Il buio ti inghiotte: ricominci il livello'; msgT = 2.5;
    return;
  }
  if (respawnReq) {
    respawnReq = false;
    respawn();
    msg = 'Ti rialzi, ancora abbagliato'; msgT = 1.5;
  }
}

// ---------- disegno ----------
function drawDarkness() {
  const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
  const rg = g.createRadialGradient(cx, cy, 40, cx, cy, 190);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.98)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
}

function drawHUD() {
  g.textAlign = 'left'; g.font = `16px ${Art.FONT}`; g.fillStyle = Art.P.linen;
  g.fillText(`Idee ${got}/${need}`, 16, 28);
  for (let i = 0; i < 3; i++) {
    g.beginPath(); g.arc(20 + i * 22, 46, 7, 0, Math.PI * 2);
    if (i < lives) { g.fillStyle = Art.P.gold; g.fill(); }
    else { g.strokeStyle = Art.P.gold; g.lineWidth = 1.5; g.stroke(); }
  }
  g.textAlign = 'right'; g.fillStyle = Art.P.linen; g.fillText(L.name, W - 16, 28);
  if (msgT > 0) {
    g.textAlign = 'center'; g.font = `17px ${Art.FONT}`;
    g.fillStyle = `rgba(255,240,200,${Math.min(1, msgT)})`;
    g.fillText(msg, W / 2, 90);
  }
  g.textAlign = 'left';
  if (paused) {
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = Art.P.linen; g.font = `30px ${Art.FONT}`;
    g.fillText('Pausa', W / 2, H / 2 - 10);
    g.font = `16px ${Art.FONT}`; g.fillText('Esc per riprendere', W / 2, H / 2 + 24);
    g.textAlign = 'left';
  }
}

function drawWorld() {
  g.drawImage(bgCv, 0, 0);
  Art.atmos(g, li, time, player.y, H, W, embers);
  for (const h of hazards) Art.drawHazard(g, h, li, time);
  for (const l of lights) Art.drawLight(g, l, lightOn(l), time);
  if (checkPt) Art.drawCheckpoint(g, checkPt, checkOn, time);
  Art.drawExit(g, exitR, got >= need, time);
  for (const o of orbs) if (!o.got) Art.drawOrb(g, o, time, L.accent);
  for (const q of guards) Art.drawGuard(g, q, time, player.x < q.x);
  for (const s of stones) Art.drawStone(g, s);
  for (const e of enemies) Art.drawShade(g, e, time);
  for (const s of shots) Art.drawShot(g, s, L.accent);
  for (const d of dust) Art.drawDust(g, d);
  if (!(invuln > 0 && Math.floor(time * 12) % 2 === 0)) {
    Art.drawPlayer(g, player, li, time, Math.abs(player.vx) > 1);
  }
  if (li === 4) drawDarkness();
  drawHUD();
}

function draw() {
  g.save();
  if (shake > 0) g.translate((Math.random() - 0.5) * 12 * shake, (Math.random() - 0.5) * 12 * shake);
  if (state === 'title') {
    Art.drawTitle(g, W, H, time);
    g.textAlign = 'center';
    g.fillStyle = 'rgba(10,6,4,0.6)'; g.fillRect(W / 2 - 300, 230, 600, 150);
    g.fillStyle = Art.P.gold; g.font = `64px ${Art.FONT}`; g.fillText('LA CAVERNA', W / 2, 300);
    g.fillStyle = Art.P.linen; g.font = `18px ${Art.FONT}`;
    g.fillText('dal buio delle ombre alla luce del sole', W / 2, 345);
    g.globalAlpha = 0.5 + 0.5 * Math.sin(performance.now() / 400);
    g.fillText(TOUCH ? 'Tocca ▶ per iniziare' : 'Premi Invio per iniziare', W / 2, 420);
    g.globalAlpha = 1; g.textAlign = 'left';
  } else if (state === 'card') {
    Art.drawCard(g, L, li, performance.now() / 1000, wrap);
  } else if (state === 'end') {
    Art.drawEnd(g, W, H, performance.now() / 1000);
    g.fillStyle = 'rgba(20,12,6,0.65)'; g.fillRect(W / 2 - 370, 190, 740, 200);
    g.textAlign = 'center'; g.fillStyle = Art.P.gold; g.font = `30px ${Art.FONT}`;
    g.fillText('Hai visto il sole', W / 2, 240);
    g.fillStyle = Art.P.linen; g.font = `18px ${Art.FONT}`;
    wrap('Ora sai che le ombre non sono il mondo. Tornare nella caverna per dirlo a chi è rimasto laggiù è il compito più difficile di chi ha visto la luce.', 680)
      .forEach((ln, i) => g.fillText(ln, W / 2, 282 + i * 28));
    g.font = `16px ${Art.FONT}`;
    g.fillText('Premi Invio per tornare al menu', W / 2, 440);
    g.textAlign = 'left';
  } else {
    drawWorld();
  }
  g.restore();
}

// ---------- ingressi ----------
function onEnter() {
  if (state === 'title') { buildLevel(0); state = 'card'; Music.start(0); }
  else if (state === 'card') { state = 'play'; Music.start(li); }
  else if (state === 'end') { state = 'title'; }
}

addEventListener('keydown', e => {
  const k = e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault();
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = true;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = true;
  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') {
    keys.jump = true;
    if (!e.repeat) jumpReq = true;
  }
  if (['j', 'J', 'x', 'X', 'z', 'Z'].includes(k) && !e.repeat) shotReq = true;
  if (k === 'Enter') onEnter();
  if (k === 'Escape' && state === 'play') paused = !paused;
});
addEventListener('keyup', e => {
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = false;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = false;
  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') keys.jump = false;
});
addEventListener('blur', () => { keys.l = false; keys.r = false; keys.jump = false; });

// ---------- controlli a schermo (telefono e tablet) ----------
const TOUCH = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
Art.setTouch(TOUCH);
function press(t, down) {
  if (t === 'l') keys.l = down;
  else if (t === 'r') keys.r = down;
  else if (t === 'j') { keys.jump = down; if (down) jumpReq = true; }
  else if (t === 's') { if (down) shotReq = true; }
  else if (t === 'm') { if (down) { if (state === 'play') paused = !paused; else onEnter(); } }
}
document.querySelectorAll('[data-t]').forEach(b => {
  const t = b.dataset.t;
  b.addEventListener('pointerdown', e => { e.preventDefault(); press(t, true); });
  const up = e => { e.preventDefault(); press(t, false); };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('pointerleave', up);
});
const mainBtn = document.getElementById('bmain');
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------- ciclo principale a passo variabile ----------
buildLevel(0);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (shake > 0) shake = Math.max(0, shake - dt);
  if (state === 'play' && !paused) update(dt);
  if (mainBtn) {
    const lab = state === 'play' ? (paused ? '▶' : 'II') : '▶';
    if (mainBtn.textContent !== lab) mainBtn.textContent = lab;
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
