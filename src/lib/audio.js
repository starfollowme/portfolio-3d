// Lightweight Zero-MP3 Web Audio Engine:
// - Arcade SFX (Horn, Brick, Kick, Goal, Star Pickup, Achievement Fanfare, Camera Shutter)
// - Smooth RPM-Tracked Procedural Engine Purr (tracks live KM/H, silent when idle/paused)
// - Optional Chill Procedural Lo-Fi Rhodes BGM (DEFAULT OFF so it's polite for HRD!)

let audioCtx = null;
let sfxEnabled = true;
let bgmEnabled = false;

let engineOsc = null;
let engineSub = null;
let engineGain = null;
let engineFilter = null;

let bgmTimer = 0;
let bgmStep = 0;

function getOrCreateContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  if (!sfxEnabled && !bgmEnabled) return null;
  return getOrCreateContext();
}

export function isSfxEnabled() {
  return sfxEnabled;
}

export function setSfxEnabled(val) {
  sfxEnabled = Boolean(val);
  if (!sfxEnabled && engineGain && audioCtx) {
    engineGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.06);
  }
}

export function isBgmEnabled() {
  return bgmEnabled;
}

function playTone(freq, endFreq, dur, type = 'sine', gainPeak = 0.08, delay = 0) {
  if (!sfxEnabled) return;
  const ctx = getOrCreateContext();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 20), t0 + dur);
  }
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playSfx(kind) {
  if (!sfxEnabled) return;
  if (kind === 'horn') {
    playTone(440, 445, 0.11, 'triangle', 0.11, 0);
    playTone(554, 560, 0.14, 'triangle', 0.11, 0.12);
  } else if (kind === 'brick') {
    playTone(210 + Math.random() * 90, 85, 0.09, 'triangle', 0.08, 0);
  } else if (kind === 'kick') {
    playTone(150, 55, 0.14, 'sine', 0.12, 0);
  } else if (kind === 'goal') {
    playTone(523.25, 523.25, 0.14, 'triangle', 0.1, 0);
    playTone(659.25, 659.25, 0.14, 'triangle', 0.1, 0.11);
    playTone(783.99, 783.99, 0.28, 'triangle', 0.12, 0.22);
  } else if (kind === 'star') {
    playTone(587.33, 587.33, 0.1, 'triangle', 0.09, 0);
    playTone(739.99, 739.99, 0.1, 'triangle', 0.09, 0.07);
    playTone(880.0, 880.0, 0.12, 'triangle', 0.095, 0.14);
    playTone(1174.66, 1174.66, 0.24, 'sine', 0.1, 0.21);
  } else if (kind === 'achievement') {
    playTone(523.25, 523.25, 0.12, 'triangle', 0.085, 0);
    playTone(659.25, 659.25, 0.12, 'triangle', 0.085, 0.09);
    playTone(783.99, 783.99, 0.12, 'triangle', 0.09, 0.18);
    playTone(1046.5, 1046.5, 0.34, 'sine', 0.1, 0.27);
  } else if (kind === 'shutter') {
    playTone(1200, 320, 0.045, 'square', 0.055, 0);
    playTone(920, 260, 0.055, 'triangle', 0.05, 0.055);
  } else if (kind === 'jump' || kind === 'boost') {
    playTone(180, 480, 0.2, 'sine', 0.06, 0);
  } else if (kind === 'warp') {
    playTone(300, 660, 0.22, 'sine', 0.065, 0);
  } else if (kind === 'padEnter' || kind === 'clickDrive') {
    playTone(620, 740, 0.08, 'sine', 0.045, 0);
  } else if (kind === 'open') {
    playTone(520, 780, 0.11, 'triangle', 0.06, 0);
  } else if (kind === 'reset') {
    playTone(480, 260, 0.16, 'sine', 0.06, 0);
  } else if (kind === 'rocketLaunch') {
    // Epic procedural rocket thruster ignition + rising space warp hum (zero MP3!)
    const ctx = getOrCreateContext();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const dur = 2.4;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(140, t0);
    lp.frequency.exponentialRampToValueAtTime(680, t0 + dur);
    lp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(0.14, t0 + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    noise.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    noise.start(t0);
    playTone(110, 420, 1.8, 'sawtooth', 0.045, 0.15);
    playTone(440, 880, 0.32, 'triangle', 0.07, 1.9);
  } else if (kind === 'spaceLand') {
    playTone(720, 220, 0.75, 'sine', 0.08, 0);
    playTone(392, 523.25, 0.25, 'triangle', 0.08, 0.55);
  } else if (kind === 'laser') {
    // Crisp twin sci-fi plasma cannon bolt!
    playTone(1380 + Math.random() * 140, 230, 0.11, 'sawtooth', 0.052, 0);
    playTone(860, 180, 0.08, 'triangle', 0.04, 0.012);
  } else if (kind === 'asteroidBoom') {
    // Deep filtered noise asteroid shatter + sub-bass thump!
    const ctx = getOrCreateContext();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const dur = 0.42;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.14));
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, t0);
    lp.frequency.exponentialRampToValueAtTime(95, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    noise.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    noise.start(t0);
    playTone(135, 38, 0.28, 'sine', 0.12, 0);
  } else if (kind === 'boostRing') {
    // Shimmering cosmic hyper-gate surge whoosh + triad chime!
    const ctx = getOrCreateContext();
    if (ctx) {
      const t0 = ctx.currentTime;
      const dur = 0.52;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(280, t0);
      bp.frequency.exponentialRampToValueAtTime(1950, t0 + dur);
      bp.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.09, t0 + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      noise.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      noise.start(t0);
    }
    playTone(440, 660, 0.14, 'sine', 0.065, 0);
    playTone(660, 990, 0.18, 'triangle', 0.065, 0.06);
    playTone(880, 1320, 0.26, 'sine', 0.055, 0.12);
  }
}

