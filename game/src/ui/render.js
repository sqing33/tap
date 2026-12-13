// ui/render.js —— 棋盘与 HUD 的绘制（Canvas 2D，单画布）
import { drawPieceIcon, roundRect, themePalette } from './theme.js';
import { getBackgroundImage } from './assets.js';

export const COLORS = {
  paper: '#F5F1E8',
  ink: '#2B2B2B',
  accent: '#C0392B',
  soft: '#EDE6D6',
  boardBg: '#E7DFCD',
  boardLine: 'rgba(43,43,43,0.10)',
  gold: '#E2B33C',
  muted: '#8A8378',
};

// 棋盘蒙版（实测四档最优：压住背景杂乱纹理，又保留冰裂底色；0.92 会「过于死白，丧失氛围」）
const BOARD_MASK = 'rgba(240,237,228,0.65)';
const BOARD_INNER_GLOW = 'rgba(255,255,255,0.35)';

/**
 * 场景背景：优先绘制主题背景图（cover 铺满逻辑画布），失败/未就绪回落纯色。
 * 背景图经过实测筛选（青瓷冰裂纹：中央区域亮度标准差仅 2，不干扰棋盘）。
 */
export function drawBackground(ctx, themeId, w, h) {
  const img = getBackgroundImage(themeId);
  if (img) {
    try {
      // cover：等比缩放铺满并居中裁切
      const ir = img.naturalWidth / img.naturalHeight;
      const tr = w / h;
      let dw, dh, dx, dy;
      if (ir > tr) { dh = h; dw = h * ir; dx = (w - dw) / 2; dy = 0; }
      else { dw = w; dh = w / ir; dx = 0; dy = (h - dh) / 2; }
      ctx.drawImage(img, dx, dy, dw, dh);
      return true;
    } catch (e) { /* 回落纯色 */ }
  }
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, w, h);
  return false;
}

export function computeBoardRect(layout, area) {
  const pad = area.pad ?? 16;
  const availW = area.w - pad * 2;
  const availH = area.h - pad * 2;
  const cell = Math.floor(Math.min(availW / layout.cols, availH / layout.rows));
  const bw = cell * layout.cols;
  const bh = cell * layout.rows;
  const x = area.x + Math.floor((area.w - bw) / 2);
  const y = area.y + Math.floor((area.h - bh) / 2);
  return { x, y, cell, bw, bh, cols: layout.cols, rows: layout.rows };
}

