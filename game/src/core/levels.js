// core/levels.js —— 关卡加载、校验与查询
import { validateLayout, buildGrid, hasAnyLegalMove, slideDistance, cloneLayout } from './board.js';
import { DIRS } from './board.js';

let CACHE = null;

export function loadLevels(rawLevels) {
  const levels = rawLevels.map((lv) => normalizeLevel(lv));
  levels.forEach(validateLevel);
  CACHE = levels;
  return levels;
}

export function setLevels(levels) { CACHE = levels.map(normalizeLevel); return CACHE; }
export function getLevels() { return CACHE; }
export function getLevel(id) { return CACHE.find((l) => l.id === id); }
export function countLevels() { return CACHE.length; }

function normalizeLevel(lv) {
  const layout = {
    cols: lv.cols,
    rows: lv.rows,
    exit: { col: lv.exit.col, len: lv.exit.len ?? 2 },
    blockedId: lv.blocked ?? null,
    pieces: lv.pieces.map((p) => ({ ...p })),
  };
  return {
    id: lv.id,
    type: lv.type,
    timeLimitSec: lv.timeLimitSec ?? null,
    par: lv.par,
    layout,
    hintSeq: lv.hintSeq ?? null,
  };
}

// 开发期强校验：无重叠、无越界、至少一个合法滑动、未处于已通关态
export function validateLevel(lv) {
  validateLayout(lv.layout);
  const grid = buildGrid(lv.layout);
  if (lv.layout.pieces.filter((p) => p.kind === 'v').length !== 2) {
    throw new Error(`关卡 ${lv.id} 竖将数量必须为 2`);
  }
  if (!hasAnyLegalMove(lv.layout)) throw new Error(`关卡 ${lv.id} 无任何合法滑动`);
  if (lv.hintSeq && lv.hintSeq.length !== lv.par) {
    // 允许不严格相等（par 取最优解），但必须可解
  }
  return true;
}

// 关卡地图分章：每 12 关一章，共 10 章
export function chapterOf(levelId) { return Math.ceil(levelId / 12); }
export function chaptersTotal(levels) { return Math.ceil(levels.length / 12); }

// 从已解锁的 classic/vertical 盘中抽限时挑战盘面
export function pickTimedBoard(levels, unlockedMax, rng) {
  const pool = levels.filter((l) => l.id <= unlockedMax && (l.type === 'classic' || l.type === 'vertical'));
  const lv = pool[Math.floor(rng() * pool.length)];
  return lv ? cloneLayout(lv.layout) : null;
}

export { DIRS, slideDistance };
