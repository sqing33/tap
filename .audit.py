import re, glob, os
os.chdir('/home/sqing/Codes/tap/tap2/02-游戏方案')
files = sorted(glob.glob('*.md'))
print('%-26s %7s %6s %6s %4s %5s %6s' % ('file','bytes','han','prose','ch','ad4%','truth'))
for f in files:
    t = open(f, encoding='utf8').read()
    han = len(re.findall(r'[\u4e00-\u9fff]', t))
    t2 = re.sub(r'```.*?```', '', t, flags=re.S)
    t2 = chr(10).join(l for l in t2.split(chr(10)) if not l.strip().startswith('|'))
    prose = len(re.findall(r'[\u4e00-\u9fff]', t2))
    ch = len(re.findall(r'^## \d+\.', t, flags=re.M))
    m = re.search(r'^## 4\..*?(?=^## 5\.)', t, flags=re.S|re.M)
    ad = len(re.findall(r'[\u4e00-\u9fff]', m.group(0))) if m else 0
    adpct = int(round(100.0*ad/han)) if han else 0
    truth = len(re.findall('真值表', t))
    print('%-26s %7d %6d %6d %4d %5d %6d' % (f, os.path.getsize(f), han, prose, ch, adpct, truth))
