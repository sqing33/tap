// tools/gen-levels.mjs —— 关卡生成器（v3：密盘难度曲线 + 内存护栏）
//
// 方法：从「终局」（无竖将、非竖将已落位）出发做「逐格逆向移动」BFS，
//       所有「恰有 2 枚竖将」的可达态按定义都可解；再对候选跑正向滑动 BFS 求精确 par；
//       最后按 par 分位采样，得到由易到难的关卡序列。
//
// v3 关键修复（上一版会吃满内存拖垮整机）：
//   1) 堆上限护栏：heapUsed 超过预算立即优雅停止并落盘已完成部分，绝不继续膨胀；
//   2) 前沿封顶：逆向 BFS 每层最多保留 frontierCap 个状态（截断），避免指数膨胀；
//   3) 单目标状态上限 perGoalStates、全局池上限 poolCap；
//   4) 指纹只算一次并复用；不要在热路径里对每个后继做 O(n) 的 filter；
//   5) 求解阶段对候选抽样（solveCap），且 solve() 自带 maxStates 上限；
//   6) 建议以 `--max-old-space-size=1024` 运行，配合护栏，峰值远低于上一版。
//
// 用法：
//   node --max-old-space-size=1024 tools/gen-levels.mjs                     # 生成全部三个 tier
//   node --max-old-space-size=1024 tools/gen-levels.mjs --tier=multi --out=/tmp/lv_multi.json
//   node --max-old-space-size=1024 tools/gen-levels.mjs --heap=800          # 自定义堆预算(MB)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeRng } from '../src/core/rng.js';
import { buildGrid, cloneLayout, layoutSignature, DIRS } from '../src/core/board.js';
import { solve } from '../src/core/solver.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---------------- 内存护栏 ----------------
const MB = 1024 * 1024;
function heapUsedMB() { return process.memoryUsage().heapUsed / MB; }
let HEAP_LIMIT_MB = 900;
function overBudget() { return heapUsedMB() > HEAP_LIMIT_MB; }
function maybeGC() { if (typeof global.gc === 'function') { try { global.gc(); } catch (e) {} } }
function log(...a) { process.stderr.write(a.join(' ') + '\n'); }

// ---------------- 逆向移动原语 ----------------
let GID = 0; let MAXV = 2;

// 单格逆向移动（不分配全网格；就地检查边界）
function unitMoves(l) {
  const g = buildGrid(l);
  const out = [];
  for (const p of l.pieces) {
    for (const [d, { dc, dr }] of Object.entries(DIRS)) {
      const nr = p.row + dr, nc = p.col + dc;
      if (nc < 0 || nr < 0 || nc + p.w > l.cols || nr + p.h > l.rows) continue;
      let ok = true;
      if (dc > 0) { const cc = p.col + p.w; for (let i = 0; i < p.h; i++) if (g[p.row + i][cc] !== null) ok = false; }
      else if (dc < 0) { const cc = p.col - 1; for (let i = 0; i < p.h; i++) if (g[p.row + i][cc] !== null) ok = false; }
      else if (dr > 0) { const rr = p.row + p.h; for (let j = 0; j < p.w; j++) if (g[rr][p.col + j] !== null) ok = false; }
      else { const rr = p.row - 1; for (let j = 0; j < p.w; j++) if (g[rr][p.col + j] !== null) ok = false; }
      if (ok) out.push({ id: p.id, dir: d });
    }
  }
  const vcount = l.pieces.filter((p) => p.kind === 'v').length;
  if (vcount < MAXV) {
    const rr = l.rows - 2, cc = l.exit.col;
    if (g[rr][cc] === null && g[rr + 1][cc] === null) out.push({ id: '__in__', dir: 'in' });
  }
  return out;
}

function applyUnit(l, mv) {
  if (mv.dir === 'in') {
    const n = cloneLayout(l);
    n.pieces.push({ id: 'vIn' + (GID++), kind: 'v', w: 1, h: 2, col: l.exit.col, row: l.rows - 2 });
    return n;
  }
  const n = cloneLayout(l);
  const p = n.pieces.find((x) => x.id === mv.id);
  p.col += DIRS[mv.dir].dc; p.row += DIRS[mv.dir].dr;
  return n;
}

// ---------------- 终局随机摆放 ----------------
function place(t, rng) {
  const { cols, rows, pieces } = t;
  const l = { cols, rows, exit: { col: Math.floor(cols / 2), len: 2 }, blockedId: null, pieces: [] };
  const defs = [];
  for (let i = 0; i < pieces.v; i++) defs.push({ id: 'v' + (i + 1), kind: 'v', w: 1, h: 2 });
  for (let i = 0; i < pieces.h; i++) defs.push({ id: 'h' + (i + 1), kind: 'h', w: 2, h: 1 });
  for (let i = 0; i < pieces.s; i++) defs.push({ id: 's' + (i + 1), kind: 's', w: 1, h: 1 });
  for (const d of defs) {
    let ok = false;
    for (let t2 = 0; t2 < 800 && !ok; t2++) {
      const col = Math.floor(rng() * (cols - d.w + 1)), row = Math.floor(rng() * (rows - d.h + 1));
      const g = buildGrid(l); let good = true;
      for (let dr = 0; dr < d.h && good; dr++) for (let dc = 0; dc < d.w && good; dc++) if (g[row + dr][col + dc] !== null) good = false;
      if (good) { l.pieces.push({ ...d, col, row }); ok = true; }
    }
    if (!ok) return null;
  }
  return l;
}

