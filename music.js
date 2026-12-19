// Musica procedurale: nessun file audio, tutto sintetizzato con Web Audio API.
const Music = (() => {
  const THEMES = [
    { bpm: 66, scale: [146.83, 174.61, 196, 220, 261.63, 293.66], wave: 'sawtooth', drone: 73.42, pat: 0.3, lp: 900, wind: 0, fire: 0 },
    { bpm: 96, scale: [164.81, 174.61, 196, 220, 246.94, 261.63], wave: 'square', drone: 82.41, pat: 0.5, lp: 1400, wind: 0, fire: 0.7 },
    { bpm: 112, scale: [196, 220, 246.94, 293.66, 329.63, 392], wave: 'triangle', drone: 98, pat: 0.65, lp: 2400, wind: 0.2, fire: 0 },
    { bpm: 84, scale: [523.25, 587.33, 659.25, 783.99, 880], wave: 'sine', drone: 130.81, pat: 0.45, lp: 3500, wind: 0, fire: 0, bell: true },
    { bpm: 58, scale: [123.47, 138.59, 146.83, 164.81, 185], wave: 'sawtooth', drone: 61.74, pat: 0.25, lp: 500, wind: 0.7, fire: 0 }
  ];
  let ctx = null, master = null, noiseBuf = null, timer = null, theme = null, step = 0, nextT = 0;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.3;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function note(f, t, dur, type, vol, lp) {
    const o = ctx.createOscillator(), gn = ctx.createGain(), fl = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = f;
    fl.type = 'lowpass'; fl.frequency.value = lp;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(gn); gn.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(t, dur, vol, freq) {
    const s = ctx.createBufferSource(), gn = ctx.createGain(), fl = ctx.createBiquadFilter();
    s.buffer = noiseBuf; s.loop = true;
    fl.type = 'bandpass'; fl.frequency.value = freq; fl.Q.value = 0.9;
    gn.gain.setValueAtTime(vol, t);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(gn); gn.connect(master);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }

  function schedule() {
    const th = theme, beat = 60 / th.bpm / 2;
    while (nextT < ctx.currentTime + 0.15) {
      const t = nextT;
      if (Math.random() < th.pat) {
        const f = th.scale[Math.floor(Math.random() * th.scale.length)];
        note(f, t, beat * 1.8, th.wave, 0.07, th.lp);
        if (th.bell) note(f * 2, t, beat * 3, 'sine', 0.025, 8000);
      }
      if (step % 8 === 0) note(th.drone, t, beat * 7.5, 'sawtooth', 0.045, 320);
      if (th.fire && Math.random() < th.fire) noise(t, 0.09, 0.2, 2200 + Math.random() * 2500);
      if (th.wind && step % 16 === 0) noise(t, beat * 15, 0.1 * th.wind, 380);
      step++;
      nextT += beat;
    }
  }

  return {
    start(i) {
      init();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      theme = THEMES[i] || THEMES[0];
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(0.3, ctx.currentTime);
      step = 0; nextT = ctx.currentTime + 0.1;
      clearInterval(timer);
      schedule();
      timer = setInterval(schedule, 40);
    },
    stop() {
      if (!ctx) return;
      clearInterval(timer); timer = null;
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    },
    sfx(k) {
      if (!ctx) return;
      const t = ctx.currentTime;
      if (k === 'jump') note(330, t, 0.14, 'square', 0.04, 2000);
      if (k === 'shot') note(1100, t, 0.1, 'triangle', 0.05, 6000);
      if (k === 'stun') note(600, t, 0.25, 'sine', 0.08, 4000);
      if (k === 'orb') { note(880, t, 0.15, 'sine', 0.08, 6000); note(1320, t + 0.07, 0.2, 'sine', 0.06, 6000); }
      if (k === 'hit') { noise(t, 0.3, 0.3, 400); note(110, t, 0.3, 'sawtooth', 0.1, 400); }
      if (k === 'win') [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(f, t + i * 0.12, 0.35, 'triangle', 0.09, 5000));
    }
  };
})();
