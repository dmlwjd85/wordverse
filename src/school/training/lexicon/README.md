# 일반 어휘 확장

비춤 사전 2.1의 추천과 검색에만 쓰는 보조 사전입니다. 학습 과정, 검수한 본문, 색상 등급, 개인 기록을 갱신하지 않습니다.

## 다시 만들기

Python 3.12에서 사전 경로를 지정합니다. 원자료의 배포처와 이용 조건은 ../../NOTICE.txt, 파일 해시는 ../next/inputs.sha256에 있습니다. 국립국어원 한국어기초사전과 표준국어대사전의 2026년 배포본을 풀어 놓고 국어 사용 빈도 조사 2의 일반어휘통계.txt를 UTF-8로 변환합니다. 아래 CACHE는 버전 관리 폴더 밖의 임시 JSON 경로로 정합니다.

```sh
export RAW=/path/to/raw
export FREQ=/path/to/freq.tsv
export CACHE=/path/to/work/nouns.json
python src/school/training/lexicon/extract.py
python src/school/training/lexicon/compile.py
npm test -- src/school
```

한국어기초사전 명사에 빈도표와 일치하는 표준국어대사전 일반 명사를 더합니다. 발음과 한자가 일대일로 맞고 모든 음절의 한자와 색이 등록된 항목만 담습니다. 기존 어휘와 수동 보충 어휘를 덮어쓰지 않습니다. 다의어는 같은 한자 표기당 대표 풀이 하나만 사용하며 일부 뜻은 빠질 수 있습니다. 뜻 후보가 여럿이면 앞뒤의 구 단서와 표기별 출현 빈도로 정렬합니다. 고유어, 대명사, 활용형과 충돌하거나 관측 빈도가 낮은 일부 항목은 직접 검색에서만 제공합니다.

등록 여부, 본문에서 목표 위치를 인식했는지, 선택한 한자가 맞았는지는 따로 집계해야 합니다. 같은 사전에서 뽑은 예문 대조는 내부 회귀 검사입니다. 실사용 정확도 검증을 대신하지 않습니다.

비춤 렌즈를 포함하는 앱에서는 같은 CACHE로 python src/school/training/lexicon/lens.py를 실행하면 짧은 한글 인식 결과 대조에 쓰는 표기 목록도 재생성됩니다.
