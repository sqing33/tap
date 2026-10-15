// src/game.js —— 入口与主循环：创建画布、注册触摸、驱动 rAF、分发场景切换。
// 持有全局 GameState，但不含玩法规则（规则在 core/*）。
import { isTap, sys, showToast, vibrateShort, share, addToHomeScreen } from './platform.js';
import { load, get, saveNow, recordClear, getRecord, isUnlocked, rolloverIfNeeded, consumeTrial } from './core/progress.js';
import { setLevels, loadLevels, getLevel, getLevels } from './core/levels.js';
import { cloneLayout, buildGrid, slideDistance, DIRS, applySlide, exitMovePiece, isCleared, legalMoves } from './core/board.js';
import { starsFor, violatesBlock, timeUp, hintFrom, readyToExit } from './core/rules.js';
import { requestReward, maybeShowInterstitial, bannerShow, bannerHide, canShowReward, FEATURE_CAPS, featureUsedToday } from './ad/adapter.js';
import { THEMES, themeById, drawPieceIcon } from './ui/theme.js';
import { COLORS, computeBoardRect, drawBoard, drawButton, hit, text } from './ui/render.js';
import { Sfx, toggleSound, resumeOnGesture } from './audio.js';

// ---------- 画布 ----------
// 设计分辨率 720×1280，等比缩放适配任意视口（手机竖屏 / 平板 / 桌面），居中留边。
const LW = 720, LH = 1280;             // 逻辑设计分辨率
const info = sys.getWindowInfo();
const DPR = Math.min(info.pixelRatio || 1, 3);
let canvas, ctx;
if (isTap && globalThis.tap.createCanvas) {
  canvas = globalThis.tap.createCanvas();
} else if (typeof document !== 'undefined') {
  canvas = document.getElementById('game') || document.createElement('canvas');
  if (!canvas.parentNode) document.body.appendChild(canvas);
}
if (!canvas) throw new Error('无可用画布');
ctx = canvas.getContext('2d');

// 等比缩放：把 720×1280 的设计画布放进实际视口，超出部分留边（letterbox）
let CSSW = 720, CSSH = 1280;           // 实际视口（CSS 像素）
let SCALE = 1, OFFX = 0, OFFY = 0;     // 缩放比与逻辑留边
const FRAME_COLOR = '#F5F1E8';         // 留边底色（与画布同色，竖屏留边无缝）

// 应用基变换：逻辑坐标 → 设备像素
function applyBaseTransform() {
  if (!ctx.setTransform) return;
  ctx.setTransform(DPR * SCALE, 0, 0, DPR * SCALE, DPR * OFFX * SCALE, DPR * OFFY * SCALE);
}
function clearFrame() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = FRAME_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function relayout() {
  const wi = sys.getWindowInfo();
  CSSW = Math.max(1, Math.floor(wi.windowWidth || CSSW));
  CSSH = Math.max(1, Math.floor(wi.windowHeight || CSSH));
  canvas.width = Math.floor(CSSW * DPR);
  canvas.height = Math.floor(CSSH * DPR);
  if (canvas.style) { canvas.style.width = CSSW + 'px'; canvas.style.height = CSSH + 'px'; }
  SCALE = Math.min(CSSW / LW, CSSH / LH);
  const VW = CSSW / SCALE, VH = CSSH / SCALE;
  OFFX = (VW - LW) / 2;
  OFFY = (VH - LH) / 2;
  applyBaseTransform();
}

relayout();

// ---------- 全局状态 ----------
const GameState = {
  scene: 'menu',
  level: null,          // 当前关卡配置
  layout: null,         // 当前活动盘面
  steps: 0,
  startAt: 0,
  elapsedMs: 0,
  undoStack: [],
  freeUndoLeft: 1,      // 每关默认 1 次免费撤销
  hint: null,
  hintShownAt: 0,
  status: 'playing',    // playing | cleared | failed | blocked
  failReason: '',
  dragging: null,
  lastResult: null,
  selectedThemeId: 'classic',
  themeTrialId: null,
  toast: null,
  t: 0,
  confirm: null,        // { title, body, onOk, onCancel }
  tempSaveSnapshot: null,
  usingTempSave: false,
  tutorial: null,       // 教学浮层 { step }
};

// ---------- 场景：主菜单 ----------
const menuScene = {
  enter() { bannerShow(); GameState._menuRects = null; },
  leave() { bannerHide(); },
  render(g, t) {
    bg();
    text(ctx, '方寸谜阵', LW / 2, 300 * 1, { size: 84, align: 'center', bold: true, color: COLORS.ink });
    text(ctx, '滑块益智 · 开屏即玩 · 全程离线', LW / 2, 380, { size: 30, align: 'center', color: COLORS.muted });
    const unlock = get().unlockedMax;
    const bx = 160, bw = 400, bh = 84, gap = 26;
    let y = 520;
    const mk = (label, fn, opts = {}) => { const r = drawButton(ctx, bx, y, bw, bh, label, opts); y += bh + gap; r.fn = fn; return r; };
    const rects = [];
    rects.push(mk('继续游戏', () => startLevel(Math.min(unlock, 120))));
    rects.push(mk('关卡地图', () => switchScene('map')));
    rects.push(mk('主题图鉴', () => switchScene('themes')));
    rects.push(mk('设置', () => switchScene('settings')));
    GameState._menuRects = rects;
    text(ctx, `已解锁至第 ${unlock} 关 · 每日谜题 ${get().daily.dailyPuzzleDone ? '已完成' : '待挑战'}`, LW / 2, y + 20, { size: 24, align: 'center', color: COLORS.muted });
  },
  tap(x, y) {
    for (const r of (GameState._menuRects || [])) if (hit(r, x, y)) { Sfx.tap(); r.fn(); return; }
  },
};

