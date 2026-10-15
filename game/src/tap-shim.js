// src/tap-shim.js —— 浏览器开发垫片：为 platform.js / backend 提供最小可用的 tap.* 兼容层。
// 真机（TapTap 小游戏）不会加载本文件（由 index.html 条件加载）。
(function () {
  if (typeof window === 'undefined') return;
  if (window.tap && window.tap.createCanvas) return;
  const mem = new Map();
  const listeners = { start: [], move: [], end: [] };
  window.tap = {
    createCanvas() {
      let c = document.getElementById('game');
      if (!c) { c = document.createElement('canvas'); c.id = 'game'; document.body.appendChild(c); }
      return c;
    },
    getSystemInfoSync() { return { windowWidth: window.innerWidth, windowHeight: window.innerHeight, pixelRatio: window.devicePixelRatio || 1 }; },
    getStorageSync(k) { try { const v = localStorage.getItem(k); return v == null ? null : v; } catch (e) { return mem.get(k) ?? null; } },
    setStorageSync(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem.set(k, v); } },
    showToast(o) { console.log('[tap.toast]', o && o.title); },
    vibrateShort() {},
    share(d) { console.log('[tap.share]', d); },
    createHomeScreenWidget(o) { console.log('[tap.createHomeScreenWidget]'); o && o.fail && o.fail(); },
    onTouchStart(cb) { listeners.start.push(cb); },
    onTouchMove(cb) { listeners.move.push(cb); },
    onTouchEnd(cb) { listeners.end.push(cb); },
    // 真机广告 API 由 SDK 注入；dev 环境不提供，由 SimBackend 顶替
  };
  window.addEventListener('touchstart', (e) => { for (const cb of listeners.start) cb(e); });
  window.addEventListener('touchmove', (e) => { for (const cb of listeners.move) cb(e); });
  window.addEventListener('touchend', (e) => { for (const cb of listeners.end) cb(e); });
})();
