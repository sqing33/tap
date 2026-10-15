// core/solver.js —— BFS 最优解求解器（纯函数，无 tap.* 依赖，可整体搬进 Worker）
//
// 去重：同类滑块互换视为同一状态（见 board.layoutSignature）。
//
// 内存优化（v2）：不再把「每个状态的完整 layout 对象 + parent 引用链」存进队列
// （那样每个节点 ~1-2KB，40 万状态就吃掉 1GB+，5×6 盘面直接 OOM 拖垮整机）。
// 改为：
//   * 状态用定长 Uint8Array 紧凑编码（每枚棋子 [col,row]，已出阵记 0xFF）；
//   * 父指针用整型下标（parent / movePiece / moveDir / depth 四条平行数组）；
//   * 指纹只在入队时算一次用于去重。
// 同样 40 万状态，内存从 ~1GB 降到几十 MB。

import { cloneLayout, layoutSignature, isCleared, applySlide, legalMoves } from './board.js';

const EX = 0xff; // 已出阵棋子的坐标哨兵

// 从给定盘面做 BFS，返回 { solved, distance, solution:[{pieceId,dir,kind}], states, capped }
export function solve(layout, { maxStates = 600000, maxDepth = 400 } = {}) {
  const start = cloneLayout(layout);
  if (isCleared(start)) return { solved: true, distance: 0, solution: [], states: 1, capped: false };

  const N = start.pieces.length;
  const dims = start.pieces.map((p) => ({ id: p.id, kind: p.kind, w: p.w, h: p.h }));
  const idxOf = new Map(dims.map((d, i) => [d.id, i]));
  const nV = dims.reduce((a, d) => a + (d.kind === 'v' ? 1 : 0), 0);

  // ---- 紧凑状态编码 ----
  function encode(l) {
    const s = new Uint8Array(2 * N).fill(EX);
    for (const p of l.pieces) {
      const i = idxOf.get(p.id);
      s[2 * i] = p.col; s[2 * i + 1] = p.row;
    }
    return s;
  }
  function decode(s) {
    const pieces = [];
    for (let i = 0; i < N; i++) {
      const c = s[2 * i], r = s[2 * i + 1];
      if (c === EX) continue;
      pieces.push({ id: dims[i].id, kind: dims[i].kind, w: dims[i].w, h: dims[i].h, col: c, row: r });
    }
    return { cols: start.cols, rows: start.rows, exit: { col: start.exit.col, len: start.exit.len }, blockedId: start.blockedId ?? null, pieces };
  }
  function keyOf(s, exited) {
    const parts = [];
    for (let i = 0; i < N; i++) {
      const c = s[2 * i], r = s[2 * i + 1];
      if (c === EX) continue;
      parts.push(`${dims[i].kind}:${dims[i].w}x${dims[i].h}:${c},${r}`);
    }
    parts.sort();
    return parts.join(';') + '|E' + exited;
  }
  const exitedCount = (s) => { let n = 0; for (let i = 0; i < N; i++) if (s[2 * i] === EX) n++; return n; };

  const startState = encode(start);
  const states = [startState];
  const parent = [-1], moveP = [-1], moveD = [null], depth = [0];
  const seen = new Set([keyOf(startState, 0)]);

  let head = 0, count = 0, capped = false;
  while (head < states.length) {
    const si = states[head], d = depth[head];
    head++; count++;
    if (count > maxStates) { capped = true; break; }

    const cur = decode(si);
    for (const mv of legalMoves(cur)) {
      const next = cloneLayout(cur);
      const r = applySlide(next, mv.pieceId, mv.dir);
      if (!r.ok) continue;
      const cs = encode(next);
      const ex = exitedCount(cs);
      const k = keyOf(cs, ex);
      if (seen.has(k)) continue;
      seen.add(k);
      const ci = states.length;
      states.push(cs); parent.push(head - 1);
      moveP.push(idxOf.get(mv.pieceId)); moveD.push(mv.dir); depth.push(d + 1);

      if (ex === nV) {
        const solution = [];
        let c = ci;
        while (c > 0) { solution.push({ pieceId: dims[moveP[c]].id, dir: moveD[c], kind: dims[moveP[c]].kind }); c = parent[c]; }
        solution.reverse();
        return { solved: true, distance: depth[ci], solution, states: count, capped: false };
      }
      if (d + 1 >= maxDepth) continue;
    }
  }
  return { solved: false, distance: Infinity, solution: null, states: count, capped };
}

// 从当前盘面求「最优下一步」（供提示广告使用）
export function nextHint(layout) {
  const r = solve(layout, { maxStates: 1200000, maxDepth: 400 });
  if (!r.solved || r.solution.length === 0) return null;
  return r.solution[0];
}
