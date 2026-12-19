// Arte di La Caverna: stile dei vasi greci a figure nere e rosse, colonne doriche, fregi a greca,
// il sole di Elio e i templi sul colle. Tutto disegnato via codice sul canvas.
const Art = (() => {
  const P = {
    ink: '#120c08', terra: '#b4522c', terraD: '#7c3218', ochre: '#d9a441',
    marble: '#efe5cf', marbleD: '#c9b99a', blue: '#2f6f9f', olive: '#5d6e2f',
    gold: '#f2c14e', sea: '#1f5d86', red: '#9a2c1a', linen: '#f4ecd8'
  };
  const FONT = 'Cinzel, Georgia, serif';
  let TOUCH = false; // true su telefono: i testi parlano di "tocco" invece che di tasti

  function rng(seed) {
    let s = seed;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  // fregio a greca (meandro)
  function meander(g, x, y, w, h, color) {
    g.save(); g.strokeStyle = color; g.lineWidth = 2;
    g.beginPath();
    const step = h * 1.7;
    for (let cx = x; cx + h * 1.1 <= x + w; cx += step) {
      g.moveTo(cx, y + h); g.lineTo(cx, y); g.lineTo(cx + h * 1.1, y);
      g.lineTo(cx + h * 1.1, y + h * 0.55); g.lineTo(cx + h * 0.5, y + h * 0.55); g.lineTo(cx + h * 0.5, y + h * 0.25);
    }
    g.stroke(); g.restore();
  }

  // colonna dorica: abaco, echino, fusto scanalato, base
  function column(g, x, y, h, w, col) {
    const cap = Math.max(6, w * 0.45), base = Math.max(5, w * 0.35), shaftH = h - cap - base;
    g.fillStyle = col;
    g.fillRect(x - w * 0.2, y, w * 1.4, cap * 0.5);
    g.fillRect(x, y + cap * 0.5, w, cap * 0.5);
    g.fillRect(x + w * 0.12, y + cap, w * 0.76, shaftH);
    g.fillRect(x - w * 0.15, y + h - base, w * 1.3, base);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    for (let i = 1; i < 4; i++) g.fillRect(x + w * 0.12 + i * w * 0.19, y + cap, 1.5, shaftH);
    g.fillStyle = 'rgba(255,255,255,0.15)';
    g.fillRect(x + w * 0.14, y + cap, w * 0.1, shaftH);
  }

  // tempio con colonnato, architrave e frontone
  function temple(g, x, y, w, h, col, shade) {
    const colH = h * 0.7, n = 6, cw = w * 0.07, top = y - colH;
    g.fillStyle = shade; g.fillRect(x - 6, y - 8, w + 12, 8);
    for (let i = 0; i < n; i++) column(g, x + (w - cw) * i / (n - 1), top, colH, cw, col);
    g.fillStyle = col; g.fillRect(x - 6, top - 12, w + 12, 12);
    g.beginPath(); g.moveTo(x - 6, top - 12); g.lineTo(x + w / 2, top - 12 - h * 0.3); g.lineTo(x + w + 6, top - 12); g.closePath(); g.fill();
    meander(g, x - 6, top - 24, w + 12, 8, shade);
  }

  // anfora a figure nere
  function amphora(g, x, y, s, color) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = color; g.beginPath();
    g.moveTo(-6, -40); g.lineTo(6, -40); g.lineTo(6, -30);
    g.quadraticCurveTo(18, -24, 14, -6); g.quadraticCurveTo(12, 4, 4, 10);
    g.lineTo(-4, 10); g.quadraticCurveTo(-12, 4, -14, -6); g.quadraticCurveTo(-18, -24, -6, -30);
    g.closePath(); g.fill();
    g.strokeStyle = color; g.lineWidth = 3;
    g.beginPath(); g.arc(-12, -26, 7, Math.PI * 0.5, Math.PI * 1.5); g.stroke();
    g.beginPath(); g.arc(12, -26, 7, -Math.PI * 0.5, Math.PI * 0.5); g.stroke();
    g.restore();
  }

  // cipresso
  function cypress(g, x, base, h, col) {
    g.fillStyle = col;
    g.beginPath(); g.ellipse(x, base - h / 2, h * 0.13, h / 2, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(x - 1.5, base - 6, 3, 8);
  }

  // il sole di Elio con i raggi che ruotano
  function sunDisc(g, x, y, r, time, k) {
    k = k || 1;
    g.save(); g.translate(x, y);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + time * 0.08;
      g.strokeStyle = i % 2 ? 'rgba(255,236,160,0.16)' : 'rgba(255,236,160,0.26)';
      g.lineWidth = 10;
      g.beginPath(); g.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      g.lineTo(Math.cos(a) * r * 4.2 * k, Math.sin(a) * r * 4.2 * k); g.stroke();
    }
    const gl = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.2);
    gl.addColorStop(0, '#fffbe6'); gl.addColorStop(0.6, 'rgba(255,214,110,0.95)'); gl.addColorStop(1, 'rgba(255,190,70,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(0, 0, r * 1.2, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // sfondo statico di un livello, disegnato una volta sola
  function buildBackground(g, li, solid, L, W, H) {
    const r = rng(li * 7919 + 17);
    const sky = g.createLinearGradient(0, 0, 0, H);
    if (li === 3) { sky.addColorStop(0, '#2f7fb8'); sky.addColorStop(0.55, '#f7d58a'); sky.addColorStop(1, '#1f5d86'); }
    else { sky.addColorStop(0, L.bg[0]); sky.addColorStop(1, L.bg[1]); }
    g.fillStyle = sky; g.fillRect(0, 0, W, H);

    if (li === 3) {
      // paesaggio attico: colline, tempio sul colle, cipressi, mare
      g.fillStyle = '#9aa84e';
      g.beginPath(); g.moveTo(0, 340); g.quadraticCurveTo(220, 250, 440, 310); g.quadraticCurveTo(640, 240, 960, 300); g.lineTo(960, H); g.lineTo(0, H); g.fill();
      g.fillStyle = P.olive;
      g.beginPath(); g.moveTo(0, 400); g.quadraticCurveTo(300, 330, 620, 380); g.quadraticCurveTo(820, 340, 960, 380); g.lineTo(960, H); g.lineTo(0, H); g.fill();
      temple(g, 560, 310, 260, 160, P.marble, P.marbleD);
      for (let i = 0; i < 6; i++) cypress(g, 80 + i * 46, 360 + (i % 2) * 6, 90 + (i % 3) * 14, '#2f4a24');
      g.fillStyle = P.sea;
      g.fillRect(0, 440, W, H - 440);
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2;
      for (let y = 452; y < H; y += 14) { g.beginPath(); for (let x = 0; x < W; x += 24) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 2); g.stroke(); }
    } else {
      // interno della caverna: colonne doriche e vasi, come nel tempio dell'ombra
      const dim = li === 4 ? 'rgba(40,30,28,0.7)' : 'rgba(90,70,55,0.5)';
      const colsH = li === 4 ? 230 : 330;
      [110, 330, 560, 790].forEach((cx, i) => column(g, cx, 70, colsH - (li === 4 && i % 2 ? 90 : 0), 26, dim));
      meander(g, 0, 16, W, 16, 'rgba(217,164,65,0.32)');
      for (let i = 0; i < 5; i++) amphora(g, 60 + i * 200 + r() * 40, 300 + r() * 60, 1.1, 'rgba(20,12,8,0.75)');
      if (li === 2) { // gradoni di salita sul fianco sinistro
        for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(60,46,38,${0.25 + i * 0.03})`; g.fillRect(0, 300 + i * 26, 60 + i * 60, 26); }
      }
    }

    // blocchi di pietra dei solidi, con fregio a greca sul bordo superiore
    for (let y = 0; y < 16; y++) for (let x = 0; x < 30; x++) {
      if (!solid[y][x]) continue;
      const X = x * 32, Y = y * 32;
      g.fillStyle = li === 3 ? '#d8c8a4' : L.rock; g.fillRect(X, Y, 32, 32);
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(X, Y + 15, 32, 2);
      g.fillRect(X + (y % 2 ? 0 : 16), Y, 2, 16);
      g.fillRect(X + (y % 2 ? 16 : 0), Y + 17, 2, 15);
      if (!(y > 0 && solid[y - 1][x])) {
        g.fillStyle = 'rgba(255,230,180,0.3)'; g.fillRect(X, Y, 32, 3);
        meander(g, X, Y + 4, 32, 5, 'rgba(217,164,65,0.55)');
      }
    }
  }

  // elementi dinamici di sfondo
  function atmos(g, li, time, playerY, H, W, embers) {
    if (li === 0) {
      const gl = g.createRadialGradient(60, 40, 10, 60, 40, 420);
      gl.addColorStop(0, 'rgba(255,150,60,0.35)'); gl.addColorStop(1, 'rgba(255,150,60,0)');
      g.fillStyle = gl; g.fillRect(0, 0, W, H);
      // ombre di anfore portate davanti al fuoco
      for (let k = 0; k < 3; k++) amphora(g, ((time * 22 + k * 330) % (W + 260)) - 130, 170 + k * 40, 1 + k * 0.15, 'rgba(0,0,0,0.5)');
    } else if (li === 1) {
      const pulse = 0.35 + 0.1 * Math.sin(time * 6);
      const gl = g.createRadialGradient(W / 2, H + 60, 20, W / 2, H, 520);
      gl.addColorStop(0, `rgba(255,120,30,${pulse})`); gl.addColorStop(1, 'rgba(255,120,30,0)');
      g.fillStyle = gl; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,190,90,0.8)';
      for (const e of embers) { g.globalAlpha = Math.max(0, Math.min(1, e.life)); g.fillRect(e.x, e.y, 2, 2); }
      g.globalAlpha = 1;
    } else if (li === 2) {
      // raggi di luce che entrano dall'alto a destra: più si sale, più sono intensi
      const h = Math.max(0, 1 - playerY / H);
      for (let k = 0; k < 3; k++) {
        const x0 = 620 + k * 110;
        g.fillStyle = `rgba(200,250,255,${(0.05 + h * 0.12) * (1 - k * 0.25)})`;
        g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + 70, 0); g.lineTo(x0 - 120 + 70, H); g.lineTo(x0 - 120, H); g.closePath(); g.fill();
      }
    } else if (li === 3) {
      sunDisc(g, 860, 80, 34, time, 1);
    }
  }

  // ----- sprite -----

  function drawPlayer(g, p, li, time, moving) {
    g.save();
    g.translate(p.x + p.w / 2, p.y + p.h / 2);
    g.scale(p.face, 1);
    const sw = moving && p.ground ? Math.sin(p.anim) * 3 : 0;
    // catena alla caviglia (primo livello)
    if (li === 0) {
      g.strokeStyle = '#8f9399'; g.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(-4 - i * 6, 10, 3, 1.8, 0, 0, Math.PI * 2); g.stroke(); }
    }
    // gambe e sandali
    g.fillStyle = '#c9a37c';
    g.fillRect(-5, 6, 4, 8 + sw); g.fillRect(1, 6, 4, 8 - sw);
    g.fillStyle = '#5a3a22';
    g.fillRect(-6, 13 + sw, 6, 2); g.fillRect(0, 13 - sw, 6, 2);
    // chitone di lino con fascia rossa a meandro
    g.fillStyle = P.linen;
    g.beginPath(); g.moveTo(-7, -4); g.lineTo(7, -4); g.lineTo(8, 9); g.lineTo(-8, 9); g.closePath(); g.fill();
    g.fillStyle = P.red; g.fillRect(-8, 6, 16, 2.5);
    g.fillStyle = P.ochre; g.fillRect(-7, -1, 14, 1.5);
    // braccio
    g.fillStyle = '#d9b89a'; g.fillRect(3, -3, 3, 8);
    // testa e riccioli
    g.fillStyle = '#d9b89a'; g.beginPath(); g.arc(0, -9, 5.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = P.ink; g.beginPath(); g.arc(0, -11.5, 6, Math.PI, Math.PI * 2); g.fill();
    g.fillRect(-6, -11, 2, 5);
    g.fillStyle = P.ink; g.fillRect(1, -10, 2, 2);
    g.restore();
  }

  // figura nera, come nei vasi: contorno ocra
  function drawShade(g, e, time) {
    g.save();
    g.translate(e.x + 13, e.y + 14);
    if (e.dir < 0) g.scale(-1, 1);
    g.fillStyle = P.ink;
    g.beginPath(); g.ellipse(0, 3, 10, 13, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0, -12, 7, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(217,164,65,0.8)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(0, -12, 7, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(0, 3, 10, 13, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = P.ochre; g.fillRect(2, -13, 2, 2);
    g.restore();
  }

  // opliti: scudo rotondo e pietra da lanciare
  function drawGuard(g, q, time, faceLeft) {
    g.save();
    g.translate(q.x + 12, q.y + 40);
    if (faceLeft) g.scale(-1, 1);
    g.fillStyle = P.ink;
    g.fillRect(-7, -30, 14, 30);
    g.beginPath(); g.arc(0, -36, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = P.red; g.fillRect(-2, -45, 4, 5); // cimiero
    g.fillStyle = P.ink; g.fillRect(5, -48, 4, 22);
    g.fillStyle = P.terra; g.beginPath(); g.arc(-8, -18, 11, 0, Math.PI * 2); g.fill(); // scudo (aspis)
    g.strokeStyle = P.ochre; g.lineWidth = 2; g.stroke();
    g.fillStyle = P.ochre; g.beginPath(); g.arc(-8, -18, 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8c8c96'; g.beginPath(); g.arc(7, -50, 4, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // idea: stella di luce a otto raggi
  function drawOrb(g, o, time, accent) {
    const pulse = 1 + Math.sin(time * 4 + o.x) * 0.15;
    const gr = g.createRadialGradient(o.x, o.y, 1, o.x, o.y, 18);
    gr.addColorStop(0, '#fffdf0'); gr.addColorStop(0.4, accent); gr.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(o.x, o.y, 18, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(o.x, o.y); g.rotate(time * 0.6);
    g.strokeStyle = P.gold; g.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath(); g.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); g.lineTo(Math.cos(a) * 10 * pulse, Math.sin(a) * 10 * pulse); g.stroke();
    }
    g.restore();
    g.fillStyle = '#fffdf0'; g.beginPath(); g.arc(o.x, o.y, 3, 0, Math.PI * 2); g.fill();
  }

  // porta del tempio: due colonne, architrave, frontone
  function drawExit(g, e, open, time) {
    if (open) {
      const gr = g.createRadialGradient(e.x + 16, e.y + 20, 4, e.x + 16, e.y + 20, 90);
      gr.addColorStop(0, 'rgba(255,250,220,0.9)'); gr.addColorStop(1, 'rgba(255,250,220,0)');
      g.fillStyle = gr; g.fillRect(e.x - 70, e.y - 70, 170, 170);
    }
    const base = e.y + 64;
    g.fillStyle = open ? '#fff3c8' : '#3a2e22';
    g.fillRect(e.x + 4, e.y + 8, 24, 56);
    g.fillStyle = P.marbleD;
    column(g, e.x - 2, e.y + 10, 54, 8, open ? P.marble : P.marbleD);
    column(g, e.x + 26, e.y + 10, 54, 8, open ? P.marble : P.marbleD);
    g.fillStyle = open ? P.marble : P.marbleD;
    g.fillRect(e.x - 4, e.y + 2, 40, 6);
    g.beginPath(); g.moveTo(e.x - 4, e.y + 2); g.lineTo(e.x + 16, e.y - 6); g.lineTo(e.x + 36, e.y + 2); g.fill();
  }

  // fuoco nel lebes di bronzo, oppure punte di lancia
  function drawHazard(g, h, li, time) {
    if (li === 1) {
      g.fillStyle = '#6d4a1a';
      g.fillRect(h.x, h.y + h.h - 6, h.w, 6);
      for (let x = h.x; x < h.x + h.w; x += 10) {
        const f = 14 + 7 * Math.sin(time * 12 + x * 0.7);
        g.fillStyle = '#ff5a14';
        g.beginPath(); g.moveTo(x, h.y + h.h - 6); g.quadraticCurveTo(x + 5, h.y + h.h - 6 - f, x + 10, h.y + h.h - 6); g.fill();
        g.fillStyle = '#ffd34a';
        g.beginPath(); g.moveTo(x + 2, h.y + h.h - 6); g.quadraticCurveTo(x + 5, h.y + h.h - 6 - f * 0.55, x + 8, h.y + h.h - 6); g.fill();
      }
    } else {
      g.fillStyle = '#c9a45a';
      for (let x = h.x; x < h.x + h.w; x += 10) { g.beginPath(); g.moveTo(x, h.y + h.h); g.lineTo(x + 5, h.y + 4); g.lineTo(x + 10, h.y + h.h); g.fill(); }
    }
  }

  // colonne di luce pulsanti
  function drawLight(g, l, on, time) {
    if (on) {
      const gr = g.createLinearGradient(l.x, 0, l.x + l.w, 0);
      gr.addColorStop(0, 'rgba(180,240,255,0.1)'); gr.addColorStop(0.5, 'rgba(240,252,255,0.9)'); gr.addColorStop(1, 'rgba(180,240,255,0.1)');
      g.fillStyle = gr; g.fillRect(l.x, l.y, l.w, l.h);
      g.fillStyle = 'rgba(255,240,180,0.8)';
      for (let i = 0; i < 6; i++) g.fillRect(l.x + ((i * 17 + time * 40) % l.w), l.y + ((i * 29 + time * 60) % l.h), 2, 2);
    } else {
      g.strokeStyle = 'rgba(160,230,255,0.25)';
      g.setLineDash([4, 6]); g.strokeRect(l.x + 1, l.y + 1, l.w - 2, l.h - 2); g.setLineDash([]);
    }
  }

  // punto di controllo: colonnina con lucerna accesa
  function drawCheckpoint(g, c, active, time) {
    column(g, c.x, c.y - 40, 40, 14, active ? P.marble : P.marbleD);
    g.fillStyle = P.ink; g.fillRect(c.x - 3, c.y - 44, 20, 4);
    if (active) {
      const f = 5 + Math.sin(time * 10) * 1.5;
      const gr = g.createRadialGradient(c.x + 7, c.y - 50, 2, c.x + 7, c.y - 50, 30);
      gr.addColorStop(0, 'rgba(255,220,120,0.7)'); gr.addColorStop(1, 'rgba(255,220,120,0)');
      g.fillStyle = gr; g.fillRect(c.x - 23, c.y - 80, 60, 60);
      g.fillStyle = '#ffb040'; g.beginPath(); g.moveTo(c.x + 3, c.y - 44); g.quadraticCurveTo(c.x + 7, c.y - 44 - f * 2, c.x + 11, c.y - 44); g.fill();
    }
  }

  function drawShot(g, s, accent) {
    const gr = g.createRadialGradient(s.x, s.y, 1, s.x, s.y, 16);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, accent); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(s.x, s.y, 16, 0, Math.PI * 2); g.fill();
  }

  function drawStone(g, s) {
    g.fillStyle = '#9a9aa8'; g.beginPath(); g.arc(s.x, s.y, 5, 0, Math.PI * 2); g.fill();
  }

  // particelle di dissolvenza quando un'ombra viene colpita dalla luce
  function drawDust(g, d) {
    g.globalAlpha = Math.max(0, d.life);
    g.fillStyle = P.gold; g.fillRect(d.x, d.y, 3, 3);
    g.globalAlpha = 1;
  }

  // ----- schermate -----

  function drawTitle(g, W, H, time) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#2f7fb8'); sky.addColorStop(0.6, '#f0cf88'); sky.addColorStop(1, '#1f5d86');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    sunDisc(g, W / 2, 150, 46, time, 1);
    // il tempio dell'uscita: la luce dietro le colonne
    g.fillStyle = P.sea; g.fillRect(0, 420, W, H - 420);
    temple(g, 220, 380, 520, 240, P.marble, P.marbleD);
    g.fillStyle = 'rgba(10,6,4,0.55)'; g.fillRect(0, 0, W, 90);
    meander(g, 0, 10, W, 20, 'rgba(217,164,65,0.6)');
  }

  function drawCard(g, L, li, time, wrapFn) {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, L.bg[0]); gr.addColorStop(1, L.bg[1]);
    g.fillStyle = gr; g.fillRect(0, 0, 960, 512);
    meander(g, 0, 14, 960, 20, 'rgba(217,164,65,0.5)');
    meander(g, 0, 478, 960, 20, 'rgba(217,164,65,0.5)');
    amphora(g, 150, 420, 1.6, 'rgba(0,0,0,0.5)');
    amphora(g, 810, 420, 1.6, 'rgba(0,0,0,0.5)');
    g.textAlign = 'center';
    g.fillStyle = L.accent; g.font = `46px ${FONT}`;
    g.fillText(L.name, 480, 150);
    g.font = `22px ${FONT}`; g.fillStyle = P.linen;
    wrapFn(L.concept, 680).forEach((ln, i) => g.fillText(ln, 480, 210 + i * 34));
    g.font = `18px ${FONT}`;
    g.globalAlpha = 0.5 + 0.5 * Math.sin(time * 3);
    g.fillText(TOUCH ? 'Tocca ▶ per entrare' : 'Premi Invio per entrare', 480, 440);
    g.globalAlpha = 1; g.textAlign = 'left';
  }

  function drawEnd(g, W, H, time) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#ffe7a0'); sky.addColorStop(1, '#2f7fb8');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    sunDisc(g, W / 2, 120, 50, time, 1.3);
    g.fillStyle = P.sea; g.fillRect(0, 400, W, H - 400);
    temple(g, 300, 380, 360, 200, P.marble, P.marbleD);
  }

  return {
    P, FONT, setTouch: v => { TOUCH = v; }, meander, column, temple, amphora,
    buildBackground, atmos, drawPlayer, drawShade, drawGuard, drawOrb,
    drawExit, drawHazard, drawLight, drawCheckpoint, drawShot, drawStone, drawDust,
    drawTitle, drawCard, drawEnd
  };
})();
