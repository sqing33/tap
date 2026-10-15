import re, glob, os
os.chdir('/home/sqing/Codes/tap/tap2/02-游戏方案')
pats = {
  '4300万MAU': r'4[,.，]?300\s*万',
  '提现': r'提现',
  '现金奖励': r'现金奖励|现金提现|网赚',
  '抽奖博彩': r'抽奖|博彩|轮盘|六合彩|老虎机',
  '评价挂钩': r'(评价|评分|好评|五星).{0,6}(奖励|返还|赠送|领取|获得)',
  'destroy激励': r'(createRewardedVideoAd[\s\S]{0,400}?destroy)',
  '适当若干': r'适当|若干',
}
for f in sorted(glob.glob('*.md')):
    t = open(f, encoding='utf8').read()
    hits = []
    for k, p in pats.items():
        n = len(re.findall(p, t))
        if n: hits.append(k + '=' + str(n))
    print('%-24s %s' % (f, ', '.join(hits) if hits else 'CLEAN'))
