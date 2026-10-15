// src/audio.js —— 音频封装。方案 §6.4 要求极克制的音效（滑动沙沙 / 通关叮咚 / 提示音）。
// 实现：无外部音频资源时用 WebAudio 合成短音；TapTap 真机可换成 tap.createInnerAudioContext。
import { isTap, sys } from './platform.js';
import { get, setSetting } from './core/progress.js';

let ctxA = null;
function ac() {
  if (ctxA) return ctxA;
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (AC) ctxA = new AC();
  } catch (e) { ctxA = null; }
  return ctxA;
}

function beep(freq, dur, type = 'sine', gain = 0.06) {
  const a = ac(); if (!a) return;
  try {
    const o = a.createOscillator(); const g = a.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = gain;
    o.connect(g); g.connect(a.destination);
    const t = a.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur);
  } catch (e) { /* ignore */ }
}

function muted() { try { return !get().settings.sound; } catch (e) { return false; } }

export function resumeOnGesture() {
  const a = ac();
  if (a && a.state === 'suspended' && typeof a.resume === 'function') { try { a.resume(); } catch (e) {} }
}

export const Sfx = {
  slide() { if (!muted()) beep(320, 0.06, 'triangle', 0.04); },
  invalid() { if (!muted()) beep(150, 0.08, 'square', 0.03); },
  exit() { if (!muted()) { beep(520, 0.10, 'sine', 0.06); setTimeout(() => beep(700, 0.12, 'sine', 0.06), 90); } },
  clear() { if (!muted()) { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'sine', 0.06), i * 110)); } },
  hint() { if (!muted()) beep(880, 0.12, 'sine', 0.05); },
  tap() { if (!muted()) beep(440, 0.04, 'sine', 0.03); },
  undo() { if (!muted()) beep(260, 0.08, 'triangle', 0.04); },
  tick() { if (!muted()) beep(1000, 0.05, 'square', 0.04); },
  fail() { if (!muted()) { beep(220, 0.16, 'sawtooth', 0.05); setTimeout(() => beep(160, 0.22, 'sawtooth', 0.05), 120); } },
};

export function toggleSound() {
  const cur = get().settings.sound;
  setSetting('sound', !cur);
  return !cur;
}