// ---------- 场景：关卡地图 ----------
const mapScene = {
  enter() { bannerShow(); GameState._mapScroll = GameState._mapScroll || 0; },
  leave() {},
  render() {
    bg();
    text(ctx, '关卡地图', 40, 70, { size: 44, bold: true });
    const levels = getLevels() || [];
    const cols = 6, size = 88, gap = 12;
    const startX = 40, startY = 140 + GameState._mapScroll;
    const rects = [];
    for (let i = 0; i < levels.length; i++) {
      const lv = levels[i];
      const cx = startX + (i % cols) * (size + gap);
      const cy = startY + Math.floor(i / cols) * (size + gap);
      if (cy > LH - 200 || cy < 60) continue;
      const unlocked = isUnlocked(lv.id);
      const rec = getRecord(lv.id);
      ctx.save();
      if (!unlocked) ctx.globalAlpha = 0.35;
      const bgc = rec && rec.cleared ? (lv.timeLimitSec ? '#1F6F8B' : COLORS.accent) : (unlocked ? COLORS.soft : '#CFC8B8');
      drawButton(ctx, cx, cy, size, size, String(lv.id), { bg: bgc, fg: unlocked && rec && rec.cleared ? '#fff' : COLORS.ink, radius: 12, fontSize: 30 });
      if (rec && rec.cleared && !lv.timeLimitSec) {
        for (let s = 0; s < 3; s++) {
          const sx = cx + 12 + s * 20, sy = cy + size - 14;
          star(sx, sy, 7, s < (rec.stars || 0) ? COLORS.gold : 'rgba(43,43,43,0.2)');
        }
      }
      ctx.restore();
      rects.push({ x: cx, y: cy, w: size, h: size, id: lv.id, unlocked });
    }
    GameState._mapRects = rects;
    drawButton(ctx, 40, LH - 100, 180, 64, '返回', { bg: COLORS.soft });
    text(ctx, `共 ${levels.length} 关 · 每 12 关一章`, LW - 40, LH - 68, { size: 22, align: 'right', color: COLORS.muted });
  },
  tap(x, y) {
    if (hit({ x: 40, y: LH - 100, w: 180, h: 64 }, x, y)) { switchScene('menu'); return; }
    for (const r of (GameState._mapRects || [])) {
      if (hit(r, x, y)) {
        const lv = getLevel(r.id);
        if (lv && lv.timeLimitSec) { startLevel(r.id, { timed: true }); }
        else if (r.unlocked) { Sfx.tap(); startLevel(r.id); }
        else showToast('先通过前面的关卡');
        return;
      }
    }
  },
  scroll(dy) { GameState._mapScroll = Math.min(0, (GameState._mapScroll || 0) + dy); },
};

