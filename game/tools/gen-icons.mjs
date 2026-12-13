// tools/gen-icons.mjs —— 生图 → 抠图 → 棋子符号贴图
//
// 用法：node tools/gen-icons.mjs [themeId] [symList]
//   themeId  默认 porcelain
//   symList  逗号分隔的 sym 编号，如 "0,1,2"（默认全部 0..15）
//
// 生图渠道：mcode-tools connector__matrix__generate_image（走 mcode-tools CLI）
//   产物：/tmp/icon_raw_<theme>_<sym>.jpg（白底，无 alpha，无水印）
//
// 自检（取代旧的水印分界检测）：
//   新工具出的图**没有水印**，所以不需要「找主体与水印之间的空白行」。
//   改为检查：① 四角亮度（背景够白才能抠图）② 主体占比（防空图/满屏图）
//
// 抠图：python3 tools/trim-icons.py <themeId>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const CFG = path.join(__dirname, 'icons.config.json');

const themeId = process.argv[2] || 'porcelain';
const cfg = JSON.parse(fs.readFileSync(CFG, 'utf8'));
const theme = cfg[themeId];
if (!theme) {
  console.error(`未找到主题配置: ${themeId}（可选：${Object.keys(cfg).join(', ')}）`);
  process.exit(1);
}

const outDir = path.join(ROOT, 'assets', 'themes', themeId);
fs.mkdirSync(outDir, { recursive: true });

const MODEL = process.env.IMAGE_MODEL || '';   // 留空用服务端默认模型
const RES = process.env.IMAGE_RES || '1K';

// 生图提示词模板（已实测验证）：
//   · `absolutely no shadow, no ground contact shadow, no drop shadow, ...`
//     → 消除地面投影（四角从 235 恢复到 252+），这是抠图能否干净的关键。
//   · `filling 78 percent of frame` → 主体占比合适；
//     主体接近占满画布时改用 `filling 60 percent of frame height with generous white margin all around`，
//     否则裁成正方形时底部会被切。
//   · 细长主体（梅瓶之类）会显得空 → 提示词里改用矮胖比例（short wide round jar）。
function buildPrompt(subject) {
  return [
    `game icon of a ${subject},`,
    'white porcelain ceramic with blue chinese underglaze pattern, glossy smooth glaze,',
    'soft even studio light, large centered subject filling 78 percent of frame,',
    'isolated on pure solid white background #FFFFFF, absolutely no shadow, no ground contact shadow,',
    'no drop shadow, no reflection on background, no gradient background, flat white background,',
    'no text, no letters, no frame, minimal detail, square icon',
  ].join(' ');
}

async function callGenerate(prompts) {
  const requests = prompts.map((p, i) => ({
    prompt: p,
    aspect_ratio: '1:1',
    resolution: RES,
    output_file: `icon_raw_${themeId}_${i}`,
  }));
  const argsFile = `/tmp/_genicons_req_${themeId}.json`;
  fs.writeFileSync(argsFile, JSON.stringify({ requests }));
  const out = execFileSync('mcode-tools', ['connector', 'call', 'connector__matrix__generate_image', '--args-file', argsFile], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  return JSON.parse(out);
}

// 下载产物到本地
function download(nodeId, dest) {
  const urlOut = execFileSync('mcode-tools', ['get_asset_url', nodeId], { encoding: 'utf8' });
  const url = JSON.parse(urlOut).download_url;
  execFileSync('curl', ['-s', '-o', dest, url]);
  if (!fs.existsSync(dest) || fs.statSync(dest).size < 4096) throw new Error('下载失败或文件过小');
}

// 自检：四角亮度 + 主体占比（不再检测水印分界）
function verifySubject(raw) {
  const tmp = `/tmp/_verify_${process.pid}.raw`;
  try {
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-f', 'rawvideo', '-pix_fmt', 'gray', tmp]);
    const d = fs.readFileSync(tmp);
    // ffmpeg 输出实际尺寸，探测一次
    const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', raw], { encoding: 'utf8' }).trim();
    const [W, H] = probe.split(',').map(Number);
    const at = (x, y) => d[y * W + x];

    // 四角亮度：背景够白才抠得干净
    const corners = [at(3, 3), at(W - 4, 3), at(3, H - 4), at(W - 4, H - 4)];
    const cmin = Math.min(...corners);

    // 主体占比（每 6px 采样）
    let hit = 0, tot = 0;
    for (let y = 0; y < H; y += 6) {
      for (let x = 0; x < W; x += 6) {
        tot++;
        if (at(x, y) < 232) hit++;
      }
    }
    const pct = Math.round((100 * hit) / tot);

    if (cmin < 245) return { ok: false, reason: `背景不够白（四角最暗 ${cmin}，需 ≥245；多半有投影，提示词需加强 no shadow）` };
    if (pct < 8) return { ok: false, reason: `主体过小（占比 ${pct}%），疑似空图` };
    if (pct > 60) return { ok: false, reason: `主体过大（占比 ${pct}%），可能满屏或无法裁切` };
    return { ok: true, reason: `背景纯白 四角≥${cmin}，主体占比 ${pct}%` };
  } finally { try { fs.unlinkSync(tmp); } catch (e) {} }
}

const only = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
const targets = [];
for (let sym = 0; sym < theme.symbols.length; sym++) {
  if (only && !only.includes(sym)) continue;
  targets.push(sym);
}

console.log(`生图主题: ${themeId}（${theme.symbols.length} 枚，本次 ${targets.length} 枚）`);

// 单批上限 10 条，超了会报错 → 分批
const BATCH = 10;
for (let i = 0; i < targets.length; i += BATCH) {
  const batch = targets.slice(i, i + BATCH);
  const prompts = batch.map((sym) => buildPrompt(theme.symbols[sym]));
  let res;
  try {
    res = await callGenerate(prompts);
  } catch (e) {
    console.error(`  批次 ${batch[0]}..${batch[batch.length - 1]} 生图失败: ${e.message}`);
    continue;
  }
  if (!res.success_items || !res.success_items.length) {
    console.error(`  批次失败: ${JSON.stringify(res.failed_items || res).slice(0, 300)}`);
    continue;
  }
  // success_items 与 requests 同序
  res.success_items.forEach((item, k) => {
    const sym = batch[k];
    const raw = `/tmp/icon_raw_${themeId}_${sym}.jpg`;
    try {
      download(item.node_id, raw);
      const probe = verifySubject(raw);
      console.log(`  [${themeId}] sym ${String(sym).padStart(2)} 生图 ${probe.ok ? 'OK' : '失败'} — ${probe.reason}`);
      if (!probe.ok) fs.unlinkSync(raw);
    } catch (e) {
      console.error(`  [${themeId}] sym ${sym} 处理失败: ${e.message}`);
    }
  });
}

console.log('生图完成。接下来运行：python3 tools/trim-icons.py ' + themeId);
