// src/ui/theme.js —— 青花瓷主题绘制
//
// 绘制优先级（零风险渐进接入）：
//   ① 若 assets/themes/porcelain/<sym>.webp 已预载 → 用贴图绘制符号本体；
//   ② 否则 → 回落到本文件的程序化几何符号（**永不白屏**）。
//   底块始终由代码绘制：颜色深浅 = 棋子类型（竖将/横将/单格兵），属玩法信息，不能交给素材。
import { getPieceImage, getHaloCanvas, THEME_ID } from './assets.js';

export { THEME_ID };

// 唯一默认主题：青花瓷。不再提供主题切换（见方案阶段 0）。
export const THEME = { id: THEME_ID, name: '青花瓷' };

// 青花瓷配色：三类棋子的明度差是**刻意的玩法信息**（亮度 70/133/225，间距均匀），
// 玩家靠底色一眼分辨竖将/横将/单格兵，不可统一明度。
const PALETTE = { v: '#2C4A7C', h: '#5B8FC0', s: '#D6E4F0', ink: '#2B2B2B' };

export function themePalette() { return PALETTE; }
export function themeById() { return THEME; }

// 描边参数（方案 C：四档实测最优）
const HALO_RATIO = 0.016;    // 白色扩张半径 = size * 1.6%
const HALO_BLUR = 2.5;       // 柔化 px
const HALO_ALPHA = 0.95;

// ctx.filter 能力检测：部分小游戏环境不支持，不支持时回落到无柔化版本（方案 B）
let _filterSupported = null;
function filterSupported(ctx) {
  if (_filterSupported !== null) return _filterSupported;
  try {
    if (!('filter' in ctx)) { _filterSupported = false; return false; }
    ctx.filter = 'blur(1px)';
    const ok = ctx.filter !== 'none' && ctx.filter !== '';
    ctx.filter = 'none';
    _filterSupported = ok;
  } catch (e) { _filterSupported = false; }
  return _filterSupported;
}

// 图形符号：共 16 种极简符号（索引 0..15），贴图未就绪时的回落绘制
export function drawSymbol(ctx, sym, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.10);
  const s = size, cx = x + s / 2, cy = y + s / 2;
  switch (((sym % 16) + 16) % 16) {
    case 0: ctx.beginPath(); ctx.arc(cx, cy, s * 0.26, 0, Math.PI * 2); ctx.stroke(); break;
    case 1: ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.28); ctx.lineTo(cx + s * 0.28, cy + s * 0.22); ctx.lineTo(cx - s * 0.28, cy + s * 0.22); ctx.closePath(); ctx.stroke(); break;
    case 2: ctx.strokeRect(cx - s * 0.22, cy - s * 0.22, s * 0.44, s * 0.44); break;
    case 3: ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.28); ctx.lineTo(cx + s * 0.28, cy); ctx.lineTo(cx, cy + s * 0.28); ctx.lineTo(cx - s * 0.28, cy); ctx.closePath(); ctx.stroke(); break;
    case 4: { const R = s * 0.3, r = s * 0.13; ctx.beginPath(); for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5; const rad = i % 2 ? r : R; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad); } ctx.closePath(); ctx.stroke(); break; }
    case 5: ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.26); ctx.lineTo(cx - s * 0.26, cy - s * 0.05); ctx.arc(cx - s * 0.13, cy - s * 0.13, s * 0.14, Math.PI, 0); ctx.arc(cx + s * 0.13, cy - s * 0.13, s * 0.14, Math.PI, 0); ctx.lineTo(cx, cy + s * 0.26); ctx.stroke(); break;
    case 6: ctx.beginPath(); ctx.arc(cx, cy, s * 0.26, Math.PI * 0.35, Math.PI * 1.65); ctx.stroke(); break;
    case 7: ctx.beginPath(); ctx.arc(cx, cy - s * 0.08, s * 0.2, Math.PI, 0); ctx.lineTo(cx, cy - s * 0.08); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.02); ctx.lineTo(cx - s * 0.18, cy - s * 0.12); ctx.stroke(); break;
    case 8: ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.26); ctx.lineTo(cx, cy + s * 0.26); ctx.moveTo(cx - s * 0.2, cy - s * 0.06); ctx.lineTo(cx + s * 0.2, cy - s * 0.06); ctx.stroke(); break;
    case 9: ctx.beginPath(); ctx.arc(cx, cy, s * 0.24, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, s * 0.1, 0, Math.PI * 2); ctx.fill(); break;
    case 10: { ctx.beginPath(); for (let i = 0; i < 6; i++) { const ang = i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(ang) * s * 0.26, cy + Math.sin(ang) * s * 0.26); } ctx.closePath(); ctx.stroke(); break; }
    case 11: ctx.beginPath(); ctx.moveTo(cx - s * 0.26, cy + s * 0.1); ctx.quadraticCurveTo(cx - s * 0.1, cy - s * 0.2, cx, cy); ctx.quadraticCurveTo(cx + s * 0.1, cy + s * 0.2, cx + s * 0.26, cy - s * 0.1); ctx.stroke(); break;
    case 12: ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(cx - s * 0.26, cy + i * s * 0.16); ctx.lineTo(cx + s * 0.26, cy + i * s * 0.16); } ctx.stroke(); break;
    case 13: ctx.beginPath(); ctx.moveTo(cx - s * 0.28, cy - s * 0.22); ctx.lineTo(cx + s * 0.28, cy - s * 0.22); ctx.lineTo(cx, cy + s * 0.26); ctx.closePath(); ctx.stroke(); break;
    case 14: ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.26); ctx.lineTo(cx, cy - s * 0.04); ctx.moveTo(cx, cy - s * 0.04); ctx.lineTo(cx - s * 0.24, cy - s * 0.24); ctx.moveTo(cx, cy - s * 0.04); ctx.lineTo(cx + s * 0.24, cy - s * 0.24); ctx.stroke(); break;
    case 15: ctx.beginPath(); ctx.arc(cx - s * 0.12, cy, s * 0.18, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + s * 0.12, cy, s * 0.18, 0, Math.PI * 2); ctx.stroke(); break;
  }
  ctx.restore();
}

