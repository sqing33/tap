// src/ui/effects.js —— 通关 / 出阵光效（纯黑底帧序列 + 加色混合叠加）
//
// 为什么用加色混合（additive / 'lighter'）：
//   实测生视频产出的光效是**纯黑底**（四角 RGB 全 0），黑像素在加色混合下贡献为 0，
//   只保留光效本身 → 天然免抠图，可叠加到任意关卡盘面上，不会出现黑边或脏色。
//   （第一轮让模型直接画「棋盘上木块弹出」失败：背景是木纹棋盘本身，
//     叠不到每关不同的真实盘面上，且木块会不自然形变/凭空生灭。）
//
// 降级：帧未就绪或绘制异常 → 直接不画特效，游戏逻辑完全不受影响。

const CLEAR_FPS = 12;
const BASE = 'assets/effects/';

const FRAMES = new Map();   // key -> { imgs: [], ready: bool, failed: bool, loading: bool }

// 帧序列规格：clear = 通关金色粒子喷发；exit = 出阵光流（复用 clear 素材做垂直翻转）
const SPECS = {
  clear: { count: 54, dir: 'clear', flipY: false },
  exit:  { count: 54, dir: 'clear', flipY: true  },
};

function loadSpec(kind) {
  const spec = SPECS[kind];
  if (!spec) return null;
  let st = FRAMES.get(kind);
  if (st) return st;
  st = { imgs: new Array(spec.count).fill(null), ready: false, failed: false, loading: false };
  FRAMES.set(kind, st);
  st.loading = true;
  let done = 0;
  for (let i = 0; i < spec.count; i++) {
    const img = new Image();
    const idx = String(i + 1).padStart(3, '0');
    img.onload = () => { st.imgs[i] = img; if (++done >= spec.count) { st.ready = true; st.loading = false; } };
    img.onerror = () => { if (++done >= spec.count) { st.failed = true; st.loading = false; } };
    img.src = `${BASE}${spec.dir}/e_${idx}.webp`;
  }
  return st;
}

/** 预载特效帧（不阻塞游戏）。 */
export function preloadEffects(kinds = ['clear', 'exit']) {
  for (const k of kinds) loadSpec(k);
}

/** 特效是否可用（可用于设置页开关/调试） */
export function effectsReady(kind) {
  const st = FRAMES.get(kind);
  return !!(st && st.ready);
}

// ---- 播放状态（全局单实例；同一时刻只播一个特效）----
let active = null;   // { kind, t0, dur }

export function playEffect(kind) {
  const st = loadSpec(kind);
  if (!st || !st.ready) return false;   // 未就绪 → 不播（不阻塞逻辑）
  const spec = SPECS[kind];
  active = { kind, t0: nowMs(), dur: spec.count / CLEAR_FPS, spec };
  return true;
}

export function stopEffect() { active = null; }

export function effectPlaying() { return !!active; }

function nowMs() {
  return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
}

/**
 * 绘制当前特效（叠加模式）。必须在 ctx.save()/restore() 之间调用，
 * 本函数内部也会 save/restore，保证加色混合不会污染后续绘制。
 */
export function drawEffect(ctx, w, h) {
  if (!active) return;
  const st = FRAMES.get(active.kind);
  if (!st || !st.ready) { active = null; return; }
  const el = (nowMs() - active.t0) / 1000;
  if (el >= active.dur) { active = null; return; }

  const spec = active.spec;
  const fi = Math.min(spec.count - 1, Math.floor(el * CLEAR_FPS));
  const img = st.imgs[fi];
  if (!img) return;

  ctx.save();
  // 加色混合：黑底帧只在光效处叠加亮度，天然免抠图
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 1;
  try {
    if (spec.flipY) {
      // 垂直翻转：出阵光流向下的视觉
      ctx.translate(0, h);
      ctx.scale(1, -1);
      ctx.drawImage(img, 0, 0, w, h);
    } else {
      ctx.drawImage(img, 0, 0, w, h);
    }
  } catch (e) { /* 绘制异常不影响游戏 */ }
  ctx.restore();
}

/** 测试/调试用：清空缓存 */
export function _resetEffects() { FRAMES.clear(); active = null; }
