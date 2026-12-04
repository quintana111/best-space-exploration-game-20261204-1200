// audio.js — tiny synthesised WebAudio blips only. No audio files.
// ensureAudio() must be called from a user gesture (main.js does this on
// the first key/click). blip(kind) is a safe no-op when AudioContext is
// missing or audio has not been started yet.

let ctx = null;
let master = null;
let thrustNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.18;
    master.connect(ctx.destination);
    return ctx;
  } catch (err) {
    ctx = null;
    return null;
  }
}

function tone(freq, dur, type, vol, when = 0, slideTo) {
  if (!ctx || !master) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.5, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (err) {
    // Audio must never break the game.
  }
}

export function blip(kind) {
  if (!ctx || ctx.state !== 'running') return;
  switch (kind) {
    case 'thrust':
      tone(90, 0.12, 'sawtooth', 0.12, 0, 70);
      break;
    case 'scan':
      tone(880, 0.12, 'sine', 0.4);
      tone(1320, 0.18, 'sine', 0.3, 0.08);
      break;
    case 'discovery':
      // Little rising arpeggio for a wonder found.
      tone(523, 0.14, 'triangle', 0.5);
      tone(659, 0.14, 'triangle', 0.5, 0.1);
      tone(784, 0.14, 'triangle', 0.5, 0.2);
      tone(1047, 0.3, 'triangle', 0.5, 0.3);
      break;
    case 'warning':
      tone(180, 0.2, 'square', 0.25, 0, 140);
      tone(180, 0.2, 'square', 0.25, 0.25, 140);
      break;
    case 'complete':
      tone(523, 0.2, 'triangle', 0.5);
      tone(659, 0.2, 'triangle', 0.5, 0.15);
      tone(784, 0.2, 'triangle', 0.5, 0.3);
      tone(1047, 0.45, 'triangle', 0.5, 0.45);
      break;
    case 'click':
      tone(660, 0.06, 'sine', 0.3);
      break;
    default:
      tone(440, 0.08, 'sine', 0.25);
      break;
  }
}

export function startThrustHum() {
  if (!ctx || ctx.state !== 'running' || thrustNodes) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 70;
    gain.gain.value = 0.05;
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    thrustNodes = { osc, gain };
  } catch (err) {
    thrustNodes = null;
  }
}

export function stopThrustHum() {
  if (!thrustNodes) return;
  try {
    thrustNodes.osc.stop();
    thrustNodes.gain.disconnect();
  } catch (err) {}
  thrustNodes = null;
}

export default blip;
