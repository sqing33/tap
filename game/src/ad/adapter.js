// src/ad/adapter.js —— 广告封装（本作唯一直接调用广告 API 的地方）
// 合规设计依据《方寸谜阵》§4.2 / §4.3 与通用规范红线：
//  · 激励视频：玩家主动点击才 show()；仅 onClose 回调中 res.isEnded===true 才发奖；开发者不主动关闭；
//    show() reject 时先 load() 重试 1 次，仍失败走非广告降级兜底，绝不卡死；
//  · 插屏：仅章节结算页触发，间隔 ≥180s，日 ≤3（本作设计 ≤2）；进入关卡立即 hide+destroy Banner；
//  · Banner：仅主菜单常驻；首启 60s 内不展示任何广告。
// 后端可注入：TapTap 真机走 tap.*；浏览器 dev harness 走内置模拟后端。
import { get, markDirty } from '../core/progress.js';
import { isTap } from '../platform.js';

export const GLOBAL_REWARD_CAP = 6;      // 每日奖励型广告总量硬上限（通用规范 ≤10，本作 ≤6）
export const FEATURE_CAPS = { undo: 2, hint: 3, jump: 1, tempSave: 1, trial: 1 };
export const INTERSTITIAL_DAILY_CAP = 3; // 硬上限；本作实际设计 ≤2
export const INTERSTITIAL_GAP_MS = 180 * 1000;
export const FIRST_BOOT_QUIET_MS = 60 * 1000; // 首启 60s 内无任何广告

let BOOT_AT = Date.now();
let backend = null;
const cooldownUntil = {};
const now = () => Date.now();

export function setBackend(b) { backend = b; currentAd = null; } // 切换后端时重建实例
export function _setBootAt(t) { BOOT_AT = t; } // 测试钩子：跳过首启静默期
export function bootTime() { return BOOT_AT; }

function withinQuietPeriod() { return now() - BOOT_AT < FIRST_BOOT_QUIET_MS; }

export function rewardUsedToday() { return get().daily.rvUsed; }
export function featureUsedToday(k) { return get().daily.rvByFeature[k] || 0; }

export function canShowReward(featureKey) {
  const d = get().daily;
  if (withinQuietPeriod()) return { ok: false, reason: 'quiet' };
  if (d.rvUsed >= GLOBAL_REWARD_CAP) return { ok: false, reason: 'globalCap' };
  if ((d.rvByFeature[featureKey] || 0) >= (FEATURE_CAPS[featureKey] ?? 1)) return { ok: false, reason: 'featureCap' };
  return { ok: true };
}

function grant(featureKey) {
  const d = get().daily;
  d.rvUsed += 1;
  d.rvByFeature[featureKey] = (d.rvByFeature[featureKey] || 0) + 1;
  markDirty();
}

let currentAd = null;
function ensureRewardAd() {
  if (currentAd) return currentAd;
  if (backend) { currentAd = backend.createRewardedVideoAd(); return currentAd; }
  return null;
}

// 请求播放一次激励视频。
// 返回 { awarded:boolean, reason:'ok'|'globalCap'|'featureCap'|'quiet'|'reject'|'notEnded'|'degraded' }
export async function requestReward(featureKey) {
  const gate = canShowReward(featureKey);
  if (!gate.ok) return { awarded: false, reason: gate.reason };

  const ad = ensureRewardAd();
  if (!ad) return { awarded: false, reason: 'noBackend' };

  // 播放：show() 可能 reject（素材未就绪）
  let res = await safeShow(ad);
  if (!res.ok) {
    // 重试一次 load 后再 show
    res = await safeShow(ad, { reload: true });
    if (!res.ok) return { awarded: false, reason: 'degraded' }; // 交由上层走非广告兜底
  }
  // 仅 isEnded === true 才发奖（res.isEnded 由 onClose 提供）
  if (res.isEnded === true) {
    grant(featureKey);
    return { awarded: true, reason: 'ok' };
  }
  return { awarded: false, reason: 'notEnded' };
}

function safeShow(ad, { reload = false } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const done = (v) => { if (!settled) { settled = true; if (timer) clearTimeout(timer); resolve(v); } };
    try {
      if (reload && typeof ad.load === 'function') {
        try { ad.load(); } catch (e) { /* ignore */ }
      }
      const maybe = ad.show();
      if (maybe && typeof maybe.then === 'function') {
        maybe.then(() => {}).catch(() => done({ ok: false, isEnded: false }));
      }
    } catch (e) {
      return done({ ok: false, isEnded: false });
    }
    // onClose 提供 isEnded
    if (typeof ad.onClose === 'function') {
      ad.onClose((res) => done({ ok: true, isEnded: !!(res && res.isEnded) }));
    }
    // 超时保护（模拟后端会立即回调 onClose；真机由 SDK 回调）
    timer = setTimeout(() => done({ ok: false, isEnded: false }), 30000);
  });
}

// 插屏：仅章节结算页；≥180s 间隔；日 ≤3
export function maybeShowInterstitial(_context) {
  const d = get().daily;
  const st = get().adState;
  if (now() - BOOT_AT < FIRST_BOOT_QUIET_MS) return { shown: false, reason: 'quiet' };
  if (d.itUsed >= INTERSTITIAL_DAILY_CAP) return { shown: false, reason: 'dailyCap' };
  if (now() - (st.lastInterstitialAt || 0) < INTERSTITIAL_GAP_MS) return { shown: false, reason: 'gap' };
  const ad = backend && backend.createInterstitialAd ? backend.createInterstitialAd() : null;
  if (ad) { try { ad.show(); } catch (e) {} }
  st.lastInterstitialAt = now();
  d.itUsed += 1;
  markDirty();
  return { shown: true };
}

export function bannerShow() {
  if (withinQuietPeriod()) return false;
  if (backend && backend.createBannerAd) { try { backend.createBannerAd().show(); return true; } catch (e) {} }
  return false;
}
export function bannerHide() { if (backend && backend.hideBanner) { try { backend.hideBanner(); } catch (e) {} } }

export { createSimBackend, createTapBackend } from './backend.js';
