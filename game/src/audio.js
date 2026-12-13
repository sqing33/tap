// src/audio.js —— 音频封装。
//
// 设计原则（合规优先）：
//   · **首启不自动播放**。BGM 与音效都要等首次用户手势（resumeOnGesture）后才启动，
//     符合小游戏「不打扰」规范。
//   · **静音开关真正生效**。settings.sound 关闭时：BGM 停播、所有音效静音。
//   · **素材缺失自动回落到 WebAudio 合成的 beep()**，绝不出现「点了没声音」或崩溃。
//   · 音效极克制（滑动沙沙 / 出阵玉石 / 通关上行 / 提示磬声 / 失败鼓点）。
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

// ---------- 真实音频（素材存在则用，缺失则回落 beep）----------

// 音效：AudioBuffer 缓存（避免重复 fetch/解码）
const SFX_CACHE = new Map();     // name -> { buffer, promise }
const SFX_URLS = {
  slide: 'assets/audio/sfx_slide.mp3',
  exit:  'assets/audio/sfx_exit.mp3',
  clear: 'assets/audio/sfx_clear.mp3',
  hint:  'assets/audio/sfx_hint.mp3',
  fail:  'assets/audio/sfx_fail.mp3',
};

// 各音效的 WebAudio 回落参数（素材加载失败时使用）
const FALLBACK = {
  slide: () => beep(320, 0.06, 'triangle', 0.04),
  invalid: () => beep(150, 0.08, 'square', 0.03),
  exit:  () => { beep(520, 0.10, 'sine', 0.06); setTimeout(() => beep(700, 0.12, 'sine', 0.06), 90); },
  clear: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'sine', 0.06), i * 110)); },
  hint:  () => beep(880, 0.12, 'sine', 0.05),
  tap:   () => beep(440, 0.04, 'sine', 0.03),
  undo:  () => beep(260, 0.08, 'triangle', 0.04),
  tick:  () => beep(1000, 0.05, 'square', 0.04),
  fail:  () => { beep(220, 0.16, 'sawtooth', 0.05); setTimeout(() => beep(160, 0.22, 'sawtooth', 0.05), 120); },
};

function fetchBuffer(url) {
  const a = ac(); if (!a) return null;
  return fetch(url)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((buf) => (buf ? a.decodeAudioData(buf) : null))
    .catch(() => null);
}

function loadSfx(name) {
  const url = SFX_URLS[name];
  if (!url) return null;
  let st = SFX_CACHE.get(name);
  if (st) return st;
  st = { buffer: null, promise: null };
  const a = ac();
  if (a) {
    st.promise = fetchBuffer(url).then((b) => { st.buffer = b; return b; });
  }
  SFX_CACHE.set(name, st);
  return st;
}

/** 预载全部音效（素材缺失时静默失败，回落 beep）。 */
export function preloadAudio() {
  for (const k of Object.keys(SFX_URLS)) loadSfx(k);
}

/** 播放一个音效；素材就绪则用素材，否则用 beep 回落。 */
export function playSfx(name) {
  if (muted()) return;
  const st = SFX_CACHE.get(name) || loadSfx(name);
  if (!st) { const fb = FALLBACK[name]; if (fb) fb(); return; }
  const a = ac();
  if (st.buffer && a) {
    try {
      const src = a.createBufferSource();
      src.buffer = st.buffer;
      const g = a.createGain();
      g.gain.value = 0.85;
      src.connect(g); g.connect(a.destination);
      src.start();
      return;
    } catch (e) { /* 落到回落 */ }
  }
  if (!st.buffer && st.promise) {
    // 首次点击时素材还没解完 → 立即用 beep 兜底，同时后台解码
    const fb = FALLBACK[name]; if (fb) fb();
    st.promise.then((b) => { if (b) { /* 解码完成，后续调用直接用素材 */ } });
    return;
  }
  const fb = FALLBACK[name]; if (fb) fb();
}

// ---------- BGM ----------

let bgmEl = null;      // HTMLAudioElement / InnerAudioContext
let bgmStarted = false;
let bgmFailed = false;
const BGM_URL = 'assets/audio/bgm.mp3';

function bgmVolume() { return 0.34; }

/** 启动 BGM（必须在用户手势后调用）。失败静默忽略。 */
export function startBgm() {
  if (bgmStarted || bgmFailed) return;
  bgmStarted = true;
  if (muted()) return;   // 静音时不启动
  try {
    if (isTap && globalThis.tap.createInnerAudioContext) {
      bgmEl = globalThis.tap.createInnerAudioContext();
      bgmEl.src = BGM_URL;
      bgmEl.loop = true;
      bgmEl.volume = bgmVolume();
      bgmEl.onError(() => { bgmFailed = true; });
      bgmEl.play();
    } else if (typeof Audio !== 'undefined') {
      bgmEl = new Audio(BGM_URL);
      bgmEl.loop = true;
      bgmEl.volume = bgmVolume();
      bgmEl.addEventListener('error', () => { bgmFailed = true; });
      const p = bgmEl.play();
      if (p && typeof p.catch === 'function') p.catch(() => { bgmFailed = true; });
    }
  } catch (e) { bgmFailed = true; }
}

export function stopBgm() {
  try { if (bgmEl) { bgmEl.pause && bgmEl.pause(); bgmEl.stop && bgmEl.stop && bgmEl.stop(); } } catch (e) {}
}

export function pauseBgm() { try { if (bgmEl) bgmEl.pause && bgmEl.pause(); } catch (e) {} }
export function resumeBgm() {
  if (muted()) return;
  try { if (bgmEl) bgmEl.play && bgmEl.play(); } catch (e) {}
}

/** 音效开关切换时同步 BGM。 */
export function applyBgmState() {
  if (muted()) { pauseBgm(); }
  else if (bgmStarted) { resumeBgm(); }
}

/** 首次用户手势后恢复音频上下文并启动 BGM。 */
export function resumeOnGesture() {
  const a = ac();
  if (a && a.state === 'suspended' && typeof a.resume === 'function') { try { a.resume(); } catch (e) {} }
  if (!bgmStarted) startBgm();
  else if (!muted()) resumeBgm();
}

export function toggleSound() {
  const cur = get().settings.sound;
  setSetting('sound', !cur);
  applyBgmState();
  return !cur;
}

/** 场景切换时：进入游戏暂停 BGM，回到菜单恢复（减少干扰）。 */
export function setBgmScene(inGame) {
  if (inGame) pauseBgm();
  else if (!muted()) resumeBgm();
}

export const Sfx = {
  slide()   { playSfx('slide'); },
  invalid() { playSfx('invalid'); },
  exit()    { playSfx('exit'); },
  clear()   { playSfx('clear'); },
  hint()    { playSfx('hint'); },
  tap()     { playSfx('tap'); },
  undo()    { playSfx('undo'); },
  tick()    { playSfx('tick'); },
  fail()    { playSfx('fail'); },
};