// 单枚滑块：圆角矩形 + 符号。贴图优先，未就绪回落几何符号。
export function drawPieceIcon(ctx, x, y, w, h, themeId, kind, index) {
  const pal = PALETTE;
  const fill = kind === 'v' ? pal.v : kind === 'h' ? pal.h : pal.s;
  const r = Math.min(w, h) * 0.16;
  roundRect(ctx, x + 2, y + 2, w - 4, h - 4, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.stroke();
  // 符号颜色：深色底用浅符号，浅色底用深符号（仅回落路径需要）
  const light = (kind === 's');
  const symColor = light ? pal.ink : 'rgba(255,255,255,0.92)';
  if (drawPieceSprite(ctx, x, y, w, h, themeId, index)) return;
  drawSymbol(ctx, index, x + w * 0.18, y + h * 0.18, Math.min(w, h) * 0.64, symColor);
}

/**
 * 贴图层：白色扩张轮廓 + 柔化（方案 C，四档实测最优）。
 *
 * 青花瓷图标以白釉为主，若直接贴到深蓝底块上会「陷」进去（实测对比度不足）。
 * 解法：把贴图的白化副本多方向偏移铺一圈，形成实体白边，再叠原图。
 * 实测该方案在深蓝底上锐度最强，且优于 shadowBlur（后者光晕散、轮廓感被削弱）。
 * 命中已预载素材返回 true；否则返回 false（调用方回落几何符号）。
 */
function drawPieceSprite(ctx, x, y, w, h, themeId, index) {
  const img = getPieceImageSafe(themeId, index);
  if (!img || !img.complete || !img.naturalWidth) return false;
  const s = Math.min(w, h) * 0.92;
  const cx = x + w / 2, cy = y + h / 2;
  try {
    const halo = getHaloCanvas(themeId, index, s);
    ctx.save();
    if (halo) {
      ctx.globalAlpha = HALO_ALPHA;
      const canBlur = filterSupported(ctx);
      if (canBlur) ctx.filter = `blur(${HALO_BLUR}px)`;
      const d = Math.max(1, Math.round(s * HALO_RATIO));
      for (let dx = -d; dx <= d; dx++) {
        for (let dy = -d; dy <= d; dy++) {
          if (dx * dx + dy * dy > d * d) continue;
          ctx.drawImage(halo, cx - s / 2 + dx, cy - s / 2 + dy, s, s);
        }
      }
      if (canBlur) ctx.filter = 'none';
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(img, cx - s / 2, cy - s / 2, s, s);
    ctx.restore();
    return true;
  } catch (e) {
    try { ctx.restore(); } catch (e2) {}
    return false; // 绘制异常也不影响游戏
  }
}

// 惰性拿 assets 模块（core/Node 环境无 Image 时安全降级为 null）
let _assets = null;
function getPieceImageSafe(themeId, index) {
  if (_assets === null) {
    try { _assets = getPieceImage; } catch (e) { _assets = false; }
  }
  if (!_assets) return null;
  try { return _assets(themeId, index); } catch (e) { return null; }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
