(() => {
'use strict';
const cv = document.getElementById('c');
const g = cv.getContext('2d');
const W = 960, H = 512, T = 32, GRAV = 1800, JUMP = 640, SPEED = 230, PH = 28, PW = 20;

const keys = { l: false, r: false };
let jumpReq = false, shotReq = false;
let state = 'title', paused = false, li = 0, L = null;
let bgCv = null, time = 0, shake = 0, cardT = 0, msg = '', msgT = 0;
let solid = [], player = null, orbs = [], enemies = [], hazards = [], lights = [], guards = [];
let stones = [], shots = [], embers = [], exitR = null;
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
  return Math.floor(time / 1.1 + l.ph) % 2 === 0;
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

// Sposta un box contro i solidi. Ritorna true se ha toccato il suolo/soffitto sull'asse y.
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
function buildBg() {
  bgCv = document.createElement('canvas');
  bgCv.width = W; bgCv.height = H;
  const b = bgCv.getContext('2d');
  const gr = b.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, L.bg[0]); gr.addColorStop(1, L.bg[1]);
  b.fillStyle = gr; b.fillRect(0, 0, W, H);
  // stalattiti generate con un generatore pseudo-casuale fisso per livello
  let seed = (li + 1) * 997;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  b.fillStyle = L.rock; b.globalAlpha = 0.45;
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W, h = 20 + rnd() * 70;
    b.beginPath(); b.moveTo(x - 14, 0); b.lineTo(x + 14, 0); b.lineTo(x, h); b.fill();
  }
  b.globalAlpha = 1;
  // pietra dei solidi, con venature
  for (let y = 0; y < 16; y++) for (let x = 0; x < 30; x++) {
    if (!solid[y][x]) continue;
    b.fillStyle = L.rock; b.fillRect(x * T, y * T, T, T);
    b.fillStyle = 'rgba(0,0,0,0.25)';
    for (let k = 0; k < 3; k++) {
      const hx = ((x * 31 + y * 17 + k * 7) % 27) / 27;
      b.fillRect(x * T + hx * (T - 8) + 2, y * T + ((k * 11 + y) % T), 6, 3);
    }
    b.strokeStyle = 'rgba(255,255,255,0.07)';
    b.strokeRect(x * T + 0.5, y * T + 0.5, T - 1, T - 1);
  }
}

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
  enemies = L.enemies.map(([a, b, r]) => ({ x: a * T, y: r * T - 28, x0: a * T, x1: b * T, dir: 1, stun: 0, w: 26, h: 28 }));
  guards = (L.guards || []).map(([x, r]) => ({ x: x * T - 12, y: r * T - 40, w: 24, h: 40, cd: 1.5, stun: 0 }));
  stones = []; shots = []; embers = [];
  const [sx, sy] = L.spawn;
  player = { x: sx * T + 6, y: sy * T - PH, w: PW, h: PH, vx: 0, vy: 0, ground: false, face: 1, anim: 0 };
  exitR = { x: L.exit[0] * T, y: L.exit[1] * T, w: T, h: T };
  lives = 3; invuln = 0; cool = 0;
  buildBg();
}

function respawn() {
  player.x = L.spawn[0] * T + 6;
  player.y = L.spawn[1] * T - PH;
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
  state = 'card'; cardT = 0;
}

