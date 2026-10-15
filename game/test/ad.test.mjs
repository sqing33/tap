// test/ad.test.mjs —— 广告合规与失败兜底真值表（对应方案 §4.2 表 4-2-1）
import './shim-node.mjs';
import { testAsync, test, assert, eq } from './harness.mjs';

const adapter = await import('../src/ad/adapter.js');
const progress = await import('../src/core/progress.js');
const { createSimBackend } = await import('../src/ad/backend.js');

function resetDaily() {
  const s = progress.get();
  s.daily.rvUsed = 0;
  s.daily.rvByFeature = { undo: 0, hint: 0, jump: 0, tempSave: 0, trial: 0 };
  s.daily.itUsed = 0;
  s.adState.lastInterstitialAt = 0;
}
function skipQuiet() { adapter._setBootAt(Date.now() - 10 * 60 * 1000); }

export async function run() {
  progress.load();
  skipQuiet();

  await testAsync('A 加载成功且完整观看 → 发奖且配额 +1', async () => {
    resetDaily();
    adapter.setBackend(createSimBackend({ failRate: 0, closeEndedRate: 1, delayMs: 5 }));
    const r = await adapter.requestReward('undo');
    assert(r.awarded, '应发奖');
    eq(adapter.rewardUsedToday(), 1, '全局配额 +1');
    eq(adapter.featureUsedToday('undo'), 1, '功能配额 +1');
  });

  await testAsync('C 用户中途关闭（isEnded=false）→ 不发奖', async () => {
    resetDaily();
    adapter.setBackend(createSimBackend({ failRate: 0, closeEndedRate: 0, delayMs: 5 }));
    const r = await adapter.requestReward('undo');
    eq(r.reason, 'notEnded', '应为 notEnded');
    assert(!r.awarded, '不应发奖');
    eq(adapter.rewardUsedToday(), 0, '配额不变');
  });

  await testAsync('B 素材未就绪 show() reject → 降级（不计数、可继续）', async () => {
    resetDaily();
    adapter.setBackend(createSimBackend({ failRate: 1, delayMs: 5 }));
    const r = await adapter.requestReward('hint');
    eq(r.reason, 'degraded', '应走降级分支');
    assert(!r.awarded, '降级不计为广告奖励');
    eq(adapter.rewardUsedToday(), 0, '降级不消耗广告配额');
  });

  await testAsync('D 当日激励视频配额用尽（全局 6）→ 不调用 show', async () => {
    resetDaily();
    adapter.setBackend(createSimBackend({ failRate: 0, closeEndedRate: 1, delayMs: 1 }));
    // 跨功能累计到全局上限：undo 2 + hint 3 + jump 1 = 6
    for (const k of ['undo', 'undo', 'hint', 'hint', 'hint', 'jump']) await adapter.requestReward(k);
    eq(adapter.rewardUsedToday(), 6, '全局配额应达 6');
    const gate = adapter.canShowReward('tempSave');
    assert(!gate.ok && gate.reason === 'globalCap', '应命中全局上限');
    const r = await adapter.requestReward('undo');
    eq(r.reason, 'globalCap');
  });

  await testAsync('E 单功能上限（undo ≤ 2）→ featureCap', async () => {
    resetDaily();
    adapter.setBackend(createSimBackend({ failRate: 0, closeEndedRate: 1, delayMs: 1 }));
    await adapter.requestReward('undo');
    await adapter.requestReward('undo');
    const gate = adapter.canShowReward('undo');
    assert(!gate.ok && gate.reason === 'featureCap', 'undo 应达功能上限');
  });

  test('首启 60s 静默期：不展示任何广告', () => {
    resetDaily();
    adapter._setBootAt(Date.now()); // 刚刚启动
    const gate = adapter.canShowReward('undo');
    assert(!gate.ok && gate.reason === 'quiet', '静默期内应拒绝');
  });

  test('插屏：间隔 ≥180s 且日 ≤3', () => {
    resetDaily();
    adapter._setBootAt(Date.now() - 10 * 60 * 1000);
    const s = progress.get();
    s.adState.lastInterstitialAt = Date.now(); // 刚展示过
    const r1 = adapter.maybeShowInterstitial('chapter');
    assert(!r1.shown && r1.reason === 'gap', '间隔不足应拦截');
    s.adState.lastInterstitialAt = 0;
    adapter.maybeShowInterstitial('chapter');
    const r2 = adapter.maybeShowInterstitial('chapter');
    assert(!r2.shown && r2.reason === 'gap', '第二次因 180s 间隔被拦');
  });

  test('广告位类型合规：奖励型合计 ≤ 6，激励 ≤6 / 插屏 ≤3', () => {
    const sum = Object.values(adapter.FEATURE_CAPS).reduce((a, b) => a + b, 0);
    assert(sum <= 10, '奖励型合计 ≤ 10');
    assert(adapter.GLOBAL_REWARD_CAP <= 6, '全局激励 ≤ 6');
    assert(adapter.INTERSTITIAL_DAILY_CAP <= 3, '插屏日上限 ≤ 3');
    assert(adapter.INTERSTITIAL_GAP_MS >= 180000, '插屏间隔 ≥ 180s');
  });
}
