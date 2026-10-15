// test/progress.test.mjs —— 存档：解锁推进、最佳步数、跳关语义、跨天重置
import './shim-node.mjs';
import { test, assert, eq } from './harness.mjs';
import { load, get, recordClear, getRecord, saveNow, todayStr, rolloverIfNeeded } from '../src/core/progress.js';

export function run() {
  test('load：首次加载产生默认存档', () => {
    const s = load();
    assert(s && s.version === 1, '默认存档 version=1');
    assert(s.daily.rvByFeature && 'undo' in s.daily.rvByFeature, '含功能配额表');
  });
  test('recordClear：推进 unlockedMax', () => {
    const s = get();
    s.unlockedMax = 1;
    recordClear(1, { steps: 10, timeMs: 30000, stars: 2, bySkip: false });
    eq(get().unlockedMax, 2, '通关第 1 关解锁第 2 关');
  });
  test('recordClear：bestSteps 取最小值（不因重玩变大）', () => {
    recordClear(5, { steps: 30, timeMs: 90000, stars: 1, bySkip: false });
    recordClear(5, { steps: 22, timeMs: 60000, stars: 2, bySkip: false });
    recordClear(5, { steps: 40, timeMs: 120000, stars: 1, bySkip: false });
    eq(getRecord(5).bestSteps, 22, '最佳步数应为 22');
    eq(getRecord(5).stars, 2, '星级取最高');
  });
  test('recordClear：跳关不写最佳步数、不授予星级', () => {
    recordClear(7, { steps: 0, timeMs: 0, stars: 0, bySkip: true });
    const r = getRecord(7);
    assert(r.cleared && r.bySkip, '标记为跳关通过');
    eq(r.bestSteps, null, '跳关不写最佳步数');
    eq(r.stars, 0, '跳关 0 星');
  });
  test('跨天重置每日配额', () => {
    const s = get();
    s.daily.date = '2000-01-01';
    s.daily.rvUsed = 6;
    s.daily.rvByFeature.undo = 2;
    rolloverIfNeeded();
    eq(s.daily.date, todayStr(), '日期刷新为今天');
    eq(s.daily.rvUsed, 0, '激励配额归零');
    eq(s.daily.rvByFeature.undo, 0, '功能配额归零');
  });
  test('saveNow：写入不抛错', () => { saveNow(); });
}
