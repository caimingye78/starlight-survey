// Starlight Survey — synthesized sound, no audio files.
// A tiny WebAudio synth: thrust hum, scan chirp, discovery chime,
// docking clunk and the low alarm when the hull is hurting.
// Everything is created on the first user gesture, so it never
// blocks a screenshot run.

export function createAudio() {
  return { ctx: null, muted: false, hum: null, humGain: null };
}

function ensure(audio) {
  if (!audio) return null; // staged screenshots run before audio exists
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
  } catch {
    audio.ctx = null;
  }
  return audio.ctx;
}

function blip(audio, freq, dur, type, vol, slideTo) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export function soundScanTick(audio) { blip(audio, 880, 0.08, 'sine', 0.06); }
export function soundDiscovered(audio) {
  blip(audio, 523, 0.16, 'triangle', 0.12);
  setTimeout(() => blip(audio, 784, 0.22, 'triangle', 0.12), 110);
  setTimeout(() => blip(audio, 1046, 0.3, 'triangle', 0.1), 220);
}
export function soundDocked(audio) { blip(audio, 220, 0.18, 'square', 0.08, 330); }
export function soundHit(audio) { blip(audio, 140, 0.25, 'sawtooth', 0.14, 60); }
export function soundAlarm(audio) { blip(audio, 440, 0.3, 'square', 0.07, 415); }
export function soundClick(audio) { blip(audio, 660, 0.05, 'sine', 0.05); }

export function setThrustHum(audio, on) {
  const ctx = ensure(audio);
  if (!ctx) return;
  if (on && !audio.hum) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, ctx.currentTime);
    gain.gain.setValueAtTime(0.0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(audio.muted ? 0 : 0.035, ctx.currentTime + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    audio.hum = osc;
    audio.humGain = gain;
  } else if (!on && audio.hum) {
    const osc = audio.hum;
    const gain = audio.humGain;
    gain.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.1);
    setTimeout(() => { try { osc.stop(); } catch { /* already stopped */ } }, 150);
    audio.hum = null;
    audio.humGain = null;
  }
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.humGain && audio.ctx) {
    audio.humGain.gain.setValueAtTime(muted ? 0 : 0.035, audio.ctx.currentTime);
  }
}
