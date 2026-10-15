// ui/assets.js —— 棋子贴图预载与回落
// 设计要点（零风险渐进接入）：
//   1) 贴图是「叠加层」，不是替换。贴图未就绪/加载失败 → 自动回落程序化绘制，
//      因此任何时候都不会白屏、不会影响现有 40 项测试。
//   2) 渲染循环零改动：drawPieceIcon 同步查询 getPieceImage()，命中则 drawImage。
//   3) 失败记忆：加载失败的 (theme,sym) 记入 failed，永不重试（避免每帧刷请求）。
//   4) 首包只内置 classic/zodiac 的 16 枚；其余主题按需 preloadTheme()。

const CACHE = new Map();      // "theme/sym" -> HTMLImageElement | null(失败)
const FAILED = new Set();
const LOADING = new Map();    // "theme/sym" -> Promise

const BASE = 'assets/themes/';

// 判断运行环境：小游戏包内无法用 fetch 读文件系统，这里只走 <img>，
// 由 index.html 在启动时通过 preloadTheme() 触发。
function imageFor(themeId, sym) {
  const key = `${themeId}/${sym}`;
  if (FAILED.has(key)) return null;
  const hit = CACHE.get(key);
  if (hit !== undefined) return hit;
  return null; // 未开始加载
}

export function getPieceImage(themeId, sym) {
  return imageFor(themeId, sym);
}

/** 预载整套主题（16 枚 sym 0..15）。返回 Promise，加载完调用方重绘即可。 */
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
      img.src = `${base}${themeId}/${sym}.webp`;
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

/** 测试/调试用：清空缓存 */
export function _resetAssets() { CACHE.clear(); FAILED.clear(); LOADING.clear(); }
