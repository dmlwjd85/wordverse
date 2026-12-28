#!/bin/bash
# 큰 말뭉치 받기. 끊기면 이어 받는다.
cd /home/claude/eval/big
B=https://huggingface.co/datasets
get(){ [ -f "$2.ok" ] && return; for i in 1 2 3 4 5 6; do curl -sSL -C - --retry 5 -m 3000 -o "$2" "$1" && { touch "$2.ok"; echo "$(date +%T) 받음 $2 $(du -h $2 | cut -f1)"; return; }; sleep 5; done; echo "실패 $2"; }
(cd /home/claude/eval/nikl/repo && git sparse-checkout add opendict >/dev/null 2>&1; ls opendict | wc -l; du -sh opendict; echo "$(date +%T) 우리말샘")
get $B/HuggingFaceFW/fineweb-2/resolve/main/data/kor_Hang/train/004_00004.parquet fw4.parquet
get $B/HuggingFaceFW/fineweb-2/resolve/main/data/kor_Hang/train/004_00003.parquet fw3.parquet
echo 끝
