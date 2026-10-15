import re, glob, os
os.chdir('/home/sqing/Codes/tap/tap2/02-游戏方案')
for f in sorted(glob.glob('*.md')):
    t = open(f, encoding='utf8').read()
    print('##### ' + f)
    head = chr(10).join(t.split(chr(10))[:14])
    print(head)
    print('--- ch12 tail ---')
    m = re.search(r'^## 12\..*', t, flags=re.S|re.M)
    if m: print(m.group(0)[:700])
    print()