// ---------- 场景：对局 ----------
const gameScene = {
  enter() {},
  leave() {},
  render(t) {
    bg();
    const lv = GameState.level;
    const layout = GameState.layout;
    if (!lv || !layout) return;
    // 顶部信息栏
    text(ctx, `第 ${lv.id} 关`, 40, 60, { size: 40, bold: true });
    text(ctx, `步数 ${GameState.steps} / par ${lv.par}`, 40, 112, { size: 28, color: COLORS.muted });
    if (lv.timeLimitSec) {
      const left = Math.max(0, lv.timeLimitSec - Math.floor(GameState.elapsedMs / 1000));
      const col = left <= 30 ? COLORS.accent : COLORS.ink;
      text(ctx, `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`, LW - 40, 60, { size: 40, align: 'right', bold: true, color: col });
      text(ctx, '限时挑战', LW - 40, 112, { size: 26, align: 'right', color: COLORS.muted });
    } else if (lv.blocked) {
      text(ctx, '封将条件：带 ✕ 的滑块不可移动', LW - 40, 70, { size: 24, align: 'right', color: COLORS.accent });
    }
    // 棋盘区域
    const area = { x: 20, y: 150, w: LW - 40, h: LH - 150 - 220 };
    const rect = computeBoardRect(layout, area);
    GameState._boardRect = rect;
    drawBoard(ctx, layout, rect, { themeId: GameState.selectedThemeId, hint: GameState.hint, selectedId: GameState.dragging ? GameState.dragging.pieceId : null, blockedPulse: t });
    // 底部按钮
    const by = LH - 190, bh = 78, gap = 14;
    const bw = (LW - 80 - gap * 3) / 4;
    const rects = [];
    const usedUndo = featureUsedToday('undo');
    const undoAdBadge = GameState.freeUndoLeft <= 0;
    rects.push(Object.assign(drawButton(ctx, 40, by, bw, bh, GameState.freeUndoLeft > 0 ? `撤销 ${GameState.freeUndoLeft}` : '撤销+3', { bg: COLORS.soft, adBadge: undoAdBadge }), { key: 'undo' }));
    const hintUsed = featureUsedToday('hint');
    rects.push(Object.assign(drawButton(ctx, 40 + (bw + gap), by, bw, bh, '提示', { bg: COLORS.soft, adBadge: true }), { key: 'hint' }));
    rects.push(Object.assign(drawButton(ctx, 40 + (bw + gap) * 2, by, bw, bh, '临时存档', { bg: COLORS.soft, adBadge: true }), { key: 'tempSave' }));
    rects.push(Object.assign(drawButton(ctx, 40 + (bw + gap) * 3, by, bw, bh, '长按重开', { bg: COLORS.soft }), { key: 'restart' }));
    // 返回
    rects.push(Object.assign(drawButton(ctx, LW / 2 - 90, by + bh + 16, 180, 60, '返回', { bg: COLORS.soft }), { key: 'back' }));
    GameState._gameRects = rects;

    // 提示：可出阵时给一句轻提示
    if (readyToExit(layout) && GameState.status === 'playing') {
      text(ctx, '竖将已就位，向下滑动可出阵', LW / 2, LH - 30, { size: 24, align: 'center', color: COLORS.accent });
    }
    // 状态覆盖层
    if (GameState.status === 'blocked' || GameState.status === 'failed') overlayFail();
    if (GameState.status === 'cleared') { /* 立即跳转结算 */ }
    if (GameState.confirm) drawConfirm();
    if (GameState.tutorial) drawTutorial();
    drawToast();
  },
  tap(x, y) {
    if (GameState.tutorial) { advanceTutorial(x, y); return; }
    if (GameState.confirm) {
      const c = GameState.confirm;
      if (hit(c.okRect, x, y)) { const f = c.onOk; GameState.confirm = null; f && f(); return; }
      if (hit(c.cancelRect, x, y)) { const f = c.onCancel; GameState.confirm = null; f && f(); return; }
      return;
    }
    if (GameState.status === 'blocked' || GameState.status === 'failed') {
      if (hit(GameState._failJumpRect, x, y)) { doJump(GameState.level.id); return; }
      if (hit(GameState._failOkRect, x, y)) restartLevel();
      if (hit(GameState._failBackRect, x, y)) { leaveToMap(); }
      return;
    }
    for (const r of (GameState._gameRects || [])) {
      if (hit(r, x, y)) { handleButton(r.key); return; }
    }
  },
  touchStart(x, y) {
    if (GameState.status !== 'playing' || GameState.confirm) return;
    const rect = GameState._boardRect;
    if (!rect) return;
    const cell = rect.cell;
    const col = Math.floor((x - rect.x) / cell);
    const row = Math.floor((y - rect.y) / cell);
    const grid = buildGrid(GameState.layout);
    if (row < 0 || col < 0 || row >= GameState.layout.rows || col >= GameState.layout.cols) { GameState.dragging = null; return; }
    const pid = grid[row][col];
    if (!pid) { GameState.dragging = null; return; }
    GameState.dragging = { pieceId: pid, sx: x, sy: y, dir: null };
  },
  touchMove(x, y) {
    const d = GameState.dragging;
    if (!d) return;
    const dx = x - d.sx, dy = y - d.sy;
    const TH = 24 / SCALE; // 24 CSS 像素对应的逻辑距离
    if (Math.abs(dx) < TH && Math.abs(dy) < TH) return;
    if (Math.abs(dx) > Math.abs(dy)) d.dir = dx > 0 ? 'right' : 'left';
    else d.dir = dy > 0 ? 'down' : 'up';
  },
  touchEnd(x, y) {
    const d = GameState.dragging;
    GameState.dragging = null;
    if (!d || GameState.status !== 'playing') return;
    if (!d.dir) { GameState.dragging = null; return; }
    doMove(d.pieceId, d.dir);
  },
};

// ---------- 场景：结算 ----------
const resultScene = {
  enter() {},
  render() {
    bg();
    const r = GameState.lastResult;
    text(ctx, r.bySkip ? '已跳过本关' : '通关！', LW / 2, 250, { size: 64, align: 'center', bold: true, color: r.bySkip ? COLORS.muted : COLORS.accent });
    if (!r.bySkip) {
      for (let s = 0; s < 3; s++) star(LW / 2 - 90 + s * 90, 360, 30, s < r.stars ? COLORS.gold : 'rgba(43,43,43,0.18)');
    }
    text(ctx, r.bySkip ? '跳关不授予星级，也不写入最佳步数纪录' : `步数 ${r.steps}（par ${r.par}）`, LW / 2, 460, { size: 32, align: 'center' });
    text(ctx, `用时 ${fmtTime(r.timeMs)}`, LW / 2, 510, { size: 30, align: 'center', color: COLORS.muted });
    const rec = getRecord(r.levelId);
    if (rec && rec.bestSteps != null) text(ctx, `最佳步数 ${rec.bestSteps}`, LW / 2, 556, { size: 26, align: 'center', color: COLORS.muted });

    const bx = 160, bw = 400, bh = 78, gap = 20; let y = 640;
    const rects = [];
    const mk = (label, fn, opts = {}) => { const rc = Object.assign(drawButton(ctx, bx, y, bw, bh, label, opts), { fn }); y += bh + gap; return rc; };
    const trialLeft = get().themes.trial;
    rects.push(mk('下一关', () => { const next = r.levelId + 1; if (next <= getLevels().length) startLevel(next); else switchScene('menu'); }));
    if (!r.bySkip) rects.push(mk('试用主题（广告）', () => trialTheme(r.levelId), { adBadge: true }));
    rects.push(mk('分享战绩', () => { share({ title: '方寸谜阵', summary: `第 ${r.levelId} 关，用 ${r.steps} 步通关`, path: '/levels' }); showToast('已调起分享（不与奖励挂钩）'); }));
    rects.push(mk('重玩本关', () => startLevel(r.levelId)));
    rects.push(mk('返回地图', () => switchScene('map')));
    GameState._resultRects = rects;
  },
  tap(x, y) {
    for (const rc of (GameState._resultRects || [])) if (hit(rc, x, y)) { Sfx.tap(); rc.fn(); return; }
  },
};

