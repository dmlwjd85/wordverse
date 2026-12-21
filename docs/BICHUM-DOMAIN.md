# 비춤 어휘와 통합 홈 운영

[비춤 어휘](https://bichum.net/wordverse/)와 [비춤 픽쳐북](https://bichum.net/picbook/)은 같은 Firebase 프로젝트와 도메인을 사용합니다. 기존 회원은 같은 계정으로 로그인하고 같은 아이를 고릅니다. 기기에 남은 [비회원 학습 기록은 이전 브라우저에서 옮깁니다](https://dmlwjd85.github.io/picbook/migrate/). 원본은 삭제하지 않습니다.

GitHub Pages에서는 두 앱이 `/picbook/cutover.json`을 확인합니다. 이전 주소에 동기화를 기다리는 기록이 있으면 원래 회원의 로그인을 통해 저장을 마쳐야 합니다. 비회원 기록은 이동 동의를 먼저 받습니다. 설정이나 공식 사이트 확인에 실패하면 기존 앱을 엽니다. 전환을 중지하려면 picbook의 `public/cutover.json`에서 `enabled`와 `redirect`를 모두 false로 바꿔 Pages에 배포합니다.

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

## 자동 배포

이 저장소의 main 갱신은 `notify-hosting.yml`에서 picbook에 `wordverse-updated` 이벤트와 커밋 SHA를 전송합니다. picbook의 `deploy-firebase-hosting.yml`과 `scripts/build-hosting.mjs`가 두 빌드를 모아 Firebase Hosting에 올립니다. 각 앱의 `release.json`을 확인하고 구 주소, 통합 로그인, 학습 기록, 비회원 이전 화면을 점검합니다.
