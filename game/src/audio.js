// LUU VAN 09: THE LAST SKYWAY - sound.
// One clear job: every sound is generated with WebAudio, no files.
// A low engine hum follows the throttle, wind follows speed, a radio
// beep marks checkpoints, a chime confirms a restored beacon, a warning
// sounds at low speed, the wheels thud on touchdown, and a light
// ambient electronic line plays underneath - adventurous and lonely.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let windGain = null;
  let musicGain = null;
  let muted = false;
  let volume = 0.8;
  let started = false;
  let musicTimer = null;
  let warnTimer = 0;

  function ensure() {
    if (started) return;
    started = true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      // Engine: two detuned saws through a low-pass, pitch by throttle.
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'sawtooth';
      engineOsc2.frequency.value = 93;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 420;
      engineOsc.connect(filt);
      engineOsc2.connect(filt);
      filt.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      engineOsc2.start();
      // Wind: looped noise through a band-pass, loudness by speed.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = buf;
      windSrc.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 700;
      band.Q.value = 0.6;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(band);
      band.connect(windGain);
      windGain.connect(ctx.destination);
      windSrc.start();
      // Music bus: a quiet pad + sparse plucks.
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.05 * volume;
      musicGain.connect(ctx.destination);
      startMusic();
    } catch (e) {
      ctx = null;
    }
  }

  // A slow, lonely ambient line: a soft pad chord and a sparse
  // pentatonic pluck. No melody file, all synthesised.
  function startMusic() {
    const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];
    const padNotes = [110, 164.81, 220, 261.63];
    const padOscs = padNotes.map((f) => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      o.connect(g);
      g.connect(musicGain);
      o.start();
      return o;
    });
    let step = 0;
    musicTimer = setInterval(() => {
      if (muted || !ctx) return;
      step++;
      // A pluck every second bar, sparse and quiet.
      if (step % 2 === 0 && Math.random() < 0.6) {
        const f = scale[Math.floor(Math.random() * scale.length)];
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f * 2;
        g.gain.setValueAtTime(0.12 * volume, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.4);
        o.connect(g);
        g.connect(musicGain);
        o.start();
        o.stop(ctx.currentTime + 1.5);
      }
      // Slowly drift the pad chord every 16 steps.
      if (step % 16 === 0) {
        const shift = Math.random() < 0.5 ? 1 : -1;
        padOscs.forEach((o) => {
          o.frequency.setTargetAtTime(o.frequency.value * (shift > 0 ? 1.0595 : 0.9439), ctx.currentTime, 2);
        });
      }
    }, 900);
  }

  function blip(freq, dur, type = 'sine', vol = 0.25) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol * volume, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  }

  // A wind whoosh: a short burst of filtered noise that sweeps up,
  // the sound of the plane punching through a ring.
  function whoosh() {
    if (!ctx || muted) return;
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.1;
    band.frequency.setValueAtTime(500, ctx.currentTime);
    band.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.3 * volume, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    src.connect(band);
    band.connect(g);
    g.connect(ctx.destination);
    src.start();
  }

  return {
    ensure,
    update(throttle, speed, stalled) {
      if (!ctx || muted) return;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      engineGain.gain.setTargetAtTime((0.05 + throttle * 0.075) * volume, t, 0.1);
      if (engineOsc) engineOsc.frequency.setTargetAtTime(55 + throttle * 85, t, 0.1);
      if (engineOsc2) engineOsc2.frequency.setTargetAtTime(82 + throttle * 120, t, 0.1);
      windGain.gain.setTargetAtTime(Math.min(0.14, (speed / 92) * 0.16) * volume, t, 0.15);
      // Low-speed warning: a slow beep while stalled.
      if (stalled) {
        warnTimer -= 1 / 60;
        if (warnTimer <= 0) {
          warnTimer = 0.7;
          blip(440, 0.18, 'square', 0.12);
        }
      } else {
        warnTimer = 0;
      }
    },
    // Short radio beep at a checkpoint, over a wind whoosh.
    ring() {
      whoosh();
      blip(880, 0.18);
      setTimeout(() => blip(1318, 0.25), 90);
    },
    // Confirmation chime when a beacon is restored.
    beacon() {
      [659, 880, 1174].forEach((f, i) => setTimeout(() => blip(f, 0.3), i * 110));
    },
    land() {
      blip(196, 0.3, 'triangle', 0.35);
      setTimeout(() => blip(294, 0.35, 'triangle', 0.3), 120);
    },
    crash() {
      blip(110, 0.5, 'sawtooth', 0.3);
      setTimeout(() => blip(55, 0.7, 'sawtooth', 0.3), 100);
    },
    finish() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3), i * 130));
    },
    setMuted(m) {
      muted = m;
      if (ctx) {
        if (engineGain) engineGain.gain.value = m ? 0 : 0.05;
        if (windGain) windGain.gain.value = 0;
        if (musicGain) musicGain.gain.value = m ? 0 : 0.05 * volume;
      }
    },
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      if (ctx && musicGain && !muted) musicGain.gain.value = 0.05 * volume;
    },
    isMuted() {
      return muted;
    },
  };
}