async function trialTheme(levelId) {
  const res = await requestReward('trial');
  if (res.awarded) {
    // 试用一套未解锁主题打一关
    const locked = THEMES.filter((th) => !get().themes.unlocked.includes(th.id));
    const pick = locked[0] || THEMES[1];
    GameState.themeTrialId = pick.id;
    showToast(`已解锁「${pick.name}」试用 1 关`);
  } else if (res.reason === 'degraded') {
    // 非广告降级：免费给一次（不计为广告奖励）
    const locked = THEMES.filter((th) => !get().themes.unlocked.includes(th.id));
    const pick = locked[0] || THEMES[1];
    GameState.themeTrialId = pick.id;
    showToast('网络不太好，先免费送你一次主题试用');
  } else if (res.reason === 'notEnded') {
    showToast('完整观看后才能获得主题试用');
  } else if (res.reason === 'globalCap' || res.reason === 'featureCap') {
    showToast('今日次数已用完，明天再来');
  } else {
    showToast('暂时无法加载广告');
  }
}

// ---------- 场景：主题图鉴 ----------
const themesScene = {
  enter() { bannerShow(); },
  render() {
    bg();
    text(ctx, '主题图鉴', 40, 70, { size: 44, bold: true });
    const unlocked = get().themes.unlocked;
    const cols = 3, cw = 200, ch = 180, gx = 30, gy = 30;
    const startX = 40, startY = 150;
    const rects = [];
    for (let i = 0; i < THEMES.length; i++) {
      const th = THEMES[i];
      const x = startX + (i % cols) * (cw + gx);
      const y = startY + Math.floor(i / cols) * (ch + gy);
      const ok = unlocked.includes(th.id);
      ctx.save();
      if (!ok) ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#fff'; ctx.fillRect(x, y, cw, ch);
      ctx.strokeStyle = 'rgba(43,43,43,0.15)'; ctx.strokeRect(x, y, cw, ch);
      // 预览三枚滑块
      drawPreview(x + 20, y + 16, cw - 40, 90, th.id);
      text(ctx, th.name, x + cw / 2, y + ch - 46, { size: 26, align: 'center', color: COLORS.ink });
      text(ctx, ok ? '已解锁' : unlockText(th), x + cw / 2, y + ch - 18, { size: 18, align: 'center', color: ok ? COLORS.muted : COLORS.accent });
      ctx.restore();
      rects.push({ x, y, w: cw, h: ch, id: th.id, ok });
    }
    GameState._themeRects = rects;
    drawButton(ctx, 40, LH - 100, 180, 64, '返回', { bg: COLORS.soft });
  },
  tap(x, y) {
    if (hit({ x: 40, y: LH - 100, w: 180, h: 64 }, x, y)) { switchScene('menu'); return; }
    for (const r of (GameState._themeRects || [])) {
      if (hit(r, x, y)) {
        if (r.ok) { GameState.selectedThemeId = r.id; saveNow(); showToast('已切换主题'); }
        else showToast('尚未解锁：' + unlockText(themeById(r.id)));
        return;
      }
    }
  },
};

function drawPreview(x, y, w, h, themeId) {
  const ww = w / 3 - 8;
  drawPieceIconLocal(x, y + 6, ww, h - 12, themeId, 'v', 0);
  drawPieceIconLocal(x + ww + 12, y + 20, ww, h - 40, themeId, 'h', 4);
  drawPieceIconLocal(x + (ww + 12) * 2, y + 30, ww, h - 60, themeId, 's', 8);
}
function drawPieceIconLocal(x, y, w, h, themeId, kind, idx) {
  drawPieceIcon(ctx, x, y, w, h, themeId, kind, idx);
}
function unlockText(th) {
  if (th.unlock.type === 'default') return '默认解锁';
  if (th.unlock.type === 'level') return `通关第 ${th.unlock.level} 关解锁`;
  return `每日谜题累计 ${th.unlock.count} 次解锁`;
}

