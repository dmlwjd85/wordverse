import collections,sys
rows=[l.rstrip('\n').split('\t') for l in open('/home/claude/eval/work/usr_pred.tsv')]
g=collections.defaultdict(list)
for k,h,p,eng,tail,ctx in rows:
    if len(k)>1 and not k.endswith('~'):
        e=eng.split(':')
        ek=e[1].rstrip('~') if len(e)>1 and e[0]==k else ('('+eng+')' if eng!='-' else '-')
        g[(k,h,ek)].append((float(p),ctx))
tot=sum(map(len,g.values()));sm=sum(len(v) for (k,h,e),v in g.items() if h==e or (h in('0','✗') and e=='-'))
print('두 글자 이상 자리',tot,'같음',sm)
n=0
for (k,h,e),v in sorted(g.items(),key=lambda x:-len(x[1])):
    if h==e or (h in('0','✗') and e=='-') or (e[0]=='(' and h in e):continue
    n+=1
    if n>int(sys.argv[1]):break
    print(k,h,'←',e,len(v),'|',' ‖ '.join(f'{p:.2f} {c[max(0,c.index("⟦")-14):c.index("⟧")+12]}' for p,c in v[:2]))
