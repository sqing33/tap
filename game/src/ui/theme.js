// src/ui/theme.js —— 12 套主题的程序化绘制（对应方案 §6.2 的 168 枚滑块图标）
// 不打包位图：每枚图标按主题色 + 图形符号离屏绘制一次并缓存（对应方案「程序化绘制为主」）。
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
  zodiac:     { v: '#C0392B', h: '#E08A7A', s: '#F2C9BF', ink: '#2B2B2B' },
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
  drawSymbol(ctx, index, x + w * 0.18, y + h * 0.18, Math.min(w, h) * 0.64, light ? pal.ink : 'rgba(255,255,255,0.92)');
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
