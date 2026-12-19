// Verifica di fattibilità: BFS sulla stessa fisica di game.js (60 fps, input = sinistra/destra/salto).
// Ignora ombre e guardiani (sono evitabili con il tempismo) e considera le luci pulsanti come passabili.
// Segnala se ogni idea e l'uscita sono raggiungibili dallo spawn.
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'levels.js'), 'utf8');
const sandbox = {};
vm.runInNewContext(src + ';this.LEVELS = LEVELS;', sandbox);
const LEVELS = sandbox.LEVELS;

const T = 32, H = 512, GRAV = 1800, JUMP = 640, SPEED = 230, PH = 28, PW = 20, DT = 1 / 60;
const MAX_STATES = 4e6;

function check(L) {
  const solid = Array.from({ length: 16 }, () => Array(30).fill(false));
  for (const [x, y, w, h] of L.solids)
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++)
      if (yy >= 0 && yy < 16 && xx >= 0 && xx < 30) solid[yy][xx] = true;
  const tS = (tx, ty) => {
    if (tx < 0 || tx >= 30) return true;
    if (ty < 0 || ty >= 16) return false;
    return solid[ty][tx];
  };
  const hz = (L.hazards || []).map(([x, y, w, h]) => ({ x: x * T, y: y * T, w: w * T, h: h * T }));
  const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function move(e, dx, dy) {
    let hy = false;
    if (dx) {
      e.x += dx;
      const t = Math.floor(e.y / T), b = Math.floor((e.y + e.h - 1) / T);
      if (dx > 0) { const r = Math.floor((e.x + e.w - 1) / T); for (let ty = t; ty <= b; ty++) if (tS(r, ty)) { e.x = r * T - e.w; break; } }
      else { const l = Math.floor(e.x / T); for (let ty = t; ty <= b; ty++) if (tS(l, ty)) { e.x = (l + 1) * T; break; } }
    }
    if (dy) {
      e.y += dy;
      const l = Math.floor(e.x / T), r = Math.floor((e.x + e.w - 1) / T);
      if (dy > 0) { const b = Math.floor((e.y + e.h - 1) / T); for (let tx = l; tx <= r; tx++) if (tS(tx, b)) { e.y = b * T - e.h; hy = true; break; } }
      else { const t = Math.floor(e.y / T); for (let tx = l; tx <= r; tx++) if (tS(tx, t)) { e.y = (t + 1) * T; hy = true; break; } }
    }
    return hy;
  }

  const [sx, sy] = L.spawn;
  const start = { x: sx * T + 6, y: sy * T - PH, vy: 0, g: true, h: false };
  const seen = new Set();
  const queue = [start];
  seen.add(`${Math.round(start.x / 3)},${Math.round(start.y / 3)},0,1,0`);
  const orbsHit = new Array(L.orbs.length).fill(false);
  let exitHit = false, head = 0;
  const exitRect = { x: L.exit[0] * T, y: L.exit[1] * T, w: T, h: T };

  while (head < queue.length && seen.size < MAX_STATES) {
    const s = queue[head++];
    const pc = { x: s.x + PW / 2, y: s.y + PH / 2 };
    L.orbs.forEach(([ox, oy], i) => {
      if (Math.hypot(ox * T + T / 2 - pc.x, oy * T + T / 2 - pc.y) < 26) orbsHit[i] = true;
    });
    if (ov({ x: s.x, y: s.y, w: PW, h: PH }, exitRect)) exitHit = true;

    // input per fotogramma: direzione e tasto salto tenuto. Il salto parte solo al fronte di salita, da terra.
    for (const ax of [-1, 0, 1]) for (const held of [false, true]) {
      const p = { x: s.x, y: s.y, w: PW, h: PH };
      let vy = s.vy, ground = s.g;
      const jumpStart = held && !s.h && s.g;
      if (jumpStart) { vy = -JUMP; ground = false; }
      let grav = GRAV;
      if (vy > 0) grav = GRAV * 1.7; else if (!held) grav = GRAV * 2.4;
      vy = Math.min(900, vy + grav * DT);
      move(p, ax * SPEED * DT, 0);
      if (move(p, 0, vy * DT)) { if (vy > 0) ground = true; vy = 0; } else ground = false;
      if (p.y > H + 40) continue;
      if (hz.some(h => ov(p, h))) continue;
      const k = `${Math.round(p.x / 3)},${Math.round(p.y / 3)},${Math.round(vy / 30)},${ground ? 1 : 0},${held ? 1 : 0}`;
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ x: p.x, y: p.y, vy, g: ground, h: held });
    }
  }
  const reachedOrbs = orbsHit.filter(Boolean).length;
  return { reachedOrbs, totalOrbs: L.orbs.length, exitHit, states: seen.size, complete: head >= queue.length };
}

LEVELS.forEach((L, i) => {
  const r = check(L);
  const ok = r.reachedOrbs === r.totalOrbs && r.exitHit;
  console.log(`${ok ? 'OK  ' : 'FAIL'} livello ${i + 1} "${L.name}": idee ${r.reachedOrbs}/${r.totalOrbs}, uscita ${r.exitHit ? 'sì' : 'no'} (stati ${r.states}${r.complete ? '' : ', limite raggiunto'})`);
});
