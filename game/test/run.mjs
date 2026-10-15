// test/run.mjs —— 汇总运行全部测试
import { summary } from './harness.mjs';
console.log('== board / solver ==');
(await import('./board.test.mjs')).run();
console.log('== levels (120 关数据) ==');
(await import('./levels.test.mjs')).run();
console.log('== icons (图标稳定唯一) ==');
(await import('./icons.test.mjs')).run();
console.log('== replay (120 关逐步走通) ==');
(await import('./replay.test.mjs')).run();
console.log('== progress (存档) ==');
(await import('./progress.test.mjs')).run();
console.log('== ad (合规与兜底真值表) ==');
await (await import('./ad.test.mjs')).run();
summary();
