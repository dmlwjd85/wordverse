#!/bin/bash
# 리눅스에서 가짜 화면을 세우고 시험한다. Xvfb, openbox, picom, xdotool, imagemagick, 한글 글꼴이 필요하다.
#   test/linux.sh check [배율]   → 색이 올라오는지, 쪽을 넘기면 따라오는지 (check.mjs)
#   test/linux.sh fresh          → 새로 나타난 글자, 끈 뒤에 남는 글자, 뜻풀이 (fresh.mjs). BICHUM_GHOST=1이면 우리 색이 화면 그림에 안 잡히는 윈도우처럼
#   test/linux.sh idle           → 가만히 있을 때 쓰는 힘
#   test/linux.sh hands          → 단축키, 동그란 단추, 설정 창, 네모로 고르기를 마우스와 글쇠로 눌러 본다
here=$(cd "$(dirname "$0")" && pwd); app=${APP:-$here/..}; run=$here/run; mkdir -p $run
electron="$here/../node_modules/electron/dist/electron --no-sandbox"
if [ -z "$STAGE" ]; then
  export STAGE=1 DISPLAY=:$((90 + RANDOM % 500))
  Xvfb $DISPLAY -screen 0 ${SIZE:-1920x1080}x24 +extension Composite +extension RANDR >/dev/null 2>&1 & X=$!; sleep .6
  openbox >/dev/null 2>&1 & O=$!
  picom --backend xrender --no-fading-openclose --config /dev/null >/dev/null 2>&1 & P=$!; sleep .6
  "$0" "$@"; code=$?
  kill $P $O $X 2>/dev/null; wait 2>/dev/null; exit $code
fi
data=$(mktemp -d); echo '{"met":true}' > $data/settings.json
if [ "$1" = check ]; then
  BICHUM_DATA=$data BICHUM_OUT=${OUT:-$run} BICHUM_TEST=$here/check.mjs timeout 110 $electron ${2:+--force-device-scale-factor=$2} $app > $run/check.log 2>&1
  code=$?; grep "PASS\|FAIL\|시험 오류\| note " $run/check.log | cut -c1-420; exit $code
fi
if [ "$1" = fresh ]; then
  [ -n "$BICHUM_GHOST" ] && export BICHUM_PROBE=1
  BICHUM_DATA=$data BICHUM_OUT=${OUT:-$run} BICHUM_TEST=$here/fresh.mjs timeout ${LIMIT:-900} $electron ${2:+--force-device-scale-factor=$2} $app > ${OUT:-$run}/fresh.log 2>&1
  code=$?; grep "^PASS\|^FAIL\|^방식\|시험 오류\| note " ${OUT:-$run}/fresh.log | cut -c1-600; exit $code
fi
if [ "$1" = idle ]; then
  BICHUM_DATA=$data BICHUM_OUT=$run BICHUM_TEST=$here/idle.mjs timeout 90 $electron $app > $run/idle.log 2>&1; grep '^쉬는\|시험 오류' $run/idle.log; exit
fi
BICHUM_DATA=$data BICHUM_OUT=$run BICHUM_TEST=$here/hands.mjs $electron $app > $run/hands.log 2>&1 & E=$!
sleep 7
step=0; bad=0
# want 이름 '설정에 있어야 할 글'
want(){ import -window root $run/hands-$((step++)).png; if tr -d '\n ' < $data/settings.json | grep -qF -- "$2"; then echo "PASS $1"; else bad=1; echo "FAIL $1 $(tr -d '\n ' < $data/settings.json)"; fi; }
spot(){ grep '^자리' $run/hands.log | tail -1 | python3 -c "import sys,json;b=json.loads(sys.stdin.read()[3:]).get('$1');print(*(b or [0,0,0,0]))"; }
click(){ xdotool mousemove $1 $2; sleep .25; xdotool click 1; sleep ${3:-1}; }
xdotool key ctrl+alt+b; sleep 1.2; want '단축키로 끔' '"on":false'
xdotool key ctrl+alt+b; sleep 2; want '단축키로 켬' '"on":true'
read x y w h <<< $(spot '비춤 단추')
click $((x+29)) $((y+29)); want '단추로 끔' '"on":false'
click $((x+29)) $((y+29)) 2; want '단추로 켬' '"on":true'
xdotool mousemove $((x+29)) $((y+29)) mousedown 1; for i in 1 2 3 4 5 6 7 8; do xdotool mousemove $((x+29-i*200)) $((y+29+i*30)); sleep .06; done; xdotool mouseup 1; sleep 1; want '단추를 왼쪽으로 옮김' '"side":"left"'
read x y w h <<< $(spot '비춤 필터'); P(){ click $((x+$1)) $((y+$2)) $3; }
P 184 317 1.2; xdotool mousemove 70 340 mousedown 1; for i in 1 2 3 4 5 6; do xdotool mousemove $((70+i*100)) $((340+i*40)); sleep .05; done; sleep .3; xdotool mouseup 1; sleep 3; want '네모로 고름' '[70,340,670,580]'
P 184 317; xdotool key Escape; sleep .8; want '고르다가 Esc' '[70,340,670,580]'
P 69 317 2.5; want '화면 전체로 되돌림' '"areas":{}'
P 507 481; want '단추 숨김' '"bubble":false'
P 507 481; want '단추 다시 띄움' '"bubble":true'
P 507 555; want '글자 아래 뜻 끔' '"note":false'
P 507 625; want '뜻 보기 끔' '"card":false'
P 507 700; want '함께 시작 끔' '"boot":false'
P 455 418; xdotool key ctrl+alt+k; sleep 1; want '단축키 바꿈' '"key":"Control+Alt+K"'
xdotool key ctrl+alt+k; sleep 1; want '새 단축키로 끔' '"on":false'
P 490 45 1.5; want '설정 창에서 켬' '"on":true'
kill $E; wait $E 2>/dev/null; exit $bad