// Smooth Procedural Car / Sci-Fi Ion Starfighter Engine Hum (Zero-MP3, Tracks Live KM/H!)
export function updateEngineSound(kmh, active, mode = 'car') {
  if (!sfxEnabled || !audioCtx || audioCtx.state !== 'running') {
    if (engineGain && audioCtx) {
      engineGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.06);
    }
    return;
  }

  if (!active || kmh < 2) {
    if (engineGain) {
      engineGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.09);
    }
    return;
  }

  if (!engineOsc) {
    engineFilter = audioCtx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 210;

    engineGain = audioCtx.createGain();
    engineGain.gain.value = 0.0001;

    engineOsc = audioCtx.createOscillator();
    engineOsc.type = 'triangle';
    engineOsc.frequency.value = 58;

    engineSub = audioCtx.createOscillator();
    engineSub.type = 'sine';
    engineSub.frequency.value = 29;

    engineOsc.connect(engineFilter);
    engineSub.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(audioCtx.destination);

    engineOsc.start();
    engineSub.start();
  }

  const now = audioCtx.currentTime;
  if (mode === 'space') {
    // Sleek futuristic dual-detuned Ion Starfighter turbine hum!
    const speedRatio = Math.min(1, kmh / 420);
    const baseHz = 112 + speedRatio * 185;
    engineOsc.frequency.setTargetAtTime(baseHz, now, 0.08);
    engineSub.frequency.setTargetAtTime(baseHz * 1.498, now, 0.08); // Ethereal sci-fi fifth harmonic!
    engineFilter.frequency.setTargetAtTime(340 + speedRatio * 920, now, 0.09);
    engineGain.gain.setTargetAtTime(0.011 + speedRatio * 0.018, now, 0.1);
  } else {
    const speedRatio = Math.min(1, kmh / 115);
    const baseHz = 56 + speedRatio * 108;
    engineOsc.frequency.setTargetAtTime(baseHz, now, 0.07);
    engineSub.frequency.setTargetAtTime(baseHz * 0.5, now, 0.07);
    engineFilter.frequency.setTargetAtTime(190 + speedRatio * 340, now, 0.08);
    engineGain.gain.setTargetAtTime(0.015 + speedRatio * 0.022, now, 0.09);
  }
}

// Chill Procedural Lo-Fi Electric Piano Chord Loop (Default Muted for HRD Etiquette)
const LOFI_CHORDS = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [164.81, 196.0, 246.94, 293.66], // Em7
  [146.83, 174.61, 220.0, 261.63], // Dm7
  [130.81, 164.81, 196.0, 246.94], // Cmaj7
];
const LOFI_MELODY = [523.25, 493.88, 440.0, 392.0, 329.63, 392.0, 440.0, 493.88];

function scheduleLofiBar() {
  if (!bgmEnabled) return;
  const ctx = getOrCreateContext();
  if (!ctx || ctx.state !== 'running') return;

  const chord = LOFI_CHORDS[bgmStep % LOFI_CHORDS.length];
  const t0 = ctx.currentTime + 0.04;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 820;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t0);
  master.gain.linearRampToValueAtTime(0.028, t0 + 0.16);
  master.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.25);

  filter.connect(master);
  master.connect(ctx.destination);

  chord.forEach((hz, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, t0 + idx * 0.035);
    osc.connect(filter);
    osc.start(t0 + idx * 0.035);
    osc.stop(t0 + 2.3);
  });

  // Gentle plucky Rhodes top note on off-beat
  const mHz = LOFI_MELODY[bgmStep % LOFI_MELODY.length];
  const mOsc = ctx.createOscillator();
  const mGain = ctx.createGain();
  mOsc.type = 'sine';
  mOsc.frequency.setValueAtTime(mHz, t0 + 1.1);
  mGain.gain.setValueAtTime(0.0001, t0 + 1.1);
  mGain.gain.linearRampToValueAtTime(0.02, t0 + 1.14);
  mGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.15);
  mOsc.connect(mGain);
  mGain.connect(ctx.destination);
  mOsc.start(t0 + 1.1);
  mOsc.stop(t0 + 2.2);

  bgmStep++;
}

export function setBgmEnabled(val) {
  bgmEnabled = Boolean(val);
  clearInterval(bgmTimer);
  if (bgmEnabled) {
    getOrCreateContext();
    scheduleLofiBar();
    bgmTimer = window.setInterval(scheduleLofiBar, 2400);
  }
  return bgmEnabled;
}

export function toggleBgm() {
  return setBgmEnabled(!bgmEnabled);
}