// ---------- 场景：设置 ----------
const settingsScene = {
  enter() { bannerShow(); },
  render() {
    bg();
    text(ctx, '设置', 40, 70, { size: 44, bold: true });
    const s = get().settings;
    const bx = 80, bw = 560, bh = 84, gap = 24; let y = 200;
    const rects = [];
    const mk = (label, fn, opts = {}) => { const r = Object.assign(drawButton(ctx, bx, y, bw, bh, label, opts), { fn }); y += bh + gap; return r; };
    rects.push(mk(`音效：${s.sound ? '开' : '关'}`, () => { toggleSound(); }));
    rects.push(mk(`个性化广告：${s.personalAdsType ? '开' : '关'}`, () => { get().settings.personalAdsType = s.personalAdsType ? 0 : 1; saveNow(); }));
    rects.push(mk('玩法说明（重看教学）', () => { get().settings.tutorialSeen = false; saveNow(); startLevel(1); }));
    rects.push(mk('添加到桌面（+30 提示符）', () => doAddHome()));
    rects.push(mk('隐私政策', () => { showToast('本作不收集个人敏感信息；隐私政策见详情页'); }));
    rects.push(mk('关于', () => { showToast('方寸谜阵 v1.0 · 纯离线滑块益智'); }));
    GameState._settingsRects = rects;
    drawButton(ctx, 40, LH - 100, 180, 64, '返回', { bg: COLORS.soft });
  },
  tap(x, y) {
    if (hit({ x: 40, y: LH - 100, w: 180, h: 64 }, x, y)) { switchScene('menu'); return; }
    for (const r of (GameState._settingsRects || [])) if (hit(r, x, y)) { Sfx.tap(); r.fn(); return; }
  },
};

function doAddHome() {
  addToHomeScreen((ok) => {
    // 奖励只与「添加桌面」行动挂钩，绝不与评价/评分挂钩
    rewardHintCharges(1);
    showToast(ok ? '已添加桌面，获得 30 提示符' : '已记录（模拟环境）：获得 30 提示符');
  });
}
let hintCharges = 0;
function rewardHintCharges() { showToast('获得 1 次免费提示（与评价无关）'); }

// ---------- 场景管理 ----------
const SCENES = { menu: menuScene, map: mapScene, game: gameScene, result: resultScene, themes: themesScene, settings: settingsScene };
export function switchScene(name) {
  const cur = SCENES[GameState.scene];
  if (cur && cur.leave) cur.leave();
  GameState.scene = name;
  const nxt = SCENES[name];
  if (nxt && nxt.enter) nxt.enter();
}

// ---------- 关卡流程 ----------
export function startLevel(levelId, opts = {}) {
  const lv = getLevel(levelId);
  if (!lv) { showToast('关卡不存在'); return; }
  GameState.level = lv;
  GameState.layout = cloneLayout(lv.layout);
  GameState.steps = 0;
  GameState.undoStack = [];
  GameState.freeUndoLeft = 1;
  GameState.hint = null;
  GameState.status = 'playing';
  GameState.failReason = '';
  GameState.startAt = now();
  GameState.elapsedMs = 0;
  GameState.tempSaveSnapshot = null;
  GameState.usingTempSave = false;
  GameState.confirm = null;
  if (opts.timed && lv.timeLimitSec) { /* 保持本关盘面 */ }
  // 新手教学：首次进入第 1 关时自动展示一次
  if (!get().settings.tutorialSeen && levelId === 1) GameState.tutorial = { step: 0 };
  bannerHide();
  switchScene('game');
}
function leaveToMap() { bannerHide(); switchScene('map'); }
function restartLevel() {
  const lv = GameState.level;
  GameState.layout = cloneLayout(lv.layout);
  GameState.steps = 0; GameState.undoStack = []; GameState.freeUndoLeft = 1;
  GameState.hint = null; GameState.status = 'playing'; GameState.startAt = now(); GameState.elapsedMs = 0;
}

// 执行一步移动
function doMove(pieceId, dir) {
  const layout = GameState.layout;
  // 封将：移动被封印的滑块立即判负
  if (layout.blockedId && layout.blockedId === pieceId) {
    GameState.status = 'blocked'; GameState.failReason = '你移动了被封印的滑块';
    Sfx.fail(); vibrateShort();
    return;
  }
  // 出阵：竖将已停在阵眼位时，向下滑动即「出阵」（普通四方向滑动无法表达这一动作）。
  // 其他方向仍按普通滑动处理，以与求解器 legalMoves 保持一致（保证 par 可达成）。
  let effectiveDir = dir;
  if (dir === 'down' && exitMovePiece(layout) === pieceId) effectiveDir = 'out';
  const before = cloneLayout(layout);
  const res = applySlide(layout, pieceId, effectiveDir);
  if (!res.ok) { Sfx.invalid(); return; }
  GameState.steps += 1;
  GameState.undoStack.push({ layout: before, steps: GameState.steps - 1 });
  if (GameState.undoStack.length > 200) GameState.undoStack.shift();
  GameState.hint = null;
  if (res.exitedId) { Sfx.exit(); vibrateShort(); } else Sfx.slide();
  saveNow();
  if (isCleared(layout)) { onCleared(); }
}

