// src/ui/theme.js —— 12 套主题绘制（对应方案 §6.2 的 168 枚滑块图标）
//
// 绘制优先级（零风险渐进接入）：
//   ① 若 assets/themes/<theme>/<sym>.webp 已预载 → 用贴图绘制符号本体；
//   ② 否则 → 回落到本文件的程序化几何符号（**永不白屏**）。
//   底块始终由代码绘制：颜色深浅 = 棋子类型（竖将/横将/单格兵），属玩法信息，不能交给素材。
// 不打包位图：每枚图标按主题色 + 图形符号离屏绘制一次并缓存（对应方案「程序化绘制为主」）。
import { getPieceImage } from './assets.js';

export const THEMES = [
  { id: 'classic',    name: '经典原木', unlock: { type: 'default' } },
  { id: 'zodiac',     name: '十二生肖', unlock: { type: 'level', level: 6 } },
  { id: 'food',       name: '食材',     unlock: { type: 'level', level: 24 } },
  { id: 'traffic',    name: '交通符号', unlock: { type: 'level', level: 48 } },
  { id: 'solar',      name: '节气',     unlock: { type: 'level', level: 60 } },
  { id: 'tea',        name: '茶器',     unlock: { type: 'level', level: 72 } },
  { id: 'music',      name: '乐器',     unlock: { type: 'level', level: 84 } },
  { id: 'stationery', name: '文房',     unlock: { type: 'level', level: 96 } },
  { id: 'lattice',    name: '窗棂纹样', unlock: { type: 'level', level: 108 } },
  { id: 'stars',      name: '星象',     unlock: { type: 'level', level: 120 } },
  { id: 'myth',       name: '山海纹',   unlock: { type: 'daily', count: 30 } },
  { id: 'cloud',      name: '云纹',     unlock: { type: 'daily', count: 90 } },
];

const PALETTE = {
  classic:    { v: '#8B5A2B', h: '#B8895A', s: '#D9BD97', ink: '#2B2B2B' },
  zodiac:     { v: '#A8382C', h: '#D07A5A', s: '#F0CDB4', ink: '#2B2B2B' },
  food:       { v: '#D35400', h: '#E8A55C', s: '#F6D9B0', ink: '#2B2B2B' },
  traffic:    { v: '#1F6F8B', h: '#5FA8C0', s: '#B7D8E3', ink: '#0E2A34' },
  solar:      { v: '#2E7D5B', h: '#6BB08E', s: '#BCDDCB', ink: '#123A29' },
  tea:        { v: '#4E6E58', h: '#8AA890', s: '#CBDAC9', ink: '#22331F' },
  music:      { v: '#6C3483', h: '#9B77B5', s: '#D6C3E0', ink: '#2A1633' },
  stationery: { v: '#34495E', h: '#7089A1', s: '#C2CEDA', ink: '#16202B' },
  lattice:    { v: '#A04000', h: '#C97B39', s: '#E7C39A', ink: '#3A1A00' },
  stars:      { v: '#1A4E8A', h: '#5B8FC0', s: '#B9D0E6', ink: '#0B2138' },
  myth:       { v: '#7B241C', h: '#B05B50', s: '#E0B3AD', ink: '#34100C' },
  cloud:      { v: '#4A6FA5', h: '#8FA9CB', s: '#CFDCEC', ink: '#1B2C46' },
};

export function themePalette(themeId) { return PALETTE[themeId] || PALETTE.classic; }
export function themeById(id) { return THEMES.find((t) => t.id === id) || THEMES[0]; }

// 图形符号：共 16 种极简符号（索引 0..15），一关内可做到枚枚不重复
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

// 单枚滑块：圆角矩形 + 符号。pieceCtxIndex 决定符号
export function drawPieceIcon(ctx, x, y, w, h, themeId, kind, index) {
  const pal = themePalette(themeId);
  const fill = kind === 'v' ? pal.v : kind === 'h' ? pal.h : pal.s;
  const r = Math.min(w, h) * 0.16;
  roundRect(ctx, x + 2, y + 2, w - 4, h - 4, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.stroke();
  // 符号颜色：深色底用浅符号，浅色底用深符号
  const light = (kind === 's');
  const symColor = light ? pal.ink : 'rgba(255,255,255,0.92)';
  // ① 贴图优先（符号本体，透明底）；未就绪则 ② 回落程序化几何符号
  if (drawPieceSprite(ctx, x, y, w, h, themeId, index)) return;
  drawSymbol(ctx, index, x + w * 0.18, y + h * 0.18, Math.min(w, h) * 0.64, symColor);
}

// 贴图层：命中已预载素材则绘制，返回 true；否则 false（调用方回落）
function drawPieceSprite(ctx, x, y, w, h, themeId, index) {
  const img = getPieceImageSafe(themeId, index);
  if (!img || !img.complete || !img.naturalWidth) return false;
  // 符号本体在底块内的安全区。贴图本身已含留白，故放大到 0.92 视觉占比接近程序化符号。
  const s = Math.min(w, h) * 1.0;
  const cx = x + w / 2, cy = y + h / 2;
  try {
    // 贴图是深色立体图标，而底块色相随棋子类型变化（竖将深红 / 单格兵浅棕），
    // 对比度无法靠底色统一保证 → 统一叠一层浅色描边，保证任何底色上都清晰可辨。
    ctx.save();
    // 浅色 halo：贴图是深色立体图标，底块色随棋子类型变化，
    // 统一叠一层暖白描边，保证在深/浅底块上都清晰可辨。
    const halo = 'rgba(255, 250, 240, 0.92)';
    for (let pass = 0; pass < 3; pass++) {
      ctx.shadowColor = halo;
      ctx.shadowBlur = Math.max(3, s * (0.10 + pass * 0.05));
      ctx.drawImage(img, cx - s / 2, cy - s / 2, s, s);
    }
    ctx.restore();
    return true;
  } catch (e) {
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
