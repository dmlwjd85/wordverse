# 자료를 묶고 엔진을 만들고 시험지 셋을 잰다
set -e
cd /home/claude/eval/w10 && python3 export.py > export.log && cp data.json /home/claude/ctx/data.json
cd /home/claude/ctx && node build/run.mjs /home/claude/eval/ten/new/ > /dev/null
cd /home/claude/eval/test
for s in lessons lessons2 lessons3; do SHEET=/home/claude/eval/test/$s.txt node glue.mjs 1 > n_$s.txt; echo "$s 옛: $(grep 이음 o_$s.txt | cut -d: -f2 | cut -c1-230)"; echo "$s 새: $(grep 이음 n_$s.txt | cut -d: -f2 | cut -c1-230)"; diff <(grep -P '\t' o_$s.txt | sort) <(grep -P '\t' n_$s.txt | sort) || true; done
