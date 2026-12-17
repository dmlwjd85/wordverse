# 비춤 언어 엔진 2.0 베타 1

판별 대상은 문장 안에서 특정 위치에 있는 한자어의 한자 표기다. 같은 한자 안의 다른 뜻과 학습 성과를 시험한 수치는 포함하지 않는다.

## 모델 재생성

Python 3.12와 pyarrow 26, 프로젝트의 npm 의존성을 사용한다. 자료는 저장소 밖에서 처리하고 원문, 사용자 문장, 검수 기록을 앱에 넣지 않는다. 저장소 루트에서 다음을 실행한다. CORPUS에는 자료를 별도로 준비한 절대 경로를 지정한다.

```sh
node src/school/training/evaluate.mjs "$CORPUS"
ROOT="$PWD"
cd "$CORPUS"
sha256sum --check "$ROOT/src/school/training/SHA256SUMS"
python3 "$ROOT/src/school/training/sources.py"
python3 "$ROOT/src/school/training/split.py"
python3 "$ROOT/src/school/training/sample.py"
python3 "$ROOT/src/school/training/train.py"
cp context-v2.json "$ROOT/src/school/data/"
cd "$ROOT"
node src/school/training/evaluate.mjs "$CORPUS" check
npm test
npm run build
node src/school/offline/build.mjs "$CORPUS/Bichum.html"
```

- krdict.tar.gz, stdict.tar.gz는 2019년 국립국어원 한국어기초사전, 표준국어대사전 XML 미러다. NOTICE.txt와 SHA256SUMS 참조. spellcheck-ko/korean-dict-nikl-krdict 커밋 e7249562dca526461a347eb2cc5a2e67a17c4488, spellcheck-ko/korean-dict-nikl-stdict 커밋 3bac283568a6a2ef5e2645a752fd011de56893a2. 미러의 아카이브 경로명이 달라지면 해시가 달라질 수 있다. 변경된 자료는 확인 후 새 판으로 재평가한다.
- wiki0.parquet, wiki1.parquet은 [한국어 위키백과 기여자, 2025-06-11 덤프, Chang-Su 재구성](https://huggingface.co/datasets/Chang-Su/ko-wiki-250611/tree/948314f88dc5beefbb8191495fce2e8e6f37577a/data)의 두 조각이다. CC BY-SA 4.0. 문장 분할, 중복 제거, 원어 대조와 빈도 계산을 거쳤다. 모델에 문장 원문은 들어가지 않는다.
- 사전 예문·구 표현 12,603건, 위키백과의 한자 병기 8,703건을 연결했다. 35만 문장은 한자가 병기된 문장을 포함하는 배경 빈도 표본이다. 예문 35만 건에 대한 뜻 검수는 미완료다.
- 원문 겹침은 문장부호·공백 제거 후 제외한다. 평가 30,000건 중 4어절 이상 26,797건. 표준국어대사전의 긴 예문과 일부 대화를 평가로 분리했다. 표제어와 정의는 사전 구축에 공용으로 쓰며 평가 결과를 보며 규칙을 조정했다. 새 자료에 대한 독립 인증으로 인용하지 않는다.
- 서로 다른 문맥 단서가 둘 이상이고 점수 합이 16 이상일 때 한자를 추천한다. 단서가 충돌하면 보류한다. 점수는 확률이 아니다. 직접 지정한 문맥 규칙과 연어를 우선한다. 2.0에서는 조사 한 개 또는 단일 과목명만으로 뜻을 정하지 않는다.
- 오프라인 사전은 dist/engine/에서 HTTPS 또는 localhost로 제공한다. 별도 전용 범위에서 사전·아이콘·설치 정보만 캐시한다. 기존 학습 화면과 회원·로그인 응답은 이 캐시의 대상이 아니다. 독립 파일은 확정 사전의 동봉본을 사용한다. 서비스 워커가 필요한 홈 화면 설치는 웹 버전에서 지원한다.
