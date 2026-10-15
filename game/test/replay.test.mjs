// test/replay.test.mjs —— 引擎级通关回放：对全部 120 关，按求解器解逐步调用 applySlide，
// 断言每一步合法、最终 isCleared 成立、且步数等于 par。证明「120 关都真的能玩通」。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, assert, eq } from './harness.mjs';
import { cloneLayout, applySlide, isCleared, buildGrid, legalMoves } from '../src/core/board.js';
import { solve } from '../src/core/solver.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const levels = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'levels.json'), 'utf8'));

export function run() {
  test('120 关可被逐步走通（applySlide 回放）', () => {
    let worst = 0;
    for (const lv of levels) {
      const start = cloneLayout(lv.layout ?? lv);
      const r = solve(cloneLayout(start), { maxStates: 1200000, maxDepth: 400 });
      assert(r.solved, `关卡 ${lv.id} 不可解`);
      let cur = cloneLayout(start);
      let steps = 0;
      for (const mv of r.solution) {
        const legal = legalMoves(cur).some((m) => m.pieceId === mv.pieceId && m.dir === mv.dir);
        assert(legal, `关卡 ${lv.id} 第 ${steps + 1} 步非合法移动`);
        const res = applySlide(cur, mv.pieceId, mv.dir);
        assert(res.ok, `关卡 ${lv.id} 第 ${steps + 1} 步执行失败`);
        steps++;
      }
      assert(isCleared(cur), `关卡 ${lv.id} 回放后未通关`);
      eq(steps, lv.par, `关卡 ${lv.id} 步数与 par 不符`);
      worst = Math.max(worst, steps);
    }
    assert(worst <= 300, `最长解法步数 ${worst} 不应超过理论上限`);
  });
}