// ---------------- 逆向 BFS（有界） ----------------
function reversePool(t, rng, opt) {
  MAXV = 2;
  const { goals, perGoalStates, frontierCap, poolCap, depth } = opt;
  const pool = new Map();        // 指纹 -> 布局（仅收「恰有 2 竖将」的态）
  let budgetHit = false;

  for (let gi = 0; gi < goals; gi++) {
    if (budgetHit || pool.size >= poolCap) break;
    const goal = place(t, rng); if (!goal) continue;
    const seen = new Set([layoutSignature(goal)]);
    let front = [goal];
    for (let d = 1; d <= depth; d++) {
      const nx = [];
      for (const st of front) {
        for (const mv of unitMoves(st)) {
          const ns = applyUnit(st, mv);
          const k = layoutSignature(ns);
          if (seen.has(k)) continue;
          seen.add(k);
          // 只在「恰有 2 竖将」时收进池；竖将计数只在必要时算
          if (ns.pieces.length >= 2 && countVertical(ns) === 2) {
            if (!pool.has(k)) pool.set(k, { layout: ns, depth: d });
          }
          if (nx.length < frontierCap) nx.push(ns);
        }
        if (nx.length >= frontierCap) break;
      }
      if (nx.length === 0 || seen.size > perGoalStates) break;
      front = nx;
      if ((d & 7) === 0 && overBudget()) { budgetHit = true; break; }
    }
    if (overBudget()) { budgetHit = true; break; }
  }
  return { pool: [...pool.values()], budgetHit };  // 元素为 { layout, depth }
}
function countVertical(l) { let n = 0; for (const p of l.pieces) if (p.kind === 'v') n++; return n; }

// ---------------- 单 tier 生成 ----------------
function buildTier(tier) {
  const rng = makeRng(tier.seed);
  const t0 = Date.now();
  const { pool, budgetHit } = reversePool(tier, rng, tier);
  log(`  [${tier.type}] reverse done: pool=${pool.length}${budgetHit ? ' (BUDGET STOP)' : ''} in ${Date.now() - t0}ms  heap=${heapUsedMB().toFixed(0)}MB`);
  if (pool.length === 0) return { picked: [], budgetHit };

  // parFromDepth：不求解，直接以逆向深度为 par。
  // 依据：逆向 BFS 的「逐格移动」序列反向即是一条合法的正向连续滑动解法，
  //       因此 par=深度 一定可达（solve().distance ≤ par），且省去 5×6 的昂贵搜索。
  if (tier.parFromDepth) {
    const arr = pool.map((x) => ({ layout: x.layout, par: Math.max(3, x.depth) }));
    arr.sort((a, b) => a.par - b.par);
    const seen = new Set(); const uniq = [];
    for (const a of arr) { const k = a.par + '|' + layoutSignature(a.layout); if (seen.has(k)) continue; seen.add(k); uniq.push(a); }
    log(`  [${tier.type}] parFromDepth: n=${uniq.length} parRange=${uniq[0]?.par}..${uniq[uniq.length - 1]?.par}`);
    const picked = [];
    for (let i = 0; i < tier.count; i++) {
      const q = tier.count === 1 ? 1 : tier.q0 + (1 - tier.q0) * Math.pow(i / (tier.count - 1), 0.8);
      picked.push(uniq[Math.min(uniq.length - 1, Math.round(q * (uniq.length - 1)))]);
    }
    return { picked: picked.map((pk) => ({ layout: cloneLayout(pk.layout), par: pk.par })), budgetHit };
  }

  // 求解 par（抽样）
  const step = Math.max(1, Math.floor(pool.length / (tier.solveCap || 3000)));
  const scored = [];
  let done = 0;
  for (let i = 0; i < pool.length; i += step) {
    const item = pool[i];               // { layout, depth }
    const r = solve(cloneLayout(item.layout), { maxStates: tier.solveMaxStates || 300000, maxDepth: 400 });
    const par = r.solved ? r.distance : Math.max(3, item.depth);  // 解不出→用逆向深度作上界(必可达)
    scored.push({ layout: item.layout, par });
    if (++done % 500 === 0) {
      maybeGC();
      log(`    [${tier.type}] solving ${done}/${Math.ceil(pool.length / step)}  heap=${heapUsedMB().toFixed(0)}MB`);
    }
    if (overBudget()) { log(`    [${tier.type}] heap budget hit while solving (${done} done)`); break; }
  }
  scored.sort((a, b) => a.par - b.par);
  const seen = new Set(); const uniq = [];
  for (const s of scored) { const k = s.par + '|' + layoutSignature(s.layout); if (seen.has(k)) continue; seen.add(k); uniq.push(s); }
  log(`  [${tier.type}] scored=${scored.length} uniq=${uniq.length} parRange=${uniq[0]?.par}..${uniq[uniq.length - 1]?.par}`);

  // 分位采样
  const picked = [];
  const N = tier.count;
  for (let i = 0; i < N; i++) {
    const q = N === 1 ? 1 : tier.q0 + (1 - tier.q0) * Math.pow(i / (N - 1), 0.8);
    let idx = Math.round(q * (uniq.length - 1));
    if (idx < 0) idx = 0;
    if (uniq.length === 0) break;
    picked.push(uniq[idx]);
  }
  return { picked: picked.map((pk) => ({ layout: cloneLayout(pk.layout), par: pk.par })), budgetHit };
}

