// src/platform.js —— 平台适配层：统一封装 TapTap 小游戏 tap.* 与浏览器（dev harness）差异。
// 设计：业务代码只调用本模块导出的 API；在 TapTap 真机走 tap.*，在浏览器里走兼容垫片（含 localStorage）。
export const isTap = typeof globalThis.tap !== 'undefined' && !!globalThis.tap && typeof globalThis.tap.createCanvas === 'function';

// 内存兜底存储（当既无 tap 也无 localStorage 时）
const memStore = new Map();

function realTap() { return globalThis.tap; }

export const storage = {
  get(key) {
    try {
      if (isTap && realTap().getStorageSync) return realTap().getStorageSync(key) ?? null;
      if (typeof localStorage !== 'undefined') { const v = localStorage.getItem(key); return v == null ? null : v; }
    } catch (e) { /* ignore */ }
    return memStore.has(key) ? memStore.get(key) : null;
  },
  set(key, value) {
    try {
      if (isTap && realTap().setStorageSync) return realTap().setStorageSync(key, value);
      if (typeof localStorage !== 'undefined') return localStorage.setItem(key, value);
    } catch (e) { /* ignore */ }
    memStore.set(key, value);
  },
};

export const sys = {
  getWindowInfo() {
    if (isTap && realTap().getSystemInfoSync) {
      try { return realTap().getSystemInfoSync(); } catch (e) {}
    }
    const w = (typeof window !== 'undefined' && window.innerWidth) || 720;
    const h = (typeof window !== 'undefined' && window.innerHeight) || 1280;
    return { windowWidth: w, windowHeight: h, pixelRatio: (typeof window !== 'undefined' && window.devicePixelRatio) || 1 };
  },
};

export function showToast(text) {
  if (isTap && realTap().showToast) { try { realTap().showToast({ title: text, icon: 'none', duration: 1600 }); return; } catch (e) {} }
  console.log('[toast]', text);
}

export function vibrateShort() {
  if (isTap && realTap().vibrateShort) { try { realTap().vibrateShort({}); } catch (e) {} }
}

// 分享（战报卡片）：不与任何奖励挂钩
export function share(detail) {
  if (isTap && realTap().share) { try { realTap().share(detail); return true; } catch (e) {} }
  console.log('[share]', detail);
  return false;
}

// 添加到桌面（长线留存杠杆）。奖励只与「添加桌面」行为挂钩，绝不与评价/评分挂钩。
export function addToHomeScreen(cb) {
  if (isTap && realTap().createHomeScreenWidget) {
    try { realTap().createHomeScreenWidget({ success: () => cb(true), fail: () => cb(false) }); return; } catch (e) {}
  }
  console.log('[homeScreen] simulated add-to-home-screen');
  cb(false);
}
