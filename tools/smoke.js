// Prova a secco: esegue il gioco con un DOM finto e disegna tutte le schermate.
const fs = require('fs'), vm = require('vm'), path = require('path');
const dir = path.join(__dirname, '..');
const handlers = {}; let frameCb = null;
const ctxProxy = new Proxy({}, { get: (t, k) => {
  if (k === 'measureText') return () => ({ width: 10 });
  if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
  if (k === 'canvas') return {};
  if (!(k in t)) t[k] = typeof k === 'string' && k === 'fillStyle' ? '' : () => {};
  return t[k];
}, set: (t, k, v) => { t[k] = v; return true; } });
const mkCanvas = () => ({ width: 0, height: 0, getContext: () => ctxProxy });
const sandbox = {
  document: { getElementById: (id) => id === 'bmain' ? { textContent: '' } : mkCanvas(), createElement: () => mkCanvas(), querySelectorAll: () => [], addEventListener() {} },
  addEventListener: (t, f) => { handlers[t] = f; },
  requestAnimationFrame: cb => { frameCb = cb; },
  performance: { now: () => 0 },
  Music: { start() {}, stop() {}, sfx() {} },
  setTimeout: (f) => f(),
  Math, console
};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ['levels.js', 'music.js', 'art.js', 'game.js'])
  vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), sandbox, { filename: f });
let t = 0;
const frame = () => { frameCb && frameCb(t += 16); };
const key = (k, down = true) => handlers[down ? 'keydown' : 'keyup']({ key: k, repeat: false, preventDefault() {} });
frame();                 // titolo
key('Enter'); frame();   // scheda livello 1
for (let lv = 0; lv < 5; lv++) {
  key('Enter'); for (let i = 0; i < 200; i++) { if (i % 7 === 0) key('ArrowRight'); if (i % 23 === 0) key('ArrowUp'); frame(); }
  key('ArrowRight', false); key('ArrowUp', false);
  key('z'); frame(); frame();
  key('Escape'); frame(); key('Escape'); // pausa on/off
  frame();
  // forza la vittoria del livello per vedere le schermate successive
  key('Enter');
}
console.log('smoke test: nessuna eccezione');