// ---------- aggiornamento ----------
function update(dt) {
  time += dt; cool -= dt; invuln -= dt; msgT -= dt;
  const p = player;

  // salto (solo da terra)
  if (jumpReq) {
    jumpReq = false;
    if (p.ground) { p.vy = -JUMP; p.ground = false; Music.sfx('jump'); }
  }
  // movimento orizzontale e gravità
  const ax = (keys.l ? -1 : 0) + (keys.r ? 1 : 0);
  p.vx = ax * SPEED;
  if (ax) { p.face = ax; p.anim += dt * 10; }
  p.vy = Math.min(900, p.vy + GRAV * dt);
  moveBox(p, p.vx * dt, 0);
  if (moveBox(p, 0, p.vy * dt)) { if (p.vy > 0) p.ground = true; p.vy = 0; }
  else p.ground = false;

  // luce lanciata (J / X / Z): ferma ombre e guardiani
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
    for (const e of enemies) if (e.stun <= 0 && inside(s.x, s.y, e)) { e.stun = 4; s.t = 0; Music.sfx('stun'); }
    for (const q of guards) if (q.stun <= 0 && inside(s.x, s.y, q)) { q.stun = 3; s.t = 0; Music.sfx('stun'); }
  }
  shots = shots.filter(s => s.t > 0 && !tileSolid(Math.floor(s.x / T), Math.floor(s.y / T)));

  // braci nel fuoco (livello II)
  if (li === 1) {
    if (Math.random() < 0.4) embers.push({ x: Math.random() * W, y: H, vy: -(40 + Math.random() * 60), life: 2 + Math.random() * 2 });
    for (const e of embers) { e.y += e.vy * dt; e.x += Math.sin(time * 3 + e.life) * 10 * dt; e.life -= dt; }
    embers = embers.filter(e => e.life > 0);
  }

  // ombre: pattuglia sulla propria piattaforma
  const sp = L.speed || 60;
  for (const e of enemies) {
    if (e.stun > 0) { e.stun -= dt; continue; }
    e.x += e.dir * sp * dt;
    if (e.x > e.x1) { e.x = e.x1; e.dir = -1; }
    if (e.x < e.x0) { e.x = e.x0; e.dir = 1; }
    if (overlap(p, e)) hurt();
  }

  // guardiani: lanciano pietre verso il giocatore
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

  // idee (orbe)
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

// ---------- disegno: sfondi e atmosfera ----------
function puppet(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.fill();
  g.fillRect(-10, 12, 20, 34);
  g.fillRect(-18, 14, 6, 22); g.fillRect(12, 14, 6, 22);
  g.fillRect(-7, 46, 6, 22); g.fillRect(1, 46, 6, 22);
  g.fillRect(14, -22, 4, 40); // oggetto portato sopra la testa, come nel mito
  g.restore();
}

function sun(x, y, k) {
  g.save(); g.translate(x, y);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + time * 0.1;
    g.strokeStyle = 'rgba(255,240,170,0.16)'; g.lineWidth = 14;
    g.beginPath(); g.moveTo(Math.cos(a) * 60 * k, Math.sin(a) * 60 * k);
    g.lineTo(Math.cos(a) * 420 * k, Math.sin(a) * 420 * k); g.stroke();
  }
  const gl = g.createRadialGradient(0, 0, 10, 0, 0, 110 * k);
  gl.addColorStop(0, '#fffbe6'); gl.addColorStop(0.5, 'rgba(255,220,120,0.9)'); gl.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 110 * k, 0, Math.PI * 2); g.fill();
  g.restore();
}

function drawAtmos() {
  if (li === 0) {
    // fuoco alle spalle e ombre di oggetti sul muro: la "realtà" dei prigionieri
    const gl = g.createRadialGradient(60, 40, 10, 60, 40, 420);
    gl.addColorStop(0, 'rgba(255,150,60,0.35)'); gl.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,0.5)';
    for (let k = 0; k < 3; k++) puppet(((time * 22 + k * 330) % (W + 260)) - 130, 130 + k * 26, 1 + k * 0.15);
  } else if (li === 1) {
    const pulse = 0.35 + 0.1 * Math.sin(time * 6);
    const gl = g.createRadialGradient(W / 2, H + 60, 20, W / 2, H, 520);
    gl.addColorStop(0, `rgba(255,120,30,${pulse})`); gl.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,190,90,0.8)';
    for (const e of embers) { g.globalAlpha = Math.max(0, Math.min(1, e.life)); g.fillRect(e.x, e.y, 2, 2); }
    g.globalAlpha = 1;
  } else if (li === 2) {
    // più si sale, più la luce del sole entra dall'alto
    const h = Math.max(0, 1 - player.y / H);
    const gl = g.createRadialGradient(W - 80, -40, 10, W - 80, -40, 620);
    gl.addColorStop(0, `rgba(200,250,255,${0.12 + h * 0.5})`); gl.addColorStop(1, 'rgba(200,250,255,0)');
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
  } else if (li === 3) {
    sun(860, 70, 1);
  }
}