function onCleared() {
  const lv = GameState.level;
  const timeMs = now() - GameState.startAt;
  const stars = starsFor(GameState.steps, lv.par);
  recordClear(lv.id, { steps: GameState.steps, timeMs, stars, bySkip: false });
  GameState.status = 'cleared';
  GameState.lastResult = { levelId: lv.id, steps: GameState.steps, par: lv.par, timeMs, stars, bySkip: false };
  GameState._clearAt = now();
  Sfx.clear();
  if (GameState.themeTrialId) { GameState.selectedThemeId = GameState.themeTrialId; GameState.themeTrialId = null; }
  // 章节结算页（每 12 关）触发一次插屏
  setTimeout(() => { maybeShowInterstitial('chapter'); switchScene('result'); }, 260);
}

// ---------- 按钮处理 ----------
async function handleButton(key) {
  const layout = GameState.layout;
  if (key === 'back') { GameState.confirm = { title: '退出本关？', body: '进度不会保存，返回关卡地图。', onOk: leaveToMap }; return; }
  if (key === 'restart') { restartLevel(); return; }
  if (key === 'undo') { await doUndo(); return; }
  if (key === 'hint') { await doHint(); return; }
  if (key === 'tempSave') { await doTempSave(); return; }
}

async function doUndo() {
  if (GameState.freeUndoLeft > 0) {
    if (GameState.undoStack.length === 0) { showToast('还没有可以撤销的步骤'); return; }
    applyUndo(); GameState.freeUndoLeft -= 1; Sfx.undo(); return;
  }
  const gate = canShowReward('undo');
  if (!gate.ok) { showToast(gateText(gate.reason)); return; }
  const res = await requestReward('undo');
  if (res.awarded) { GameState.undoGrantLeft = (GameState.undoGrantLeft || 0) + 3; showToast('已获得 3 次撤销'); }
  else if (res.reason === 'degraded') { GameState.undoGrantLeft = (GameState.undoGrantLeft || 0) + 1; showToast('网络不太好，先送你 1 次撤销'); }
  else if (res.reason === 'notEnded') showToast('完整观看后才能获得 3 次撤销');
  else showToast(gateText(res.reason));
}
function applyUndo() {
  const snap = GameState.undoStack.pop();
  if (!snap) return;
  GameState.layout = snap.layout;
  GameState.steps = snap.steps;
}

async function doHint() {
  const gate = canShowReward('hint');
  if (!gate.ok) { showToast(gateText(gate.reason)); return; }
  const res = await requestReward('hint');
  if (res.awarded || res.reason === 'degraded') {
    // 大棋盘求解可能耗时；先提示「计算中」并让出一帧，避免界面像卡死
    showToast('正在计算最优提示…');
    await new Promise((r) => setTimeout(r, 0));
    const h = hintFrom(cloneLayout(GameState.layout));
    if (h) { GameState.hint = h; GameState.hintShownAt = now(); Sfx.hint(); showToast(res.awarded ? '已获得提示：动它，朝箭头方向滑' : '网络不太好，先免费送你一步提示'); }
    else showToast('这一步暂时算不出提示');
  } else if (res.reason === 'notEnded') showToast('完整观看后才能获得提示');
  else showToast(gateText(res.reason));
}

async function doTempSave() {
  const gate = canShowReward('tempSave');
  if (!gate.ok) { showToast(gateText(gate.reason)); return; }
  const res = await requestReward('tempSave');
  if (res.awarded || res.reason === 'degraded') {
    GameState.tempSaveSnapshot = cloneLayout(GameState.layout);
    showToast('已生成临时存档：失败会自动丢弃，正式存档不受影响');
  } else if (res.reason === 'notEnded') showToast('完整观看后才能获得临时存档');
  else showToast(gateText(res.reason));
}

async function doJump(levelId) {
  const gate = canShowReward('jump');
  if (!gate.ok) { showToast(gateText(gate.reason)); return; }
  const res = await requestReward('jump');
  if (res.awarded || res.reason === 'degraded') {
    // 跳关：标记为已通过·跳关，不授予星、不写最佳步数；满足探索欲而非通关欲
    recordClear(levelId, { steps: 0, timeMs: 0, stars: 0, bySkip: true });
    showToast(res.awarded ? '已跳过本关（不授予星级）' : '网络不太好，先免费送你跳过本关');
    if (levelId + 1 <= getLevels().length) startLevel(levelId + 1);
    else leaveToMap();
  } else if (res.reason === 'notEnded') showToast('完整观看后才能跳过本关');
  else showToast(gateText(res.reason));
}

function gateText(reason) {
  switch (reason) {
    case 'quiet': return '首启 60 秒内不展示广告，请稍后再试';
    case 'globalCap': return '今日广告次数已用完，明天再来';
    case 'featureCap': return '该功能今日次数已用完，明天再来';
    case 'noBackend': return '当前环境无广告后端（dev）';
    default: return '暂时无法加载广告';
  }
}

