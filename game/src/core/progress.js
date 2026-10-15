// src/core/progress.js —— 本地存档（键名 fcmz.save.v1），含版本迁移、写入节流、当日配额重置
import { storage } from '../platform.js';

export const SAVE_KEY = 'fcmz.save.v1';
const SAVE_VERSION = 1;
const totalHelpers = 3; // 保留占位

const DEFAULT = () => ({
  version: SAVE_VERSION,
  unlockedMax: 1,
  records: {},
  themes: { unlocked: ['classic', 'zodiac', 'food'], trial: null },
  daily: {
    date: todayStr(),
    rvUsed: 0,
    rvByFeature: { undo: 0, hint: 0, jump: 0, tempSave: 0, trial: 0 },
    itUsed: 0,
    freeUndoUsedInLevel: {}, // 关卡内免费撤销用尽记录（每次进关重置）
    freeTempSaveUsed: 0,
    dailyPuzzleDone: false,
  },
  adState: { lastInterstitialAt: 0, sessionInterstitialCount: 0, sessionLevelCount: 0, sessionStartAt: 0 },
  settings: { personalAdsType: 1, sound: true, vibrate: true, privacyAccepted: false, tutorialSeen: false },
  stats: { totalSteps: 0, totalClears: 0, totalPlayMs: 0 },
});

export function todayStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

let state = null;
let dirty = false;
let flushScheduled = false;

export function load() {
  let raw = storage.get(SAVE_KEY);
  let data = null;
  try { data = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null; } catch (e) { data = null; }
  state = migrate(data);
  rolloverIfNeeded();
  return state;
}

function migrate(data) {
  const def = DEFAULT();
  if (!data || typeof data !== 'object') return def;
  const merged = { ...def, ...data };
  merged.daily = { ...def.daily, ...(data.daily || {}) };
  merged.daily.rvByFeature = { ...def.daily.rvByFeature, ...((data.daily && data.daily.rvByFeature) || {}) };
  merged.daily.freeUndoUsedInLevel = (data.daily && data.daily.freeUndoUsedInLevel) || {};
  merged.adState = { ...def.adState, ...(data.adState || {}) };
  merged.settings = { ...def.settings, ...(data.settings || {}) };
  merged.themes = { ...def.themes, ...(data.themes || {}) };
  merged.stats = { ...def.stats, ...(data.stats || {}) };
  merged.version = SAVE_VERSION;
  // 冷启动：单会话插屏计数归零
  merged.adState.sessionInterstitialCount = 0;
  merged.adState.sessionLevelCount = 0;
  merged.adState.sessionStartAt = Date.now();
  return merged;
}

// 跨天重置每日配额
export function rolloverIfNeeded() {
  const t = todayStr();
  if (state.daily.date !== t) {
    state.daily.date = t;
    state.daily.rvUsed = 0;
    state.daily.rvByFeature = { undo: 0, hint: 0, jump: 0, tempSave: 0, trial: 0 };
    state.daily.itUsed = 0;
    state.daily.freeUndoUsedInLevel = {};
    state.daily.freeTempSaveUsed = 0;
    state.daily.dailyPuzzleDone = false;
    markDirty();
  }
}

export function get() { return state; }

export function markDirty() {
  dirty = true;
  if (!flushScheduled) {
    flushScheduled = true;
    const fn = () => { flushScheduled = false; flush(); };
    if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(fn);
    else setTimeout(fn, 0);
  }
}

// 写入节流：同一帧内多次写入合并为一次
export function flush() {
  if (!dirty || !state) return;
  dirty = false;
  try { storage.set(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

export function saveNow() { dirty = true; flush(); }

// —— 领域操作 ——
export function recordClear(levelId, { steps, timeMs, stars, bySkip }) {
  const rec = state.records[levelId] || { cleared: false, bySkip: false, bestSteps: null, bestTimeMs: null, stars: 0 };
  rec.cleared = true;
  if (bySkip) {
    rec.bySkip = true;
    // 跳关不写最佳步数、不授予星级
  } else {
    if (rec.bestSteps == null || steps < rec.bestSteps) rec.bestSteps = steps;
    if (rec.bestTimeMs == null || timeMs < rec.bestTimeMs) rec.bestTimeMs = timeMs;
    rec.stars = Math.max(rec.stars || 0, stars);
  }
  state.records[levelId] = rec;
  state.stats.totalSteps += steps;
  state.stats.totalClears += 1;
  if (levelId >= state.unlockedMax) state.unlockedMax = Math.min(levelId + 1, 120);
  markDirty();
  return rec;
}

export function getRecord(levelId) { return state.records[levelId] || null; }
export function isUnlocked(levelId) { return levelId <= state.unlockedMax; }

export function setSetting(k, v) { state.settings[k] = v; markDirty(); }
export function acceptPrivacy() { state.settings.privacyAccepted = true; markDirty(); }

export function trialTheme(themeId, levels = 1) { state.themes.trial = { themeId, remainLevels: levels }; markDirty(); }
export function consumeTrial() {
  if (!state.themes.trial) return;
  state.themes.trial.remainLevels -= 1;
  if (state.themes.trial.remainLevels <= 0) state.themes.trial = null;
  markDirty();
}