function drawHazards() {
  for (const h of hazards) {
    if (li === 1) {
      // fiamme
      for (let x = h.x; x < h.x + h.w; x += 10) {
        const f = 14 + 7 * Math.sin(time * 12 + x * 0.7);
        g.fillStyle = '#ff5a14';
        g.beginPath(); g.moveTo(x, h.y + h.h); g.quadraticCurveTo(x + 5, h.y + h.h - f, x + 10, h.y + h.h); g.fill();
        g.fillStyle = '#ffd34a';
        g.beginPath(); g.moveTo(x + 2, h.y + h.h); g.quadraticCurveTo(x + 5, h.y + h.h - f * 0.55, x + 8, h.y + h.h); g.fill();
      }
    } else {
      // punte di pietra
      g.fillStyle = '#b9b9c4';
      for (let x = h.x; x < h.x + h.w; x += 10) {
        g.beginPath(); g.moveTo(x, h.y + h.h); g.lineTo(x + 5, h.y + 4); g.lineTo(x + 10, h.y + h.h); g.fill();
      }
    }
  }
}

function drawLights() {
  for (const l of lights) {
    if (lightOn(l)) {
      const gr = g.createLinearGradient(l.x, 0, l.x + l.w, 0);
      gr.addColorStop(0, 'rgba(180,240,255,0.1)');
      gr.addColorStop(0.5, 'rgba(230,252,255,0.85)');
      gr.addColorStop(1, 'rgba(180,240,255,0.1)');
      g.fillStyle = gr; g.fillRect(l.x, l.y, l.w, l.h);
    } else {
      g.strokeStyle = 'rgba(160,230,255,0.25)';
      g.setLineDash([4, 6]); g.strokeRect(l.x + 1, l.y + 1, l.w - 2, l.h - 2); g.setLineDash([]);
    }
  }
}

function drawExit() {
  const e = exitR, open = got >= need;
  if (open) {
    const gr = g.createRadialGradient(e.x + 16, e.y + 16, 4, e.x + 16, e.y + 16, 70);
    gr.addColorStop(0, 'rgba(255,250,220,0.9)'); gr.addColorStop(1, 'rgba(255,250,220,0)');
    g.fillStyle = gr; g.fillRect(e.x - 60, e.y - 60, 150, 150);
  }
  g.fillStyle = open ? '#fff6d0' : '#2a2219';
  g.beginPath();
  g.moveTo(e.x + 4, e.y + 32); g.lineTo(e.x + 4, e.y + 12);
  g.arc(e.x + 16, e.y + 12, 12, Math.PI, 0);
  g.lineTo(e.x + 28, e.y + 32); g.fill();
}

