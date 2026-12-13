// ui/assets.js —— 棋子贴图 / 背景图预载与回落
// 设计要点（零风险渐进接入）：
//   1) 贴图是「叠加层」，不是替换。贴图未就绪/加载失败 → 自动回落程序化绘制，
//      因此任何时候都不会白屏、不会影响现有测试。
//   2) 渲染循环零改动：drawPieceIcon 同步查询 getPieceImage()，命中则 drawImage。
//   3) 失败记忆：加载失败的 (theme,sym) 记入 failed，永不重试（避免每帧刷请求）。
//   4) 离屏「白化副本」按 (sym,size) 缓存：描边方案要用它做白色扩张轮廓，
//      若每帧每棋子新建 canvas 会掉帧。

export const THEME_ID = 'porcelain';   // 唯一默认主题（青花瓷）
const BASE = 'assets/themes/';
const BG_BASE = 'assets/backgrounds/';

const CACHE = new Map();      // "theme/sym" -> HTMLImageElement | null(失败)
const FAILED = new Set();
const LOADING = new Map();    // "theme/sym" -> Promise

const BG_CACHE = new Map();   // themeId -> HTMLImageElement | null
const BG_FAILED = new Set();
const BG_LOADING = new Map();

const HALO = new Map();       // "theme/sym@size" -> 离屏 canvas（白化副本）

export function getPieceImage(themeId, sym) {
  const key = `${themeId}/${sym}`;
  if (FAILED.has(key)) return null;
  const hit = CACHE.get(key);
  return hit === undefined ? null : hit;
}

// 贴图文件名统一两位补零（00.webp … 15.webp），与 tools/trim-icons.py 产物一致。
function pieceFile(sym) {
  return `${String(sym).padStart(2, '0')}.webp`;
}

/** 预载整套主题（16 枚 sym 0..15）。返回 Promise。 */
export function preloadTheme(themeId, { base = BASE } = {}) {
  const jobs = [];
  for (let sym = 0; sym < 16; sym++) {
    const key = `${themeId}/${sym}`;
    if (CACHE.has(key) || FAILED.has(key)) continue;
    if (LOADING.has(key)) { jobs.push(LOADING.get(key)); continue; }
    const p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { CACHE.set(key, img); LOADING.delete(key); resolve(true); };
      img.onerror = () => {
        FAILED.add(key); LOADING.delete(key); CACHE.set(key, null); resolve(false);
      };
      img.src = `${base}${themeId}/${pieceFile(sym)}`;
    });
    LOADING.set(key, p);
    jobs.push(p);
  }
  return Promise.all(jobs);
}

/** 是否整套都已就绪（用于决定要不要显示加载中） */
export function themeReady(themeId) {
  for (let sym = 0; sym < 16; sym++) {
    const key = `${themeId}/${sym}`;
    if (CACHE.has(key) && CACHE.get(key)) continue;
    return false;
  }
  return true;
}

/** 预载背景图。失败记入 BG_FAILED，永不重试。 */
export function preloadBackground(themeId, { base = BG_BASE } = {}) {
  if (BG_CACHE.has(themeId) || BG_FAILED.has(themeId)) return Promise.resolve(true);
  if (BG_LOADING.has(themeId)) return BG_LOADING.get(themeId);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { BG_CACHE.set(themeId, img); BG_LOADING.delete(themeId); resolve(true); };
    img.onerror = () => {
      BG_FAILED.add(themeId); BG_LOADING.delete(themeId); BG_CACHE.set(themeId, null); resolve(false);
    };
    img.src = `${base}${themeId}.webp`;
  });
  BG_LOADING.set(themeId, p);
  return p;
}

/** 取背景图；未就绪/加载失败返回 null（调用方回落纯色）。 */
export function getBackgroundImage(themeId) {
  const hit = BG_CACHE.get(themeId);
  if (hit === undefined || hit === null) return null;
  if (!hit.complete || !hit.naturalWidth) return null;
  return hit;
}

/**
 * 取「白化副本」离屏 canvas（描边用）。
 * 把贴图整体染白，供 drawPieceSprite 做多方向偏移铺出白色扩张轮廓。
 * 按 (theme,sym,size) 缓存，避免每帧新建 canvas。
 */
export function getHaloCanvas(themeId, sym, size) {
  const s = Math.max(1, Math.round(size));
  const key = `${themeId}/${sym}@${s}`;
  const hit = HALO.get(key);
  if (hit) return hit;
  const img = getPieceImage(themeId, sym);
  if (!img) return null;
  let cv = null;
  try {
    if (typeof document !== 'undefined' && document.createElement) {
      cv = document.createElement('canvas');
    } else if (typeof globalThis !== 'undefined' && globalThis.tap && globalThis.tap.createCanvas) {
      cv = globalThis.tap.createCanvas();   // 小游戏环境
    }
  } catch (e) { cv = null; }
  if (!cv) return null;
  cv.width = s; cv.height = s;
  const c = cv.getContext('2d');
  if (!c) return null;
  try {
    c.drawImage(img, 0, 0, s, s);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = '#fff';
    c.fillRect(0, 0, s, s);
  } catch (e) { return null; }
  // 尺寸变化时旧缓存失效（避免无限增长：超过 256 项整体清空）
  if (HALO.size > 256) HALO.clear();
  HALO.set(key, cv);
  return cv;
}

/** 测试/调试用：清空缓存 */
export function _resetAssets() {
  CACHE.clear(); FAILED.clear(); LOADING.clear();
  BG_CACHE.clear(); BG_FAILED.clear(); BG_LOADING.clear();
  HALO.clear();
}
