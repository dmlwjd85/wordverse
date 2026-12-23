# 비춤 캐치헌터 0.5.9

**개발용 재구성 프로젝트**입니다. 안드로이드 프로젝트를 열려면 이 문서와 `settings.gradle`이 들어 있는 폴더를 Android Studio에서 선택합니다. 이 폴더에는 빌드용 Gradle 래퍼와 앱, 게임, 사전이 있습니다.

| 항목 | 내용 |
|---|---|
| 출발점 | [wordverse의 catchhunter-v0.5.8 태그](https://github.com/dmlwjd85/wordverse/tree/catchhunter-v0.5.8) 안의 APK |
| 원본에서 가져온 부분 | 게임의 HTML·CSS·JavaScript, 그림, 음성, 낱말과 뜻별 데이터 |
| 새로 작성한 부분 | Gradle 프로젝트, Android Manifest, Kotlin 카메라·사진 선택·한국어 OCR·게임 연결, 단위 테스트 |
| 추가한 부분 | 비춤 사전 2.5.2 코드와 기기 내 문맥 판별, 음절 위치 보정, 묶음 검증 도구 |
| 제거한 부분 | 설치 권한, 자체 업데이트 확인·설치와 해당 화면 |
| 앱 식별자 | 출시 후보 `net.bichum.catchhunter` · 시험용 `net.bichum.catchhunter.debug` |
| 지원 범위 | Android 9 이상, ARM 32·64비트, target SDK 36, versionCode 18 |

> **기존 시험판을 삭제하지 마세요.** 0.5.8은 `net.bichum.lens.preview`입니다. 세 앱은 각자 저장 공간을 사용합니다. 기기 내 도감과 자격증 사진의 자동 이전은 구현하지 않았습니다. 연결 계정은 기존 비춤 서비스를 사용하므로 운영 계정으로 시험할 때 서버 기록이 달라질 수 있습니다.

기존 Kotlin 원본과 배포 전 개발 파일, 과거 서명 키는 확보되지 않았습니다. 게임에는 배포용으로 합쳐진 JavaScript도 남아 있습니다. 원래의 빌드 이력이나 TypeScript 전체를 복원했다는 의미는 아닙니다. 이번 버전은 새 앱으로 가정했습니다. Play 등록 전 앱 ID와 기존 앱 등록 여부를 먼저 확인하세요.

## 빌드

JDK 21, Android SDK Platform 36, Build Tools 35.0.0·36.0.0을 준비합니다. Android Studio에서 SDK 위치를 지정하거나 `ANDROID_HOME`을 설정합니다. 첫 실행 시 Gradle과 의존성을 내려받습니다. Windows에서는 `./gradlew` 대신 `gradlew.bat`을 사용합니다.

```sh
./gradlew :app:assembleDebug :app:testDebugUnitTest :app:lintDebug :app:bundleRelease
```

| 산출물 | 프로젝트 안의 위치 |
|---|---|
| 별도 설치하는 디버그 APK | `app/build/outputs/apk/debug/app-debug.apk` |
| 기본값이 미서명인 AAB | `app/build/outputs/bundle/release/app-release.aab` |

앱을 재빌드할 때 Node.js는 필요하지 않습니다. 사전 규칙이나 데이터를 수정한 경우 Node.js 24에서 다음을 실행하고 앱을 다시 빌드합니다.

```sh
(cd dictionary && npm ci && npm run build)
node tools/check-game.cjs
node tools/bridge.cjs app/src/main/assets/game
```

## 파일 찾기

- `app/src/main/java/net/bichum/lens/`에 카메라, 사진 처리와 WebView 연결이 있습니다. 카메라에서 같은 뜻이 두 차례 연속 인식되고 시간이 지나지 않았을 때 포획할 수 있습니다.
- `app/src/main/assets/game/`에 메인 화면 `prism.html`, 리듬 게임 `rhythm.html`, 이용권과 도감 연결 `shell.js`, 기기 연결 `device.js`가 있습니다.
- `dictionary/adapter.js`에서 문맥 판단과 게임의 뜻별 ID를 연결합니다. `lens-filter-252.js`는 자동 생성 파일입니다.
- `app/src/main/assets/game/notices.txt`에 사전 출처와 라이선스가 있습니다. 학교·사전 데이터 재배포 조건을 유지해야 합니다.
- [검증 결과와 출시 전 확인할 사항](docs/RELEASE.md)에 검사 명령과 보류 항목이 있습니다.

## 새 앱 서명

이 프로젝트에는 서명 키, 비밀번호, 앱스토어 계정이 포함되지 않습니다. 미서명 파일은 검토용입니다. Google Play에 올릴 때는 소유자가 관리하는 업로드 키로 빌드하세요. 이미 앱이 등록돼 있다면 먼저 Play Console의 패키지와 업로드 인증서를 대조합니다.

Android Studio의 **Build → Generate Signed Bundle / APK → Android App Bundle**을 사용하거나, 보안 환경에서 다음 네 변수를 모두 주입하고 `./gradlew :app:bundleRelease`를 실행합니다. 키 파일은 저장소 외부에 두며 비밀번호나 파일을 채팅과 Git에 올리지 않습니다.

| 환경 변수 | 값 |
|---|---|
| CH_UPLOAD_STORE | 업로드 키 저장소의 절대 경로 |
| CH_UPLOAD_ALIAS | 키 별칭 |
| CH_STORE_PASSWORD | 저장소 비밀번호 |
| CH_KEY_PASSWORD | 키 비밀번호 |

네 값이 모두 없으면 미서명으로 생성되고 일부만 있으면 빌드가 중단됩니다. 서명 후 아래 검사와 업로드 인증서 지문 대조를 모두 수행하세요.

```sh
python3 tools/verify-bundle.py /path/to/bundletool.jar --require-signed
keytool -printcert -jarfile app/build/outputs/bundle/release/app-release.aab
```