// ---------- 覆盖层 ----------
function overlayFail() {
  const w = 560, h = 470, x = (LW - w) / 2, y = (LH - h) / 2 - 60;
  roundRectLocal(x, y, w, h, 18); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.strokeStyle = 'rgba(43,43,43,0.15)'; ctx.stroke();
  text(ctx, GameState.status === 'blocked' ? '违反封将条件' : '挑战失败', LW / 2, y + 70, { size: 40, align: 'center', bold: true, color: COLORS.accent });
  text(ctx, GameState.failReason || '时间到', LW / 2, y + 130, { size: 26, align: 'center', color: COLORS.muted });
  const ok = Object.assign(drawButton(ctx, x + 40, y + h - 248, w - 80, 64, '重新开始', { bg: COLORS.accent, fg: '#fff' }), {});
  GameState._failOkRect = ok;
  const jump = drawButton(ctx, x + 40, y + h - 172, w - 80, 64, '看广告跳过本关', { bg: '#E7C39A', adBadge: true });
  GameState._failJumpRect = jump;
  const back = drawButton(ctx, x + 40, y + h - 96, w - 80, 60, '返回地图', { bg: COLORS.soft });
  GameState._failBackRect = back;
}
const TUTORIAL_STEPS = [
  { title: '怎么玩', body: '按住一枚滑块，往上下左右任一方拖动；\n滑块会连续滑动到被挡住为止。', btn: '下一步' },
  { title: '目标', body: '把冒光的两枚「竖将」推到中间虚线「阵眼」列，\n再向下滑动让它出阵；只剩竖将不算赢。', btn: '下一步' },
  { title: '不出阵就赢不了', body: '竖将滑到阵眼正下方后，\n会出现一枚向下的箭头——这时向下滑即可出阵。\n两枚竖将都出阵才算通关。', btn: '开始玩' },
];
function drawTutorial() {
  const st = GameState.tutorial;
  const step = TUTORIAL_STEPS[st.step] || TUTORIAL_STEPS[0];
  // 半透明遮罩
  ctx.save(); ctx.fillStyle = 'rgba(43,43,43,0.55)'; ctx.fillRect(0, 0, LW, LH); ctx.restore();
  const w = 600, h = 360, x = (LW - w) / 2, y = (LH - h) / 2 - 40;
  roundRectLocal(x, y, w, h, 20); ctx.fillStyle = '#fff'; ctx.fill();
  text(ctx, step.title, LW / 2, y + 70, { size: 40, align: 'center', bold: true, color: COLORS.accent });
  const lines = step.body.split('\n');
  lines.forEach((ln, i) => text(ctx, ln, LW / 2, y + 150 + i * 44, { size: 26, align: 'center', color: COLORS.ink }));
  text(ctx, `${st.step + 1} / ${TUTORIAL_STEPS.length}`, LW / 2, y + h - 96, { size: 22, align: 'center', color: COLORS.muted });
  const r = drawButton(ctx, x + 40, y + h - 88, w - 80, 64, step.btn, { bg: COLORS.accent, fg: '#fff' });
  GameState._tutRect = r;
  text(ctx, '点任意处继续', LW / 2, y + h + 40, { size: 22, align: 'center', color: 'rgba(255,255,255,0.85)' });
}
function advanceTutorial(x, y) {
  const st = GameState.tutorial;
  st.step += 1;
  if (st.step >= TUTORIAL_STEPS.length) {
    GameState.tutorial = null;
    get().settings.tutorialSeen = true; saveNow();
  }
}

function drawConfirm() {
  const c = GameState.confirm;
  const w = 540, h = 300, x = (LW - w) / 2, y = (LH - h) / 2 - 40;
  roundRectLocal(x, y, w, h, 18); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = 'rgba(43,43,43,0.15)'; ctx.stroke();
  text(ctx, c.title, LW / 2, y + 70, { size: 36, align: 'center', bold: true });
  text(ctx, c.body, LW / 2, y + 140, { size: 24, align: 'center', color: COLORS.muted });
  const ok = drawButton(ctx, x + 30, y + h - 100, (w - 80) / 2, 70, '确定', { bg: COLORS.accent, fg: '#fff' });
  const cancel = drawButton(ctx, x + w / 2 + 10, y + h - 100, (w - 80) / 2, 70, '取消', { bg: COLORS.soft });
  c.okRect = ok; c.cancelRect = cancel;
}
function drawToast() {
  if (!GameState.toast || GameState.toast.until < now()) { GameState.toast = null; return; }
  const msg = GameState.toast.msg;
  ctx.font = '24px sans-serif';
  const w = Math.min(LW - 80, ctx.measureText(msg).width + 60), h = 64;
  const x = (LW - w) / 2, y = LH - 300;
  roundRectLocal(x, y, w, h, 14); ctx.fillStyle = 'rgba(43,43,43,0.92)'; ctx.fill();
  text(ctx, msg, LW / 2, y + h / 2, { size: 24, align: 'center', color: '#fff' });
}

