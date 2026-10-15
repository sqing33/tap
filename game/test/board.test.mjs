// test/board.test.mjs —— 盘面模型单元测试（对应方案 §5.1「唯一被单元测试覆盖的核心模块」）
import { test, assert, eq } from './harness.mjs';
import { buildGrid, validateLayout, slideDistance, applySlide, isCleared, cloneLayout, legalMoves, exitMovePiece, layoutSignature } from '../src/core/board.js';
import { solve } from '../src/core/solver.js';

function layout(pieces, cols = 3, rows = 4, exitCol = 1, blockedId = null) {
  const l = { cols, rows, exit: { col: exitCol, len: 2 }, blockedId, pieces: pieces.map((p) => ({ ...p })) };
  return l;
}

export function run() {
  test('buildGrid：越界检测', () => {
    const l = layout([{ id: 'v1', kind: 'v', w: 1, h: 2, col: 0, row: 3 }]);
    try { buildGrid(l); assert(false, '应抛越界'); } catch (e) { assert(/越界/.test(e.message)); }
  });
  test('buildGrid：重叠检测', () => {
    const l = layout([
      { id: 'a', kind: 's', w: 1, h: 1, col: 0, row: 0 },
      { id: 'b', kind: 's', w: 1, h: 1, col: 0, row: 0 },
    ]);
    try { buildGrid(l); assert(false, '应抛重叠'); } catch (e) { assert(/重叠/.test(e.message)); }
  });
  test('slideDistance：竖直方向连续滑动距离', () => {
    // 3x4，v1 在 col0 row0，col0 下方 (row2,row3) 空 → 向下滑 2 格
    const l = layout([
      { id: 'v1', kind: 'v', w: 1, h: 2, col: 0, row: 0 },
      { id: 's1', kind: 's', w: 1, h: 1, col: 2, row: 3 },
    ]);
    const g = buildGrid(l);
    eq(slideDistance(l, g, 'v1', 'down'), 2, 'v1 占 row0-1，下方 row2-3 全空 → 可滑到 row2-3，共 2 格');
    eq(slideDistance(l, g, 'v1', 'up'), 0, 'v1 向上被边界挡');
    eq(slideDistance(l, g, 'v1', 'right'), 2, 'v1 向右滑到最右');
  });
  test('applySlide：滑到阵眼列底部后可出阵', () => {
    // v1 已在阵眼列(col1) 且底行对齐(row=rows-2=2)
    const l = layout([
      { id: 'v1', kind: 'v', w: 1, h: 2, col: 1, row: 2 },
      { id: 'v2', kind: 'v', w: 1, h: 2, col: 0, row: 0 },
    ]);
    eq(exitMovePiece(l), 'v1', 'v1 可出阵');
    const r = applySlide(l, 'v1', 'out');
    assert(r.ok && r.exitedId === 'v1', '出阵成功');
    eq(l.pieces.length, 1, '出阵后剩 1 枚');
  });
  test('applySlide：非阵眼位不可直接出阵', () => {
    const l = layout([
      { id: 'v1', kind: 'v', w: 1, h: 2, col: 0, row: 0 },
      { id: 'v2', kind: 'v', w: 1, h: 2, col: 1, row: 2 },
    ]);
    eq(exitMovePiece(l), 'v2');
    const r = applySlide(l, 'v1', 'out');
    assert(!r.ok, 'v1 不在阵眼位，不能出阵');
  });
  test('isCleared：两枚竖将出阵即通关', () => {
    const l = layout([{ id: 's1', kind: 's', w: 1, h: 1, col: 0, row: 0 }]);
    assert(isCleared(l), '无竖将 → 通关');
    const l2 = layout([{ id: 'v1', kind: 'v', w: 1, h: 2, col: 0, row: 0 }]);
    assert(!isCleared(l2), '仍有竖将 → 未通关');
  });
  test('封将：封印棋子不可移动（solver 遵守）', () => {
    const l = layout([
      { id: 'v1', kind: 'v', w: 1, h: 2, col: 1, row: 2 },
      { id: 's1', kind: 's', w: 1, h: 1, col: 0, row: 0 },
    ], 3, 4, 1, 's1');
    const moves = legalMoves(l);
    assert(!moves.some((m) => m.pieceId === 's1'), 's1 被封印，不应出现在合法移动里');
  });
  test('cloneLayout：深拷贝不共享引用', () => {
    const l = layout([{ id: 'v1', kind: 'v', w: 1, h: 2, col: 0, row: 0 }]);
    const c = cloneLayout(l);
    c.pieces[0].col = 2;
    eq(l.pieces[0].col, 0, '原盘面不应被修改');
  });
  test('layoutSignature：同类滑块互换视为同一状态', () => {
    const a = layout([
      { id: 's1', kind: 's', w: 1, h: 1, col: 0, row: 0 },
      { id: 's2', kind: 's', w: 1, h: 1, col: 1, row: 1 },
    ]);
    const b = layout([
      { id: 's2', kind: 's', w: 1, h: 1, col: 0, row: 0 },
      { id: 's1', kind: 's', w: 1, h: 1, col: 1, row: 1 },
    ]);
    eq(layoutSignature(a), layoutSignature(b), '同布局不同 id 应同签名');
  });
  test('solver：能解出最优解且步数正确（可复现）', () => {
    // 构造一个 1 步可解盘面：v1 在阵眼位，直接出阵；v2 已在阵眼位上方？
    const l = layout([
      { id: 'v1', kind: 'v', w: 1, h: 2, col: 1, row: 2 },
      { id: 'v2', kind: 'v', w: 1, h: 2, col: 1, row: 0 },
    ]);
    // v2 挡住 v1 上方？ 两枚都在 col1：v2 占 row0-1, v1 占 row2-3 → 各自可出阵/无需移动？
    // v2 需先移开才能让位？实际上 v1 已可就地出阵
    const r = solve(l, { maxStates: 100000 });
    assert(r.solved, '应可解');
    // 最少 3 步：出阵 v1（1）→ v2 下滑到阵眼位（1）→ 出阵 v2（1）
    eq(r.distance, 3, '最少 3 步');
  });
}
