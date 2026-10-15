// tools/bake-levels.mjs —— 把 levels.json 烘焙成游戏运行时 import 的 src/levels-data.js
// * 为每枚棋子分配「稳定的唯一符号索引 sym(0..15)」：同一关内不重复，
//   且出阵后其余棋子的符号不变（修复「出阵后全部图标变一次」与「重复图案误导」）。
// * 单独提供以便「只改了关卡数据、没重跑生成器」时也能同步。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, '..', 'levels.json');
const DST = path.join(__dirname, '..', 'src', 'levels-data.js');
const levels = JSON.parse(fs.readFileSync(SRC, 'utf8'));

for (const lv of levels) {
  const order = { v: 0, h: 1, s: 2 };                    // 先竖将、再横将、再单格兵
  const sorted = lv.pieces.slice().sort((a, b) => (order[a.kind] - order[b.kind]) || a.id.localeCompare(b.id));
  sorted.forEach((p, i) => {
    p.sym = i % 16;                                       // 全盘唯一（16 种符号足够，单关最多 16 枚）
  });
}

const HDR = '// src/levels-data.js —— 关卡数据（生成产物，ESM 形式，便于小游戏包内 import，无需运行时 fetch）\n';
fs.writeFileSync(DST, HDR + 'export default ' + JSON.stringify(levels) + ';\n');
const maxPieces = Math.max(...levels.map((l) => l.pieces.length));
console.log(`baked ${levels.length} levels  ${SRC} -> ${DST}  (单关最多 ${maxPieces} 枚，符号 0..15)`);
