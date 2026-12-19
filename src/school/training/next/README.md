# 비춤 사전 2.1 오프라인 추천 실험

## 사용 범위

설치용 파일과 추천 모델은 기기 안에서 실행된다. 예문 원문을 검색하거나 사용자가 입력한 문장을 추가 학습하지 않는다. 추천은 비춤 사전과 비춤 필터에 적용된다. 비춤 어휘와 비춤 픽쳐북의 수업 판정과 확정 사전은 별도 인덱스를 사용한다. 같은 한자를 쓰는 여러 개념의 정답률은 여기서 평가하지 않았다.

## 재생성

기존 2.0 자료 절차는 상위 README.md에 있다. 2.0의 train.json, background.json, check.json, context-v2.json을 V2_DATA에 준비한다. 새로 만든 빈 작업 폴더를 NEXT에 지정한다. 두 경로 모두 절대 경로다. 다음 명령은 저장소 최상위에서 시작한다. 비춤 어휘 소스 패키지는 사전과 확장 모듈만 포함하며 2.0 입력 준비 시 전체 앱 빌드는 생략할 수 있다. Node.js 24, Python 3.12 환경에서 실행했다. 모델 학습에 필요한 파이썬 의존성은 별도 가상 환경에 설치한다.

1. https://codeload.github.com/spellcheck-ko/korean-dict-nikl/tar.gz/42c0d01889f34536e9cf94fe57f62bd2055b1bde 파일을 NEXT/nikl.tgz에 저장한다.
2. 국립국어원 국어 사용 빈도 조사 2 공개 압축 파일의 일반어휘통계.txt를 UTF-16에서 UTF-8로 변환해 NEXT/freq.tsv에 저장한다. 줄바꿈은 유지한다. 출처 및 이용 조건은 ../../NOTICE.txt에 있다.
3. 검증과 학습을 실행한다. 원자료는 저장소와 배포 파일에 포함하지 않는다.

```sh
set -eu
ROOT="$PWD"
P="$ROOT/src/school/training/next"
export V2_DATA NEXT PYTHONHASHSEED=42 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=3
python -m pip install -r "$P/requirements.txt"
node "$P/benchmark.mjs" "$NEXT" "$V2_DATA" export
(cd "$V2_DATA" && sha256sum -c "$P/validation.sha256")
cd "$NEXT"
sha256sum -c "$P/inputs.sha256"
mkdir -p raw
tar xzf nikl.tgz --strip-components=1 -C raw
python "$P/corpus21.py"
python "$P/verify.py"
python "$P/vectors21.py"
python "$P/profile21.py"
node "$P/gen.mjs"
python "$P/fit.py"
cd "$ROOT"
```

## 성능 점검

동봉한 모델의 SHA-256은 6762de96825db21d0b095a6a0a1fb48b149095ce308f69460d5f2846b40a0703이다. 다중 작업자 방식으로 학습한 Word2Vec은 같은 설정에서도 재실행 시 작은 편차가 생길 수 있다. 재학습 결과는 별도 작업 사본의 src/school/data/recommend21.json으로 교체한 뒤 다시 측정한다.

```sh
npm test -- src/school
node src/school/training/next/benchmark.mjs "$NEXT" "$V2_DATA"
node src/school/training/next/benchmark.mjs "$NEXT" "$V2_DATA" gate
```

마지막 명령은 두 평가에서 99% 일치와 90% 판별 조건을 동시에 만족하지 못하면 종료 코드 1을 반환한다. 동봉한 실험판은 이 조건에 미달한다. scores.json은 해당 모델로 실행한 결과다. 형식은 strong이 근거가 강한 자동 판별, provisional이 점선 추천, first가 양쪽을 합친 첫 풀이, miss가 지정된 위치의 낱말 미검출이다. missingCandidate는 오답 또는 미검출과 겹치므로 더하지 않는다.

## 데이터와 한계

- 기존 2.0의 서로 다른 문장·구 21,297건 중 21,187건이 이번 전처리를 통과했다. 새 84,596건을 합쳐 105,783건이다. 한 문장에서 여러 표제어를 연결할 수 있다. 문장과 낱말의 연결 109,762건 중 직접 연결 31,456건, 기존 2.0 자료 566건, 위키백과 한자 병기 8,693건, 복합어·파생어 등에서 추정한 약한 연결 69,047건이다. 직접 예문이 드문 뜻은 정확도가 낮을 수 있다.
- 학습 대상 1,735개 동음 표제어 중 1,706개에 뜻과 연결된 용례가 있다. 추가 배경 학습에 쓰인 예문 1,044,190건, 뜻풀이 1,023,744건, 위키백과 349,911건은 낱말 간 유사도를 계산하기 위한 자료다. 앞의 용례 수와 합산하지 않는다.
- 문장부호·공백을 제외한 키와 12글자 중복 구간으로 새 자료에서 검증 예문을 제외했다. 원래 2.0 규칙을 개발할 때 사용한 기존 5,923건은 이번 추천 점수와 기준을 조정할 때도 참고했다. 새 784건은 기존에 없던 4어절 이상 직접 연결 예문 중 확인 가능한 한자 후보가 있는 사례를 문장 해시로 분리했다. 어휘가 학습 자료와 겹칠 수 있고 동일 사전 계열이다. 두 집단 모두 외부 평가나 일반 독서 환경을 대표하지 않는다.
- 가까운 낱말과 뜻별 예문·정의의 유사도, 사용 빈도, 주변 단서로 후보를 정렬한다. 5개 분할과 특정 뜻의 직접 예문을 뺀 2개 분할로 작은 결정 트리 모형을 훈련했다. 점수는 보정된 정답 확률이 아니다. 높은 빈도의 뜻에 대한 편향을 완화하고 일부 한국어 연어를 반영했다. 근거가 약할 때도 최상위 후보에 점선을 붙여 보여 준다. 의미 식별자와 색상 등급은 바꾸지 않는다.