export function drawBoard(ctx, layout, rect, { themeId = 'porcelain', hint = null, selectedId = null, blockedPulse = 0 } = {}) {
  const { x, y, cell, bw, bh } = rect;
  // 棋盘底：半透明蒙版 + 极淡内发光（不加生硬描边，保持青瓷温润感）。
  // 蒙版让背景纹理不干扰棋子；纯色回落用于背景图未就绪时。
  roundRect(ctx, x - 6, y - 6, bw + 12, bh + 12, 14);
  ctx.fillStyle = BOARD_MASK; ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = BOARD_INNER_GLOW; ctx.lineWidth = 3;
  roundRect(ctx, x - 4, y - 4, bw + 8, bh + 8, 13); ctx.stroke();
  ctx.restore();
  // 格线
  ctx.strokeStyle = COLORS.boardLine; ctx.lineWidth = 1;
  for (let c = 0; c <= layout.cols; c++) { ctx.beginPath(); ctx.moveTo(x + c * cell, y); ctx.lineTo(x + c * cell, y + bh); ctx.stroke(); }
  for (let r = 0; r <= layout.rows; r++) { ctx.beginPath(); ctx.moveTo(x, y + r * cell); ctx.lineTo(x + bw, y + r * cell); ctx.stroke(); }

  // 阵眼（出口）：底边中央，宽 1 列、高 2 行
  const ex = x + layout.exit.col * cell;
  const ey = y + (layout.rows - 2) * cell;
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = COLORS.accent; ctx.lineWidth = 3;
  roundRect(ctx, ex + 3, ey + 3, cell - 6, cell * 2 - 6, 8); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = COLORS.accent;
  ctx.font = `${Math.floor(cell * 0.26)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('阵眼', ex + cell / 2, ey + cell);

  // 滑块
  for (const p of layout.pieces) {
    const px = x + p.col * cell;
    const py = y + p.row * cell;
    const pw = p.w * cell;
    const ph = p.h * cell;
    const symIndex = symbolIndexFor(layout, p);
    drawPieceIcon(ctx, px + 2, py + 2, pw - 4, ph - 4, themeId, p.kind, symIndex);
    // 封印标记
    if (layout.blockedId === p.id) {
      ctx.save();
      ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px + 6, py + 6); ctx.lineTo(px + pw - 6, py + ph - 6); ctx.moveTo(px + pw - 6, py + 6); ctx.lineTo(px + 6, py + ph - 6); ctx.stroke();
      ctx.restore();
    }
    // 选中
    if (selectedId === p.id) {
      ctx.save(); ctx.strokeStyle = COLORS.accent; ctx.lineWidth = 3;
      roundRect(ctx, px + 2, py + 2, pw - 4, ph - 4, 10); ctx.stroke(); ctx.restore();
    }
  }

  // 提示：描边 + 箭头方向
  if (hint) {
    const p = layout.pieces.find((q) => q.id === hint.pieceId);
    if (p) {
      const px = x + p.col * cell, py = y + p.row * cell, pw = p.w * cell, ph = p.h * cell;
      const t = 0.5 + 0.5 * Math.sin(blockedPulse * 0.008);
      ctx.save();
      ctx.strokeStyle = `rgba(192,57,43,${0.5 + 0.5 * t})`; ctx.lineWidth = 4;
      roundRect(ctx, px + 2, py + 2, pw - 4, ph - 4, 10); ctx.stroke();
      drawArrow(ctx, px + pw / 2, py + ph / 2, hint.dir, cell * 0.5);
      ctx.restore();
    }
  }
  // 可出阵提示：脉冲高亮 + 一枚持续跳动的向下箭头（告诉玩家「向下滑」）
  const exitP = layout.pieces.find((p) => p.kind === 'v' && p.col === layout.exit.col && p.row === layout.rows - 2);
  if (exitP && !hint) {
    const px = x + exitP.col * cell, py = y + exitP.row * cell;
    ctx.save();
    ctx.fillStyle = COLORS.accent; ctx.globalAlpha = 0.22 + 0.22 * Math.abs(Math.sin(blockedPulse * 0.004));
    roundRect(ctx, px + 2, py + 2, cell - 4, cell * 2 - 4, 10); ctx.fill();
    ctx.restore();
    // 向下箭头（画在滑块下方、阵眼底部，随呼吸节奏上下跳动）
    const bob = Math.sin(blockedPulse * 0.006) * (cell * 0.06);
    const ax = px + cell / 2, ay = y + layout.rows * cell - cell * 0.35 + bob;
    ctx.save();
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.moveTo(ax, ay + cell * 0.30);
    ctx.lineTo(ax - cell * 0.26, ay - cell * 0.10);
    ctx.lineTo(ax - cell * 0.10, ay - cell * 0.10);
    ctx.lineTo(ax - cell * 0.10, ay - cell * 0.34);
    ctx.lineTo(ax + cell * 0.10, ay - cell * 0.34);
    ctx.lineTo(ax + cell * 0.10, ay - cell * 0.10);
    ctx.lineTo(ax + cell * 0.26, ay - cell * 0.10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function symbolIndexFor(layout, p) {
  // 优先用关卡数据里烘焙好的「稳定唯一符号」p.sym：
  //   * 出阵不会让其余棋子换图标（不依赖数组下标）；
  //   * 同一关内枚枚不同，避免重复图案造成「可配对/可消除」的误导。
  if (Number.isInteger(p.sym)) return p.sym;
  // 兜底（旧数据/临时盘面）：按 id 的稳定哈希取符号，仍不随出阵变化
  let h = 5381;
  for (let i = 0; i < p.id.length; i++) h = ((h * 33) ^ p.id.charCodeAt(i)) >>> 0;
  return h % 16;
}

function drawArrow(ctx, cx, cy, dir, len) {
  const a = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0, out: Math.PI / 2 }[dir] ?? 0;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(a);
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.lineTo(-len * 0.2, -len * 0.35);
  ctx.lineTo(-len * 0.2, -len * 0.12);
  ctx.lineTo(-len * 0.5, -len * 0.12);
  ctx.lineTo(-len * 0.5, len * 0.12);
  ctx.lineTo(-len * 0.2, len * 0.12);
  ctx.lineTo(-len * 0.2, len * 0.35);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// 通用按钮绘制（返回其矩形用于命中测试）
export function drawButton(ctx, x, y, w, h, label, { bg = COLORS.soft, fg = COLORS.ink, radius = 10, adBadge = false, disabled = false, fontSize = null } = {}) {
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = disabled ? '#D9D3C6' : bg; ctx.fill();
  ctx.strokeStyle = 'rgba(43,43,43,0.15)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = disabled ? '#A9A296' : fg;
  const fs = fontSize || Math.floor(h * 0.40);
  ctx.font = `${fs}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (adBadge) {
    const bw = Math.floor(h * 0.62), bh = Math.floor(h * 0.42);
    roundRect(ctx, x + w - bw - 3, y + 3, bw, bh, 4);
    ctx.fillStyle = 'rgba(192,57,43,0.92)'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `${Math.floor(bh * 0.7)}px sans-serif`;
    ctx.fillText('广告', x + w - bw / 2 - 3, y + 3 + bh / 2 + 1);
  }
  return { x, y, w, h };
}

export function hit(rect, px, py) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export function text(ctx, str, x, y, { size = 20, color = COLORS.ink, align = 'left', baseline = 'middle', bold = false, maxWidth = null } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = baseline;
  if (maxWidth) ctx.fillText(str, x, y, maxWidth); else ctx.fillText(str, x, y);
}
