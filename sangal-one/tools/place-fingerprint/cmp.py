import sys, re
def load(f):
    d = {}
    for l in open(f).read().split('\n'):
        if not l: continue
        t = l.split(' ')
        k = ' '.join(t[:2]) if t[0] in ('QH', 'floor') else t[0]
        d[k] = l
    return d
olds = [load(f) for f in ('old1.txt', 'old2.txt', 'old3.txt')]
new = load(sys.argv[1] if len(sys.argv) > 1 else 'new.txt')
skip_top = set(); noisy = set()
for o in olds[1:]:
    for k in set(o) | set(olds[0]):
        if o.get(k) != olds[0].get(k):
            top = k.split('/')[0]
            if top.startswith('S'): skip_top.add(top)
            else: noisy.add(k)
def keep(k):
    top = k.split('/')[0]
    if top.startswith('S') and top[1:].isdigit() and (top in skip_top or int(top[1:]) >= 1656 or top == 'S0'): return False
    return True
def norm(k, l): return re.sub(r'map=\S+', 'map=*', l) if k in noisy else l
out = []
for k in sorted(set(olds[0]) | set(new)):
    if not keep(k): continue
    a, b = olds[0].get(k), new.get(k)
    if a is None or b is None or norm(k, a) != norm(k, b):
        out.append('< ' + str(a)); out.append('> ' + str(b))
print('differences', len(out) // 2, 'noisy paths', len(noisy))
open('real.txt', 'w').write('\n'.join(out))