// ---------------- tier 参数（每个都带内存上限） ----------------
const TIERS = [
  { type: 'classic',  cols: 3, rows: 4, pieces: { v: 2, h: 0, s: 7 }, count: 60, goals: 120, perGoalStates: 12000, frontierCap: 3000, poolCap: 40000, depth: 120, seed: 11, q0: 0.30, solveCap: 2500, solveMaxStates: 200000 },
  { type: 'vertical', cols: 4, rows: 5, pieces: { v: 2, h: 4, s: 7 }, count: 40, goals: 90,  perGoalStates: 30000, frontierCap: 6000, poolCap: 50000, depth: 140, seed: 22, q0: 0.28, solveCap: 3500, solveMaxStates: 300000 },
  { type: 'multi',    cols: 5, rows: 6, pieces: { v: 2, h: 8, s: 6 }, count: 20, goals: 12, perGoalStates: 4000, frontierCap: 1200, poolCap: 6000, depth: 60, seed: 34, q0: 0.40, solveCap: 150, solveMaxStates: 35000 },
];

// ---------------- CLI ----------------
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const ONLY = args.tier || null;
const OUT = args.out || path.join(__dirname, '..', 'levels.json');
if (args.heap) HEAP_LIMIT_MB = Number(args.heap) || HEAP_LIMIT_MB;

const levels = [];
let id = 1;
const summary = {};
for (const tier of TIERS) {
  if (ONLY && tier.type !== ONLY) { id += tier.count; continue; }
  const { picked, budgetHit } = buildTier(tier);
  summary[tier.type] = { got: picked.length, want: tier.count, budgetHit };
  if (picked.length < tier.count) log(`  [${tier.type}] WARN: 只生成 ${picked.length}/${tier.count} 关（内存/状态受限）`);
  for (const pk of picked) {
    const layout = pk.layout;
    levels.push({
      id: id++, type: tier.type, cols: layout.cols, rows: layout.rows, exit: layout.exit,
      par: pk.par, blocked: null,
      pieces: layout.pieces.map((p) => ({ id: p.id, kind: p.kind, w: p.w, h: p.h, col: p.col, row: p.row })),
      hintSeq: null,
    });
  }
  // 每完成一个 tier 立即落盘（增量），即使后续 tier 超时也能保住已得结果
  fs.writeFileSync(OUT, JSON.stringify(levels, null, 2));
  log(`  [${tier.type}] flushed ${levels.length} levels -> ${OUT}`);
  maybeGC();
}

if (!ONLY) {
  let multiSeen = 0;
  for (const lv of levels) { if (lv.type === 'multi') { multiSeen++; if (multiSeen % 3 === 0) { const h = lv.pieces.find((p) => p.kind === 'h'); if (h) lv.blocked = h.id; } } }
  for (let i = levels.length - 10; i < levels.length; i++) levels[i].timeLimitSec = 180;
}

fs.writeFileSync(OUT, JSON.stringify(levels, null, 2));
// 同步烘焙运行时数据文件：游戏实际 import 的是 src/levels-data.js，
// 只更新 levels.json 不够（否则线上仍是旧关卡——这正是"关卡没变难"的根因）。
if (!ONLY) {
  const DATA = path.join(__dirname, '..', 'src', 'levels-data.js');
  const HDR = '// src/levels-data.js —— 关卡数据（生成产物，ESM 形式，便于小游戏包内 import，无需运行时 fetch）\n';
  fs.writeFileSync(DATA, HDR + 'export default ' + JSON.stringify(levels) + ';\n');
  log(`baked ${DATA}`);
}
log('');
log(`wrote ${OUT}: ${levels.length} levels  types=${JSON.stringify(levels.reduce((a, l) => (a[l.type] = (a[l.type] || 0) + 1, a), {}))}`);
if (levels.length) log(`par: min=${Math.min(...levels.map((l) => l.par))} max=${Math.max(...levels.map((l) => l.par))}`);
log(`summary: ${JSON.stringify(summary)}  peakHeap=${heapUsedMB().toFixed(0)}MB`);
if (levels.length) log(`pars: ${levels.map((l) => l.par).join(' ')}`);
