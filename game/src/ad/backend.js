// src/ad/backend.js —— 广告后端适配。
//  · TapTap 真机：由 game.js 通过 tap.createRewardedVideoAd / createInterstitialAd / createBannerAd 提供；
//  · 浏览器 / dev harness：使用内置模拟后端（SimAdBackend），用于本地验证分支与兜底逻辑。
// 该模拟后端故意在「素材未就绪」时让 show() reject，以便验证方案 §4.2 的 B 分支（降级兜底）。
export function createSimBackend({ failRate = 0.0, closeEndedRate = 0.8, delayMs = 380, autoClose = true } = {}) {
  function createRewardedVideoAd() {
    const listeners = [];
    let loaded = true;
    const ad = {
      _loaded: loaded,
      load() { ad._loaded = true; return Promise.resolve(); },
      show() {
        // 模拟素材未就绪：show() reject
        if (!ad._loaded || Math.random() < failRate) { ad._loaded = false; return Promise.reject(new Error('ad not ready')) }
        if (autoClose) {
          const isEnded = Math.random() < closeEndedRate;
          setTimeout(() => { for (const cb of listeners) cb({ isEnded }); }, delayMs);
        }
        return Promise.resolve();
      },
      onClose(cb) { listeners.push(cb); },
      offClose(cb) { const i = listeners.indexOf(cb); if (i >= 0) listeners.splice(i, 1); },
      destroy() {},
    };
    return ad;
  }
  function createInterstitialAd() { return { show() {}, destroy() {}, onClose(cb) { setTimeout(cb, 100); } }; }
  function createBannerAd() { return { show() {}, hide() {}, destroy() {} }; }
  return { createRewardedVideoAd, createInterstitialAd, createBannerAd };
}

// TapTap 真机后端（当 tap.* 存在时）
export function createTapBackend() {
  const t = globalThis.tap;
  if (!t) return null;
  return {
    createRewardedVideoAd: () => t.createRewardedVideoAd ? t.createRewardedVideoAd({ adUnitId: 'REWARDED_UNIT_ID' }) : null,
    createInterstitialAd: () => t.createInterstitialAd ? t.createInterstitialAd({ adUnitId: 'INTERSTITIAL_UNIT_ID' }) : null,
    createBannerAd: () => t.createBannerAd ? t.createBannerAd({ adUnitId: 'BANNER_UNIT_ID', adIntervals: 30 }) : null,
    hideBanner: () => { try { t.hideBanner && t.hideBanner(); } catch (e) {} },
  };
}
