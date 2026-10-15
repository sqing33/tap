// tools/gen-icons.mjs —— 生图 → 去水印裁剪 → 128px WebP 棋子符号贴图
// 用法：node tools/gen-icons.mjs <themeId>
// 产物：assets/themes/<themeId>/<sym>.webp（透明底，128×128）
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const CFG = path.join(__dirname, 'icons.config.json');
const BASE_URL = process.env.IMAGE_BASE_URL || 'http://192.168.1.100:16487/v1';
const MODEL = process.env.IMAGE_MODEL || 'sensenova-u1.5-lite';
const KEY = process.env.IMAGE_API_KEY || '';

const themeId = process.argv[2] || 'zodiac';
const cfg = JSON.parse(fs.readFileSync(CFG, 'utf8'));
const theme = cfg[themeId];
if (!theme) { console.error(`未找到主题配置: ${themeId}`); process.exit(1); }

const outDir = path.join(ROOT, 'assets', 'themes', themeId);
fs.mkdirSync(outDir, { recursive: true });

async function genOne(sym, subject) {
  const raw = `/tmp/icon_raw_${themeId}_${sym}.png`;
  const payload = {
    model: MODEL,
    prompt: `flat vector game icon, ${subject}, large centered subject filling 78 percent of frame, matte clay 3d render, soft top light, ${theme.palette}, plain pure white background, no text, no letters, no shadow, no frame, minimal detail, square icon`,
    size: '1024x1024', n: 1, response_format: 'b64_json',
  };
  const res = await fetch(`${BASE_URL}/images/generations`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  const j = await res.json();
  fs.writeFileSync(raw, Buffer.from(j.data[0].b64_json, 'base64'));
  // 自检：确认「主体真的存在」。踩过的坑——某些模型会返回满屏水印图（主体缺失），
  // 若只看 HTTP 200 就当成功，16 张会全废。这里检查中心区域是否非纯白。
  const probe = verifySubject(raw);
  console.log(`  [${themeId}] sym ${String(sym).padStart(2)} 生图 ${probe.ok ? 'OK' : '失败'} — ${probe.reason}`);
  if (!probe.ok) { try { fs.unlinkSync(raw); } catch (e) {} throw new Error(`sym ${sym}: ${probe.reason}`); }
  fs.writeFileSync(raw + '.cut', String(probe.cut));
}

// 自检：确认主体真的存在（不是满屏水印图）。
// 踩过的坑：某些模型会返回「满屏平铺水印、完全没有主体」的图；若只看 HTTP 200 就当成功，16 张全废。
// 判据：好图的主体与底部水印之间存在一条**全空白行**（主体不与水印相连）；
//       纯水印图没有这条空白行。用这条行同时作为裁剪上界。
function verifySubject(raw) {
  const tmp = `/tmp/_verify_${process.pid}.raw`;
  try {
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', raw,
      '-f', 'rawvideo', '-pix_fmt', 'gray', tmp]);
    const d = fs.readFileSync(tmp);
    const W = 1024, H = 1024;
    const rows = [];
    for (let y = 0; y < H; y++) {
      let c = 0;
      const b = y * W;
      for (let i = 0; i < W; i++) if (d[b + i] < 200) c++;
      rows.push(c);
    }
    // 从 y=700 往下找第一条连续 5 行为空的带（主体与水印的分界）
    let cut = -1;
    for (let y = 700; y < H - 5; y++) {
      let ok = true;
      for (let k = 0; k < 5; k++) if (rows[y + k] > 2) { ok = false; break; }
      if (ok) { cut = y; break; }
    }
    if (cut < 0) return { ok: false, reason: '找不到主体/水印分界（疑似满屏水印图）' };
    if (cut < 560) return { ok: false, reason: `主体过小（分界 y=${cut}）` };
    return { ok: true, reason: `主体占比正常（分界 y=${cut}）`, cut };
  } finally { try { fs.unlinkSync(tmp); } catch (e) {} }
}

console.log(`生图主题: ${themeId}  模型: ${MODEL}`);
const only = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
for (let sym = 0; sym < theme.symbols.length; sym++) {
  if (only && !only.includes(sym)) continue;
  try { await genOne(sym, theme.symbols[sym]); }
  catch (e) { console.error(`  [${themeId}] sym ${sym} 失败: ${e.message}`); }
}
console.log('生图完成。接下来运行：python3 tools/trim-icons.py ' + themeId);