function drawOrbs() {
  for (const o of orbs) {
    if (o.got) continue;
    const gr = g.createRadialGradient(o.x, o.y, 1, o.x, o.y, 16);
    gr.addColorStop(0, '#fffdf0'); gr.addColorStop(0.35, L.accent); gr.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(o.x, o.y, 16, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fffdf0'; g.beginPath(); g.arc(o.x, o.y, 3.5 + Math.sin(time * 4 + o.x) * 0.8, 0, Math.PI * 2); g.fill();
  }
}

function drawEnemies() {
  for (const e of enemies) {
    g.save();
    g.translate(e.x + 13, e.y + 14);
    if (e.dir < 0) g.scale(-1, 1);
    g.globalAlpha = e.stun > 0 ? 0.35 : 0.92;
    g.fillStyle = '#07040c';
    g.beginPath(); g.ellipse(0, 3, 10, 13, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0, -12, 7, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(170,130,255,0.55)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(0, -12, 7, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
}

function drawGuards() {
  for (const q of guards) {
    g.save();
    g.translate(q.x + 12, q.y + 40);
    g.scale(player.x < q.x ? -1 : 1, 1);
    g.globalAlpha = q.stun > 0 ? 0.4 : 1;
    g.fillStyle = '#0b0910';
    g.fillRect(-7, -30, 14, 30);
    g.beginPath(); g.arc(0, -36, 7, 0, Math.PI * 2); g.fill();
    g.fillRect(5, -48, 4, 22);
    g.fillStyle = '#8c8c96'; g.beginPath(); g.arc(7, -50, 4, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}

function drawStones() {
  g.fillStyle = '#9a9aa8';
  for (const s of stones) { g.beginPath(); g.arc(s.x, s.y, 5, 0, Math.PI * 2); g.fill(); }
}

function drawShots() {
  for (const s of shots) {
    const gr = g.createRadialGradient(s.x, s.y, 1, s.x, s.y, 16);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, L.accent); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(s.x, s.y, 16, 0, Math.PI * 2); g.fill();
  }
}

function drawEnemiesAndPlayer() {
  const p = player;
  if (!(invuln > 0 && Math.floor(time * 12) % 2 === 0)) {
    g.save();
    g.translate(p.x + p.w / 2, p.y + p.h / 2);
    g.scale(p.face, 1);
    const run = p.ground && Math.abs(p.vx) > 1 ? Math.sin(p.anim) * 3 : 0;
    // catena alla caviglia (solo nel primo livello)
    if (li === 0) {
      g.strokeStyle = '#8f9399'; g.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(-4 - i * 6, 10, 3, 1.8, 0, 0, Math.PI * 2); g.stroke(); }
    }
    // figura del prigioniero che esce
    g.fillStyle = '#8a6b4e';
    g.fillRect(-7, -3, 14, 11);            // tunica
    g.fillRect(3, -2, 4, 9);               // braccio
    g.fillStyle = '#4a3a2a';
    g.fillRect(-6, 8, 5, 6 + run); g.fillRect(1, 8, 5, 6 - run); // gambe
    g.fillStyle = '#d9b89a';
    g.beginPath(); g.arc(0, -9, 6, 0, Math.PI * 2); g.fill();   // testa
    g.fillStyle = '#222';
    if (li === 4) g.fillRect(1, -10, 3, 1); else g.fillRect(1, -10, 2, 2); // occhi (socchiusi nel buio)
    g.restore();
  }
}

function darkness() {
  const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
  const rg = g.createRadialGradient(cx, cy, 40, cx, cy, 190);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.98)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
}

function drawHUD() {
  g.textAlign = 'left'; g.font = '16px Georgia'; g.fillStyle = '#f4e6c4';
  g.fillText(`Idee ${got}/${need}`, 16, 28);
  for (let i = 0; i < 3; i++) {
    g.beginPath(); g.arc(20 + i * 22, 46, 7, 0, Math.PI * 2);
    if (i < lives) { g.fillStyle = '#ffd34a'; g.fill(); }
    else { g.strokeStyle = '#ffd34a'; g.stroke(); }
  }
  g.textAlign = 'right'; g.fillStyle = '#f4e6c4'; g.fillText(L.name, W - 16, 28);
  if (msgT > 0) {
    g.textAlign = 'center'; g.font = '18px Georgia';
    g.fillStyle = `rgba(255,240,200,${Math.min(1, msgT)})`;
    g.fillText(msg, W / 2, 90);
  }
  g.textAlign = 'left';
  if (paused) {
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = '#f4e6c4'; g.font = '30px Georgia';
    g.fillText('Pausa', W / 2, H / 2 - 10);
    g.font = '16px Georgia'; g.fillText('Esc per riprendere', W / 2, H / 2 + 24);
    g.textAlign = 'left';
  }
}

// ---------- schermate ----------
function drawTitle() {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2a1a10'); gr.addColorStop(1, '#050307');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  sun(W / 2, 110, 0.9);
  // le pareti della caverna, con un'apertura ad arco verso la luce
  g.beginPath();
  g.rect(0, 0, W, H);
  g.moveTo(W / 2 - 200, H);
  g.quadraticCurveTo(W / 2 - 180, 120, W / 2, 90);
  g.quadraticCurveTo(W / 2 + 180, 120, W / 2 + 200, H);
  g.closePath();
  g.fillStyle = '#050307'; g.fill('evenodd');
  g.textAlign = 'center';
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(W / 2 - 300, 250, 600, 150);
  g.fillStyle = '#e8b85a'; g.font = '64px Georgia'; g.fillText('LA CAVERNA', W / 2, 320);
  g.fillStyle = '#f4e6c4'; g.font = '20px Georgia';
  g.fillText('dal buio delle ombre alla luce del sole', W / 2, 365);
  g.globalAlpha = 0.5 + 0.5 * Math.sin(performance.now() / 400);
  g.fillText('Premi Invio per iniziare', W / 2, 440);
  g.globalAlpha = 1; g.textAlign = 'left';
}

function drawCard() {
  const now = performance.now() / 1000;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, L.bg[0]); gr.addColorStop(1, L.bg[1]);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.fillStyle = L.accent; g.font = '44px Georgia';
  g.fillText(L.name, W / 2, 150);
  g.font = '22px Georgia'; g.fillStyle = '#f4e6c4';
  wrap(L.concept, 680).forEach((ln, i) => g.fillText(ln, W / 2, 210 + i * 34));
  g.font = '18px Georgia';
  g.globalAlpha = 0.5 + 0.5 * Math.sin(now * 3);
  g.fillText('Premi Invio per entrare', W / 2, 440);
  g.globalAlpha = 1; g.textAlign = 'left';
}

function drawEnd() {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#ffe7a0'); gr.addColorStop(1, '#4c9fc0');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  sun(W / 2, 120, 1.2);
  g.fillStyle = 'rgba(20,12,6,0.6)'; g.fillRect(W / 2 - 370, 200, 740, 190);
  g.textAlign = 'center'; g.fillStyle = '#fff6d0'; g.font = '30px Georgia';
  g.fillText('Hai visto il sole', W / 2, 250);
  g.font = '20px Georgia';
  wrap('Ora sai che le ombre non sono il mondo. Tornare nella caverna per dirlo a chi è rimasto laggiù è il compito più difficile di chi ha visto la luce.', 680)
    .forEach((ln, i) => g.fillText(ln, W / 2, 292 + i * 30));
  g.font = '18px Georgia';
  g.fillText('Premi Invio per tornare al menu', W / 2, 450);
  g.textAlign = 'left';
}

function draw() {
  g.save();
  if (shake > 0) g.translate((Math.random() - 0.5) * 12 * shake, (Math.random() - 0.5) * 12 * shake);
  if (state === 'title') drawTitle();
  else if (state === 'card') drawCard();
  else if (state === 'end') drawEnd();
  else {
    g.drawImage(bgCv, 0, 0);
    drawAtmos();
    drawHazards();
    drawLights();
    drawExit();
    drawOrbs();
    drawGuards();
    drawStones();
    drawEnemies();
    drawShots();
    drawEnemiesAndPlayer();
    if (li === 4) darkness();
    drawHUD();
  }
  g.restore();
}

// ---------- ingressi ----------
function onEnter() {
  if (state === 'title') { buildLevel(0); state = 'card'; cardT = 0; Music.start(0); }
  else if (state === 'card') { state = 'play'; Music.start(li); }
  else if (state === 'end') { state = 'title'; }
}

addEventListener('keydown', e => {
  const k = e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault();
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = true;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = true;
  if ((k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') && !e.repeat) jumpReq = true;
  if (['j', 'J', 'x', 'X', 'z', 'Z'].includes(k) && !e.repeat) shotReq = true;
  if (k === 'Enter') onEnter();
  if (k === 'Escape' && state === 'play') paused = !paused;
});
addEventListener('keyup', e => {
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = false;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = false;
});
addEventListener('blur', () => { keys.l = false; keys.r = false; });

// ---------- ciclo principale a passo fisso ----------
buildLevel(0);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (shake > 0) shake = Math.max(0, shake - dt);
  if (state === 'play' && !paused) update(dt);
  else if (state === 'card') cardT += dt;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