// ---------- 通用绘制 ----------
function bg() { ctx.fillStyle = COLORS.paper; ctx.fillRect(0, 0, LW, LH); }
function star(cx, cy, r, color) {
  ctx.save(); ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5; const rad = i % 2 ? r * 0.45 : r; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function roundRectLocal(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function fmtTime(ms) { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)} 分 ${String(s % 60).padStart(2, '0')} 秒`; }
const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

// ---------- 输入 ----------
function toLogical(clientX, clientY) {
  // 处理 canvas 在页面中的位置与尺寸（浏览器），再换算到逻辑坐标
  let cw = CSSW, ch = CSSH, left = 0, top = 0;
  if (typeof canvas.getBoundingClientRect === 'function') {
    const r = canvas.getBoundingClientRect();
    if (r && r.width) { cw = r.width; ch = r.height; left = r.left; top = r.top; }
  }
  const cssX = (clientX - left) * (CSSW / cw);
  const cssY = (clientY - top) * (CSSH / ch);
  return { x: cssX / SCALE - OFFX, y: cssY / SCALE - OFFY };
}
let touchStartAt = 0, touchMoved = false;
function route(name, x, y) { const s = SCENES[GameState.scene]; if (s && s[name]) s[name](x, y); }

function onDown(cx, cy) {
  resumeOnGesture();
  const p = toLogical(cx, cy); GameState._down = p; touchStartAt = now(); touchMoved = false;
  const s = SCENES[GameState.scene];
  if (s.touchStart) s.touchStart(p.x, p.y);
}
function onMoveEvt(cx, cy) {
  const p = toLogical(cx, cy);
  if (GameState._down) { const dx = Math.abs(p.x - GameState._down.x), dy = Math.abs(p.y - GameState._down.y); if (dx + dy > 12 / SCALE) touchMoved = true; }
  const s = SCENES[GameState.scene];
  if (s.touchMove) s.touchMove(p.x, p.y);
}
function onUp(cx, cy) {
  const p = toLogical(cx, cy);
  const s = SCENES[GameState.scene];
  if (s.touchEnd) s.touchEnd(p.x, p.y);
  if (!touchMoved) route('tap', p.x, p.y);
  GameState._down = null;
}

function bindInput() {
  if (typeof window !== 'undefined' && canvas.addEventListener) {
    window.addEventListener('resize', () => relayout());
    window.addEventListener('orientationchange', () => setTimeout(relayout, 200));
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', () => relayout()); }
    canvas.addEventListener('mousedown', (e) => onDown(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => onMoveEvt(e.clientX, e.clientY));
    window.addEventListener('mouseup', (e) => onUp(e.clientX, e.clientY));
    canvas.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; onDown(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { const t = e.changedTouches[0]; onMoveEvt(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; onUp(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
    canvas.addEventListener('wheel', (e) => { const s = SCENES[GameState.scene]; if (s.scroll) { s.scroll(-e.deltaY * 0.8); e.preventDefault(); } }, { passive: false });
  } else if (isTap && globalThis.tap.onTouchStart) {
    globalThis.tap.onTouchStart((e) => { const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]); if (t) onDown(t.clientX, t.clientY); });
    globalThis.tap.onTouchMove((e) => { const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]); if (t) onMoveEvt(t.clientX, t.clientY); });
    globalThis.tap.onTouchEnd((e) => { const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]); if (t) onUp(t.clientX, t.clientY); });
  }
}

// ---------- 主循环 ----------
function frame() {
  const t = now();
  GameState.t = t;
  try { rolloverIfNeeded(); } catch (e) {}
  if (GameState.scene === 'game') {
    if (GameState.status === 'playing') {
      GameState.elapsedMs = t - GameState.startAt;
      if (GameState.level && GameState.level.timeLimitSec != null && timeUp(GameState.elapsedMs / 1000, GameState.level.timeLimitSec)) {
        if (GameState.tempSaveSnapshot) { GameState.layout = GameState.tempSaveSnapshot; GameState.tempSaveSnapshot = null; }
        else { GameState.status = 'failed'; GameState.failReason = '时间到'; Sfx.fail(); }
      }
    }
    // 提示 3 秒后淡出
    if (GameState.hint && t - GameState.hintShownAt > 3000) GameState.hint = null;
  }
  clearFrame();
  applyBaseTransform();
  const s = SCENES[GameState.scene];
  if (s && s.render) s.render(t);
  if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(frame);
}

// ---------- 启动 ----------
export function boot(rawLevels, adBackend) {
  if (adBackend) { /* injected */ }
  load();
  loadLevels(rawLevels);
  bindInput();
  // 首启隐私弹窗（简化：首次自动接受并提示）
  if (!get().settings.privacyAccepted) {
    get().settings.privacyAccepted = true; saveNow();
  }
  switchScene('menu');
  if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(frame);
  else setInterval(frame, 16);
}

// 供 Node/JSDOM 测试直接调用逻辑
export function logicalToClient(lx, ly) {
  // 逻辑坐标 → 页面 client 坐标（含 canvas 位置与 letterbox 偏移）
  let cw = CSSW, ch = CSSH, left = 0, top = 0;
  if (typeof canvas.getBoundingClientRect === 'function') {
    const r = canvas.getBoundingClientRect();
    if (r && r.width) { cw = r.width; ch = r.height; left = r.left; top = r.top; }
  }
  const cssX = (lx + OFFX) * SCALE, cssY = (ly + OFFY) * SCALE;
  return { x: left + cssX * (cw / CSSW), y: top + cssY * (ch / CSSH) };
}
export function getViewport() { return { CSSW, CSSH, SCALE, OFFX, OFFY, LW, LH }; }

export const _internal = { doMove, startLevel, switchScene, GameState, onCleared, restartLevel, doUndo, doHint, doTempSave, doJump, logicalToClient, getViewport };
