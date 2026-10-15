// src/core/rules.js —— 规则判定：通关、星级、封将、限时、提示
import { isCleared, verticalsLeft, exitMovePiece } from './board.js';
import { nextHint } from './solver.js';

// 通关判定：两枚竖将全部出阵
export function checkCleared(layout) { return isCleared(layout); }
export function piecesLeft(layout) { return { verticals: verticalsLeft(layout) }; }

// 星级：3★ 步数 ≤ par；2★ 步数 ≤ ceil(par*1.25)；1★ 通关；跳关 0★
export function starsFor(steps, par, { bySkip = false } = {}) {
  if (bySkip) return 0;
  if (steps <= par) return 3;
  if (steps <= Math.ceil(par * 1.25)) return 2;
  return 1;
}

// 封将条件：指定 id 的滑块本关不可移动，一旦移动立即判负
export function violatesBlock(layout, movedPieceId) {
  return !!layout.blockedId && layout.blockedId === movedPieceId;
}

// 限时判定
export function timeUp(elapsedSec, limitSec) { return limitSec != null && elapsedSec >= limitSec; }

// 提示：从当前盘面求最优下一步
export function hintFrom(layout) { return nextHint(layout); }

// 是否处于「可出阵」状态（用于 UI 提示「可以出阵了」）
export function readyToExit(layout) { return exitMovePiece(layout); }
