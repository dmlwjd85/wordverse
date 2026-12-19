"""Validate split integrity and counts for this snapshot, without collecting user input."""
from corpus21 import read, base, key, amb
from collections import Counter
from pathlib import Path
import hashlib
fresh=read('fresh21.json')
existing=read(base/'check.json')
keys=lambda xs:{key(row[0]) for row in xs}
new=keys(fresh)
old=keys(existing)
assert len(new)==len(fresh)==784
assert hashlib.sha256(Path('fresh21.json').read_bytes()).hexdigest()=='4914d39e5d848b6f909289d2930361169676adcdb1c495d313c5fd9b0ecaaef9'
assert not new & old
assert sum(w in amb for s,w,*_ in existing)==5923
train=read('training21.json')
assert len({(key(s),w) for s,w,*_ in train})==len(train)
assert not keys(train) & (old | new)
assert not keys(read(base/'train.json')) & new
assert not keys(read(base/'background.json')) & new
assert all(h in amb[w] for s,w,h,_ in train)
prior=keys(read(base/'train.json'))|keys(row for row in read(base/'background.json') if row[2])
assert (len(prior),len(prior & keys(train)),len(keys(train)-prior))==(21297,21187,84596)
print('distinct',len(keys(train)),'spellings',len(set(row[1] for row in train)),Counter(row[-1] for row in train))
