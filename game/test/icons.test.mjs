// test/icons.test.mjs —— 滑块图标：稳定且唯一（修复「出阵后全部换图标」「重复图案误导」）
import { test, assert, eq } from './harness.mjs';
import { cloneLayout } from '../src/core/board.js';
import levels from '../src/levels-data.js';

export function run() {
  test('每枚棋子都有 0..15 的整数符号 sym', () => {
    for (const lv of levels) for (const p of lv.pieces)
      assert(Number.isInteger(p.sym) && p.sym >= 0 && p.sym < 16, `关卡 ${lv.id} 棋子 ${p.id} 的 sym 非法`);
  });
  test('同一关内符号不重复（不误导「可配对/可消除」）', () => {
    for (const lv of levels) {
      const syms = lv.pieces.map((p) => p.sym);
      eq(new Set(syms).size, syms.length, `关卡 ${lv.id} 存在重复符号`);
    }
  });
  test('出阵移除一枚棋子后，其余棋子符号不变（不再整盘换图标）', () => {
    for (const lv of levels) {
      const before = new Map(lv.pieces.map((p) => [p.id, p.sym]));
      const after = cloneLayout(lv).pieces.filter((p) => p.kind !== 'v');
      for (const p of after) eq(p.sym, before.get(p.id), `关卡 ${lv.id} 棋子 ${p.id} 符号在出阵后改变`);
    }
  });
}
