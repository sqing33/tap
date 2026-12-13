#!/usr/bin/env python3
"""tools/trim-icons.py —— 1024² 白底源图 → 256px 透明底 WebP 棋子符号。

背景：新素材由 mcode-tools generate_image 产出，**白底、无水印、无 alpha 通道**。
      所以不再需要旧版「裁掉底部水印带 → 找主体与水印的空白分界行」那套逻辑。

关键坑（务必照做，踩过）：
  1. **不能固定 colorkey 参数**。青花瓷大量白釉留白，固定阈值会把主体白釉一起抠掉
     （实测 sym0 梅瓶「瓶身被挖空、上下被切平」）。
     → 逐枚网格搜索 sim ∈ {0.06,0.08,0.10,0.12,0.14}，用三个指标自动选优：
       · 触边像素必须 = 0（否则主体被裁切）
       · 内部透明洞行数最少（否则被抠穿）
       · 不透明像素占比落在 4%~68%
  2. **主体接近占满画布时**，`side = max(bw,bh) + pad*2` 会超出画布导致底部被切。
     → side = min(W, ...) 兜底；提示词侧也应留足白边。
  3. **「内部洞」不等于破损**。青花瓷本身有镂空结构（回纹/冰裂/灯笼骨架），
     那是设计特征。判定「抠穿 vs 设计镂空」要用棋盘格背景图目视，不只看洞数。
"""
import subprocess, sys, os, glob

ALPHA_TH = 232      # 主体判定阈值（比 236 略严，避免把浅阴影算进主体框）
OUT = 256
PAD_RATIO = 0.05    # 主体框外扩比例
CORNER_MIN = 245   # 源图四角亮度下限（低于此说明有投影/灰底）
SIMS = [(0.06, 0.03), (0.08, 0.04), (0.10, 0.05), (0.12, 0.06), (0.14, 0.07)]


def ffmpeg(args):
    subprocess.run(['ffmpeg', '-y', '-v', 'error'] + args, check=True)


def probe_size(src):
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0',
         '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src],
        capture_output=True, text=True, check=True).stdout.strip()
    w, h = out.split(',')
    return int(w), int(h)


def to_rgb(src, raw):
    ffmpeg(['-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', raw])


def to_rgba(src, raw):
    ffmpeg(['-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgba', raw])


def subject_box(src, raw, W, H):
    """按非白像素求主体外接框（限定全图，不再有水印带限制）。"""
    to_rgb(src, raw)
    d = open(raw, 'rb').read()
    minx, miny, maxx, maxy = W, H, -1, -1
    for y in range(H):
        b = y * W * 3
        for x in range(W):
            o = b + x * 3
            if d[o] < ALPHA_TH or d[o + 1] < ALPHA_TH or d[o + 2] < ALPHA_TH:
                if x < minx: minx = x
                if x > maxx: maxx = x
                if y < miny: miny = y
                if y > maxy: maxy = y
    return (minx, miny, maxx, maxy)


def corner_min(src, raw, W, H):
    to_rgb(src, raw)
    d = open(raw, 'rb').read()
    def at(x, y):
        o = (y * W + x) * 3
        return min(d[o], d[o + 1], d[o + 2])
    return min(at(3, 3), at(W - 4, 3), at(3, H - 4), at(W - 4, H - 4))


def metrics(webp, raw):
    """返回 (触边像素, 内部洞行数, 不透明像素数)"""
    to_rgba(webp, raw)
    d = open(raw, 'rb').read()
    W = OUT
    def A(x, y):
        return d[(y * W + x) * 4 + 3]
    touch = 0
    for k in range(W):
        if A(k, 0) > 128 or A(k, W - 1) > 128 or A(0, k) > 128 or A(W - 1, k) > 128:
            touch += 1
    holes = 0
    for y in range(W):
        xs = [x for x in range(W) if A(x, y) > 128]
        if len(xs) > 2 and len(xs) < (xs[-1] - xs[0] + 1) * 0.6:
            holes += 1
    opaque = sum(1 for i in range(3, len(d), 4) if d[i] > 128)
    return touch, holes, opaque


def trim_one(src, dst, verbose=True):
    raw = '/tmp/_trim_probe.raw'
    W, H = probe_size(src)

    cmin = corner_min(src, raw, W, H)
    if cmin < CORNER_MIN:
        if verbose:
            print(f'  !! {os.path.basename(src)}: 背景不够白（四角 {cmin} < {CORNER_MIN}），跳过')
        return False

    x0, y0, x1, y1 = subject_box(src, raw, W, H)
    if x1 < 0:
        if verbose:
            print(f'  !! {os.path.basename(src)}: 未检出主体')
        return False

    bw, bh = x1 - x0 + 1, y1 - y0 + 1
    pad = int(max(bw, bh) * PAD_RATIO)
    side = max(bw, bh) + pad * 2
    if side > W:                      # 主体几乎占满 → 退回主体尺寸，避免越界裁切
        side = min(W, max(bw, bh))
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    sx = max(0, min(W - side, cx - side // 2))
    sy = max(0, min(W - side, cy - side // 2))

    best = None
    for sim, blend in SIMS:
        vf = f'crop={side}:{side}:{sx}:{sy},colorkey=0xFFFFFF:{sim}:{blend},scale={OUT}:{OUT}:flags=lanczos'
        tmp = '/tmp/_trim_try.webp'
        ffmpeg(['-i', src, '-vf', vf, '-c:v', 'libwebp', '-quality', '92', tmp])
        touch, holes, opaque = metrics(tmp, raw)
        if touch == 0 and 1300 < opaque < 45000:
            if best is None or holes < best[1]:
                best = (sim, blend, holes, touch, opaque)

    if best is None:
        if verbose:
            print(f'  !! {os.path.basename(src)}: 未找到合格抠图参数')
        return False

    sim, blend, holes, touch, opaque = best
    vf = f'crop={side}:{side}:{sx}:{sy},colorkey=0xFFFFFF:{sim}:{blend},scale={OUT}:{OUT}:flags=lanczos'
    ffmpeg(['-i', src, '-vf', vf, '-c:v', 'libwebp', '-quality', '92', dst])
    if verbose:
        print(f'  {os.path.basename(src):26s} 四角{cmin} 主体{bw}x{bh} side={side} '
              f'sim={sim} 洞={holes} 触边={touch} 占比={round(100 * opaque / (OUT * OUT))}% '
              f'-> {os.path.getsize(dst) // 1024}.1fKB')
    return True


if __name__ == '__main__':
    theme = sys.argv[1] if len(sys.argv) > 1 else 'porcelain'
    outdir = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'themes', theme)
    os.makedirs(outdir, exist_ok=True)
    srcs = sorted(glob.glob(f'/tmp/icon_raw_{theme}_*.jpg') + glob.glob(f'/tmp/icon_raw_{theme}_*.png'),
                  key=lambda p: int(p.rsplit('_', 1)[1].split('.')[0]))
    if not srcs:
        print(f'没有源图: /tmp/icon_raw_{theme}_*.jpg')
        sys.exit(1)
    ok = 0
    for s in srcs:
        sym = int(s.rsplit('_', 1)[1].split('.')[0])
        if trim_one(s, os.path.join(outdir, f'{sym}.webp')):
            ok += 1
    print(f'完成 {ok}/{len(srcs)} -> {outdir}')
