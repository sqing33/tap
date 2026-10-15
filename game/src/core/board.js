// core/board.js —— 盘面模型（纯逻辑，唯一被单元测试覆盖的核心模块）
// 规则依据：《方寸谜阵》方案 §2.2 / §5.1
// 棋子类型：v 竖将 1x2 / h 横将 2x1 / s 单格兵 1x1
// 出口「阵眼」位于底边中央，宽 1 列、高 2 行；竖将滑到阵眼列最底两格即可继续向下出阵。

export const DIRS = {
  up:    { dc: 0, dr: -1 },
  down:  { dc: 0, dr: 1 },
  left:  { dc: -1, dr: 0 },
  right: { dc: 1, dr: 0 },
};

// 用「布局签名」深拷贝一份盘面（棋子数组 + 尺寸元信息）
export function cloneLayout(layout) {
  return {
    cols: layout.cols,
    rows: layout.rows,
    exit: { col: layout.exit.col, len: layout.exit.len },
    blockedId: layout.blockedId ?? null,
    pieces: layout.pieces.map((p) => ({ ...p })),
  };
}

// 占位网格：grid[r][c] = pieceId | null
export function buildGrid(layout) {
  const grid = Array.from({ length: layout.rows }, () => new Array(layout.cols).fill(null));
  for (const p of layout.pieces) {
    for (let dr = 0; dr < p.h; dr++) {
      for (let dc = 0; dc < p.w; dc++) {
        const r = p.row + dr;
        const c = p.col + dc;
        if (r < 0 || c < 0 || r >= layout.rows || c >= layout.cols) {
          throw new Error(`棋子 ${p.id} 越界`);
        }
        if (grid[r][c] !== null) throw new Error(`棋子 ${p.id} 与 ${grid[r][c]} 重叠于 (${r},${c})`);
        grid[r][c] = p.id;
      }
    }
  }
  return grid;
}

// 盘面合法性：尺寸、越界、重叠、出口列
export function validateLayout(layout) {
  if (!(layout.cols > 0 && layout.rows > 0)) throw new Error('盘面尺寸非法');
  if (layout.exit.col < 0 || layout.exit.col >= layout.cols) throw new Error('阵眼列越界');
  if (layout.exit.len !== 2) throw new Error('阵眼高度必须为 2');
  if (layout.rows - layout.exit.len < 0) throw new Error('阵眼高度超过盘面高度');
  buildGrid(layout); // 触发越界/重叠校验
  return true;
}

// 一枚棋子能否向某方向滑动，返回可达距离（格）。规则：连续滑到被挡/越界为止。
export function slideDistance(layout, grid, pieceId, dir) {
  const p = layout.pieces.find((x) => x.id === pieceId);
  if (!p) return 0;
  const { dc, dr } = DIRS[dir];
  let dist = 0;
  for (;;) {
    const ncol = p.col + dc * (dist + 1);
    const nrow = p.row + dr * (dist + 1);
    if (ncol < 0 || nrow < 0 || ncol + p.w > layout.cols || nrow + p.h > layout.rows) break;
    // 检查新进入的那一条边带上的所有格
    let blocked = false;
    for (let i = 0; i < (dc !== 0 ? p.h : p.w); i++) {
      const rr = dc !== 0 ? nrow + i : nrow + (dr > 0 ? p.h - 1 : 0);
      const cc = dc !== 0 ? ncol + (dc > 0 ? p.w - 1 : 0) : ncol + i;
      const occ = grid[rr][cc];
      if (occ !== null && occ !== pieceId) blocked = true;
    }
    if (blocked) break;
    dist++;
  }
  return dist;
}

export function canMove(layout, grid, pieceId, dir) {
  return slideDistance(layout, grid, pieceId, dir) > 0;
}

// 出口判定：某枚竖将是否正处于「可出阵」位置
// 条件：kind=v，位于阵眼列，底边对齐盘面底行（即占据 row=rows-2, col=exit.col）
export function canExit(layout, pieceId) {
  const p = layout.pieces.find((x) => x.id === pieceId);
  if (!p || p.kind !== 'v') return false;
  return p.col === layout.exit.col && p.row === layout.rows - 2;
}

// 可「出阵」的竖将 id：位于阵眼列且底部对齐盘面底行（此时可向下滑出棋盘）
export function exitMovePiece(layout) {
  for (const p of layout.pieces) {
    if (p.kind === 'v' && p.col === layout.exit.col && p.row === layout.rows - 2) return p.id;
  }
  return null;
}

// 执行一次滑动（dir 取 up/down/left/right）或出阵（dir='out'），返回 {ok, steps, exitedId, dir}
export function applySlide(layout, pieceId, dir) {
  if (dir === 'out') {
    if (exitMovePiece(layout) !== pieceId) return { ok: false, layout, steps: 0, exitedId: null, dir };
    layout.pieces = layout.pieces.filter((x) => x.id !== pieceId);
    return { ok: true, layout, steps: 1, exitedId: pieceId, dir };
  }
  const grid = buildGrid(layout);
  const dist = slideDistance(layout, grid, pieceId, dir);
  if (dist <= 0) return { ok: false, layout, steps: 0, exitedId: null, dir };
  const p = layout.pieces.find((x) => x.id === pieceId);
  const { dc, dr } = DIRS[dir];
  p.col += dc * dist;
  p.row += dr * dist;
  return { ok: true, layout, steps: 1, exitedId: null, dir };
}

// 枚举某盘面的全部合法移动（含出阵），供求解器使用
export function legalMoves(layout) {
  const grid = buildGrid(layout);
  const moves = [];
  for (const p of layout.pieces) {
    if (p.id === layout.blockedId) continue; // 封印将不可移动
    for (const d of Object.keys(DIRS)) {
      if (slideDistance(layout, grid, p.id, d) > 0) moves.push({ pieceId: p.id, dir: d });
    }
  }
  const ex = exitMovePiece(layout);
  if (ex && ex !== layout.blockedId) moves.push({ pieceId: ex, dir: 'out' });
  return moves;
}

// 通关判定：两枚竖将全部出阵
export function isCleared(layout) {
  const verticals = layout.pieces.filter((p) => p.kind === 'v');
  return verticals.length === 0;
}

// 剩余竖将数
export function verticalsLeft(layout) {
  return layout.pieces.filter((p) => p.kind === 'v').length;
}

// 布局签名（用于状态去重）：同类滑块互换视为同一状态
export function layoutSignature(layout) {
  const parts = layout.pieces
    .map((p) => `${p.kind}:${p.w}x${p.h}:${p.col},${p.row}`)
    .sort();
  const exited = layout.exitedVerticals ? `|E${layout.exitedVerticals}` : '';
  return parts.join(';') + exited;
}

// 是否存在至少一个合法滑动
export function hasAnyLegalMove(layout) {
  const grid = buildGrid(layout);
  for (const p of layout.pieces) {
    for (const d of Object.keys(DIRS)) {
      if (slideDistance(layout, grid, p.id, d) > 0) return true;
    }
  }
  return false;
}
