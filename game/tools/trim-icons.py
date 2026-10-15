#!/usr/bin/env python3
"""tools/trim-icons.py —— 1024² 源图 → 128px 透明底 WebP 棋子符号。

背景：NAS 网关的生图模型在图底部带 '日日新sensenova' 水印，且
      主体与水印之间没有透明间隙，固定坐标裁剪会切掉主体。
做法：裁掉底部水印带 → 按 alpha/背景色自动外接框 → 白底转透明 → 缩放。
"""
import subprocess, sys, os, glob

W = H = 1024
ALPHA_TH = 24
OUT = 128

def ffmpeg(args):
    subprocess.run(['ffmpeg', '-y', '-v', 'error'] + args, check=True)

def to_rgba(src, raw):
    ffmpeg(['-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgba', raw])

def box_of_alpha(src, raw, y_limit=H):
    to_rgba(src, raw)
    d = open(raw, 'rb').read()
    minx, miny, maxx, maxy = W, y_limit, -1, -1
    for y in range(y_limit):
        b = y * W * 4
        for x in range(W):
            if d[b + x * 4 + 3] > ALPHA_TH:
                if x < minx: minx = x
                if x > maxx: maxx = x
                if y < miny: miny = y
                if y > maxy: maxy = y
    return d, (minx, miny, maxx, maxy)

def box_of_nonwhite(src, raw, y_limit):
    """纯白底图：按非白像素求外接框（限定 y<y_limit 以避开水印带）"""
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src,
                    '-f', 'rawvideo', '-pix_fmt', 'rgb24', raw], check=True)
    d = open(raw, 'rb').read()
    minx, miny, maxx, maxy = W, y_limit, -1, -1
    for y in range(y_limit):
        b = y * W * 3
        for x in range(W):
            o = b + x * 3
            if d[o] < 236 or d[o + 1] < 236 or d[o + 2] < 236:
                if x < minx: minx = x
                if x > maxx: maxx = x
                if y < miny: miny = y
                if y > maxy: maxy = y
    return (minx, miny, maxx, maxy)

def detect_cut(src):
    """找主体与底部水印之间的全空白分界行（与 gen-icons.mjs 的自检同一判据）。
    生图时若写下了 <src>.cut 则直接采用。"""
    sidecar = src + '.cut'
    if os.path.exists(sidecar):
        try: return int(open(sidecar).read().strip())
        except ValueError: pass
    raw = '/tmp/_cut_probe.raw'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src,
                    '-f', 'rawvideo', '-pix_fmt', 'gray', raw], check=True)
    d = open(raw, 'rb').read()
    rows = []
    for y in range(H):
        b = y * W
        rows.append(sum(1 for i in range(W) if d[b + i] < 200))
    for y in range(700, H - 5):
        if all(rows[y + k] <= 2 for k in range(5)):
            return y
    return 952

def trim_one(src, dst, pad=0.03):
    probe = '/tmp/_trim_probe.raw'
    band = detect_cut(src)
    # 先判断是否透明底（有透明像素）或白底
    to_rgba(src, probe)
    d = open(probe, 'rb').read()
    total = W * H
    transparent = sum(1 for i in range(3, len(d), 4) if d[i] < 250)
    has_alpha = transparent > total * 0.05

    if has_alpha:
        d2, box = box_of_alpha(src, probe, band)
        x0, y0, x1, y1 = box
        key = None
    else:
        box = box_of_nonwhite(src, probe, band)
        x0, y0, x1, y1 = box
        key = ['colorkey=0xFFFFFF:0.10:0.05']

    if x1 < 0:
        print(f'  !! {os.path.basename(src)}: 无主体'); return False

    bw, bh = x1 - x0 + 1, y1 - y0 + 1
    p = int(max(bw, bh) * pad)
    x0 = max(0, x0 - p); y0 = max(0, y0 - p)
    x1 = min(W - 1, x1 + p); y1 = min(band - 1, y1 + p)
    bw, bh = x1 - x0 + 1, y1 - y0 + 1
    side = max(bw, bh)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    sx = max(0, min(W - side, cx - side // 2))
    sy = max(0, min(H - side, cy - side // 2))
    if sx + side > W: sx = W - side
    if sy + side > H: sy = H - side

    vf = f'crop={side}:{side}:{sx}:{sy}'
    if key: vf += ',' + key[0]
    vf += f',scale={OUT}:{OUT}:flags=lanczos'
    ffmpeg(['-i', src, '-vf', vf, '-c:v', 'libwebp', '-quality', '90', dst])
    mode = 'alpha' if has_alpha else 'white-key'
    print(f'  {os.path.basename(src):26s} {mode} band={band} box=({x0},{y0})-({x1},{y1}) '
          f'{bw}x{bh} side={side} -> {os.path.getsize(dst)//1024}.1fKB')
    return True

if __name__ == '__main__':
    theme = sys.argv[1] if len(sys.argv) > 1 else 'zodiac'
    outdir = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'themes', theme)
    os.makedirs(outdir, exist_ok=True)
    srcs = sorted(glob.glob(f'/tmp/icon_raw_{theme}_*.png'),
                  key=lambda p: int(p.rsplit('_', 1)[1].split('.')[0]))
    if not srcs:
        print(f'没有源图: /tmp/icon_raw_{theme}_*.png'); sys.exit(1)
    ok = 0
    for s in srcs:
        sym = int(s.rsplit('_', 1)[1].split('.')[0])
        if trim_one(s, os.path.join(outdir, f'{sym}.webp')): ok += 1
    print(f'完成 {ok}/{len(srcs)} -> {outdir}')
