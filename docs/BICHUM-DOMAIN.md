# 비춤 어휘 독립 도메인 이전 가이드

이 문서는 `https://dmlwjd85.github.io/wordverse/`에서 `https://bichum.net/wordverse/`로 옮기기 위한 **wordverse 쪽 준비 사항**입니다. 기존 GitHub Pages는 새 서비스 검수가 끝날 때까지 유지합니다. 이 저장소의 `deploy.yml`은 변경하지 않습니다.

## 현재 확인된 상태

- 앱 기본 경로는 Vite `base: '/wordverse/'`입니다. GitHub Pages와 `bichum.net` 모두 `/wordverse/` 아래에서 제공하면 됩니다.
- 내부 이동(`/picbook/together/`, `/picbook/passes/`, `/picbook/members/`, `/picbook/school/` 등)과 PWA 참조(`/picbook/manifest.webmanifest`)는 호스트 이름을 넣지 않은 같은 출처 경로입니다.
- `sw.js`와 `src/appUpdates.ts`는 `import.meta.env.BASE_URL`과 서비스 워커 scope를 쓰므로 도메인에 묶여 있지 않습니다.
- Firebase Auth는 `picbook-app-f0ce0.firebaseapp.com`을 사용합니다. 로그인 세션은 브라우저 origin 단위로 이어지므로, 픽쳐북과 어휘가 **같은 `bichum.net` origin**에 있어야 통합 로그인이 유지됩니다.
- 비회원 기록 합치기는 `?merge=` 쿼리와 `/picbook/...` 상대 이동만 사용합니다. 도메인 하드코딩은 없습니다.
- 과학 그림 8장은 `/picbook/picbooks/science-6/...` 상대 경로로 바꿨습니다. `dmlwjd85.github.io`와 `bichum.net` 양쪽에서 같은 경로로 열립니다.

## wordverse 빌드 계약

통합 호스팅이 이 저장소를 함께 빌드할 때 필요한 값은 아래와 같습니다.

| 항목 | 값 |
| --- | --- |
| Node.js | 22 |
| 설치 | `npm ci` |
| 시험 | `npm test` |
| 빌드 | `npm run build` (`tsc && vite build`, 이어서 오프라인 사전 `dist/engine/` 생성) |
| 산출물 | `dist/` |
| 공개 경로 | `/wordverse/` |
| 필수 파일 | `dist/index.html`, `dist/sw.js`, `dist/release.json`, `dist/engine/` |

`picbook` 저장소의 현재 Hosting 설정(`firebase.json`)은 `public: dist-store`이고, `scripts/build-store.mjs`는 픽쳐북 `dist/`를 `dist-store/picbook/`에 복사합니다. 통합 배포에서는 같은 방식으로 wordverse `dist/`를 `dist-store/wordverse/`에 두면 `https://bichum.net/wordverse/`가 됩니다.

권장 배치:

```text
dist-store/
  picbook/      ← 기존 픽쳐북 빌드
  wordverse/    ← 이 저장소의 dist/
```

Firebase Hosting rewrite 예시:

```json
{ "source": "/wordverse/**", "destination": "/wordverse/index.html" }
```

어휘 앱은 질의 문자열(`?map=1`, `?merge=` 등)로 화면을 고르므로, `/wordverse/`와 `/wordverse/index.html`만 열려도 기본 동작은 됩니다. 하위 경로 직접 접근을 대비해 위 rewrite를 두는 편이 안전합니다.

## 통합 배포 트리거

`main`에 반영되면 `.github/workflows/notify-hosting.yml`이 `dmlwjd85/picbook`으로 `repository_dispatch`를 보냅니다.

- 이벤트 이름: `wordverse-updated`
- payload: `repo`, `sha`, `ref`
- 저장소 비밀값: `PICBOOK_DISPATCH_TOKEN`
  - picbook 저장소에 `repository_dispatch`를 보낼 수 있는 토큰
  - classic PAT이면 `repo` 범위, fine-grained PAT이면 대상 저장소 Contents 쓰기
- 비밀값이 없으면 워크플로는 건너뛰고 성공으로 끝납니다. 기존 Pages 배포에는 영향이 없습니다.

picbook 쪽 통합 Hosting 워크플로는 아직 이 저장소에서 확인되지 않았습니다. picbook에서 아래처럼 받으면 됩니다.

```yaml
on:
  push:
    branches: [main]
  repository_dispatch:
    types: [wordverse-updated]
  workflow_dispatch:
```

통합 워크플로가 할 일:

1. picbook과 wordverse `main`을 각각 checkout
2. 각 저장소에서 `npm ci && npm test && npm run build`
3. picbook 산출물을 `/picbook/`, wordverse 산출물을 `/wordverse/`에 배치
4. Firebase Hosting에 `dist-store` 배포
5. 기존 GitHub Pages 워크플로는 끄지 않음

## 검수 전에 확인할 운영 항목

이 저장소 PR만으로는 아래를 바꿀 수 없습니다. 새 도메인 검수 때 운영자가 확인합니다.

1. `bichum.net` DNS와 Firebase Hosting 사용자 도메인 연결
2. Firebase Authentication 승인된 도메인에 `bichum.net` 추가
3. `https://bichum.net/picbook/`와 `https://bichum.net/wordverse/`가 같은 origin에서 열리는지
4. 통합 로그인, `?merge=` 기록 합치기, `/picbook/together/` 이동
5. `/picbook/manifest.webmanifest`, `/wordverse/sw.js`, `/wordverse/release.json`
6. 과학 그림 `/picbook/picbooks/science-6/s02-1.webp` 등 8장
7. 검수가 끝나기 전에는 `https://dmlwjd85.github.io/wordverse/`를 닫지 않음

## 이 저장소에서 하지 않은 일

- `main` 직접 반영, 실서비스 배포, GitHub Pages 중단
- 어휘 학습, 사전, 렌즈 기능 변경
- picbook 저장소의 Hosting 워크플로 수정
