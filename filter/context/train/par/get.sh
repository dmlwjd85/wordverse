#!/bin/bash
cd /home/claude/eval/par
O=https://object.pouta.csc.fi
for f in OPUS-CCMatrix/v1/moses/ja-ko OPUS-CCMatrix/v1/moses/ko-zh OPUS-WikiMatrix/v1/moses/ja-ko OPUS-WikiMatrix/v1/moses/ko-zh; do
  n=$(echo $f | tr / _); curl -sSL -C - --retry 5 -m 3000 -o $n.zip $O/$f.txt.zip && echo "$(date +%T) $n $(du -h $n.zip | cut -f1)"
done; echo 끝
