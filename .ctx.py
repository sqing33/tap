import re, glob, os
os.chdir('/home/sqing/Codes/tap/tap2/02-游戏方案')
print('=== destroy near createRewardedVideoAd ===')
for f in sorted(glob.glob('*.md')):
    t = open(f, encoding='utf8').read()
    for m in re.finditer(r'createRewardedVideoAd[\s\S]{0,400}?destroy', t):
        seg = m.group(0).replace(chr(10),' ')
        neg = any(k in seg for k in ['不调用','不要','禁止','无需','不做','不得','不能','不销毁','不 destroy','不尝试'])
        print(f, 'NEGATED' if neg else '!!! POSITIVE !!!', '|', seg[-160:])
print()
print('=== 评价挂钩 context sample (01) ===')
t = open('01-深夜面馆.md', encoding='utf8').read()
for m in re.finditer(r'.{60}(评价|评分).{0,8}(奖励|返还|赠送|领取|获得).{0,40}', t):
    print('|', m.group(0).replace(chr(10),' '))
