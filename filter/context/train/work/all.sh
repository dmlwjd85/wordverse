set -e
cd /home/claude/eval/work
python3 build_inv.py | cut -c1-70 | head -1
node keys.mjs | head -1
python3 can.py | cut -c1-20
if [ "$1" = full ]; then
  python3 nv.py > /dev/null; python3 nvout.py | head -1
  node ../test/refused.mjs | cut -c1-20
  python3 conflict.py | tail -2 | head -1 | cut -c1-80
  python3 longs.py | head -1
  python3 natives.py | tail -1
  node sample1.mjs | tail -1
  python3 label1.py | tail -1
  mv stage1_lab.tsv stage1m_lab.tsv
  cat stage1m_lab.tsv stage1b_lab.tsv > stage1_lab.tsv
  node dump_st1.mjs
fi
node dump_pos.mjs; node dump_lab.mjs; node dump_unl.mjs
python3 train.py; python3 export.py > export.log; tail -2 export.log | head -1
cd ../test; node new.mjs | head -1; node terms.mjs > t.txt; grep "교과 낱말" t.txt
