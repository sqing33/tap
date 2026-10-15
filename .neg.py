import re, glob, os
os.chdir('/home/sqing/Codes/tap/tap2/02-游戏方案')
neg = ['禁止','严禁','不得','不含','不涉及','无','避免','排除','不要','不能','非','屏蔽','禁','规避','不使用','不做','红线','不予','不做为']
bad = []
for f in sorted(glob.glob('*.md')):
    t = open(f, encoding='utf8').read()
    for kw in ['提现','抽奖','博彩','网赚','现金奖励','轮盘','博彩']:
        for m in re.finditer(kw, t):
            s = max(0, m.start()-70)
            seg = t[s:m.start()+40].replace(chr(10),' ')
            if not any(k in seg for k in neg):
                bad.append(f + ' | ' + kw + ' | ' + seg)
print('non-negated mentions:', len(bad))
for b in bad[:40]: print(b)
