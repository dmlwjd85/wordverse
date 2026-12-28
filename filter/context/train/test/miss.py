import collections,sys
R=[l.rstrip('\n').split('\t') for l in open('recall.tsv')]
want=sys.argv[1].split(',');th=float(sys.argv[2]) if len(sys.argv)>2 else .6
for lv in want:
    rows=[r for r in R if r[3]==lv and int(r[5])<int(r[4])*th and int(r[4])>=2]
    print('==',lv,len(rows))
    for r in rows:print(' ',r[0],r[1],r[2],f'{r[5]}/{r[4]}',r[7][:26],'|',r[9] if len(r)>9 else '')
