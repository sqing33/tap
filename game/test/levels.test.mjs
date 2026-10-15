// test/levels.test.mjs —— 120 关数据完整性：可解、par 精确、无重叠/越界、类型配比
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, assert, eq } from './harness.mjs';
import { validateLayout, buildGrid, hasAnyLegalMove, isCleared, cloneLayout } from '../src/core/board.js';
import { solve } from '../src/core/solver.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const levels = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'levels.json'), 'utf8'));

export function run() {
  test(`关卡总数为 120（实际 ${levels.length}）`, () => { eq(levels.length, 120); });
  test('关卡 id 连续 1..120', () => {
    for (let i = 0; i < levels.length; i++) eq(levels[i].id, i + 1, `第 ${i} 项 id`);
  });
  test('类型配比：classic/vertical/multi = 60/40/20', () => {
    const c = levels.reduce((a, l) => (a[l.type] = (a[l.type] || 0) + 1, a), {});
    eq(c.classic, 60); eq(c.vertical, 40); eq(c.multi, 20);
  });
  test('每关盘面合法（无重叠/越界/阵眼合法）', () => {
    for (const lv of levels) validateLayout(lv);
  });
  test('每关恰有 2 枚竖将', () => {
    for (const lv of levels) eq(lv.pieces.filter((p) => p.kind === 'v').length, 2, `关卡 ${lv.id}`);
  });
  test('每关至少存在一个合法滑动', () => {
    for (const lv of levels) assert(hasAnyLegalMove(lv), `关卡 ${lv.id} 无合法移动`);
  });
  test('每关初始未处于通关态', () => {
    for (const lv of levels) assert(!isCleared(lv), `关卡 ${lv.id} 初始即通关`);
  });
  test('每关可解且 par 为精确最优步数（BFS 复算）', () => {
    for (const lv of levels) {
      const r = solve(cloneLayout(lv), { maxStates: 1200000, maxDepth: 400 });
      assert(r.solved, `关卡 ${lv.id} 不可解`);
      eq(r.distance, lv.par, `关卡 ${lv.id} par 不一致`);
    }
  });
  test('难度曲线：每个 tier 内 par 非递减（同盘型内逐渐变难）', () => {
    for (const t of ['classic', 'vertical', 'multi']) {
      const seg = levels.filter((l) => l.type === t).map((l) => l.par);
      for (let i = 1; i < seg.length; i++) assert(seg[i] >= seg[i - 1], `${t} 第 ${i} 关(${seg[i]}) 应 ≥ 前关(${seg[i - 1]})`);
    }
  });
  test('难度跨度：整体 par 跨度 ≥ 10（确有从易到难的层次）', () => {
    const span = Math.max(...levels.map((l) => l.par)) - Math.min(...levels.map((l) => l.par));
    assert(span >= 10, `par 跨度 ${span} 应 ≥ 10`);
  });
  test('多将关才有封将条件；限时关 timeLimitSec=180', () => {
    for (const lv of levels) {
      if (lv.blocked) eq(lv.type, 'multi', `关卡 ${lv.id} 封将只能出现在 multi`);
      if (lv.timeLimitSec != null) eq(lv.timeLimitSec, 180, `关卡 ${lv.id} 限时应为 180s`);
    }
  });
  test('限时挑战关数量 = 10', () => {
    eq(levels.filter((l) => l.timeLimitSec != null).length, 10);
  });
}
