// game.js —— TapTap 小游戏入口（方案 §5.1：game.js 为逻辑入口）
// 在 TapTap 真机由 tap.* 运行；本文件同时被浏览器预览复用（见 index.html）。
import { boot } from './src/game.js';
import { setBackend, createTapBackend, createSimBackend } from './src/ad/adapter.js';
import levels from './src/levels-data.js';

// 真机走 tap 广告后端；若 SDK 未注入则退回模拟后端（不影响玩法，仅广告位降级）
setBackend(createTapBackend() || createSimBackend({ failRate: 0.1, closeEndedRate: 0.85 }));
boot(levels);

if (typeof GameGlobal !== 'undefined') { GameGlobal.__FCMZ__ = { boot }; }
