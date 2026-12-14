# wordverse

wordverse 프로젝트입니다. 구체적인 기획과 내용은 추후에 정합니다.

## 현재 상태

- Vite + TypeScript 기본 뼈대만 준비되어 있습니다.
- 배포 주소: https://dmlwjd85.github.io/wordverse/

## 개발

~~~bash
npm install
npm run dev      # 개발 서버
npm test         # 테스트
npm run build    # 빌드 (결과는 dist/)
~~~

## 자동화

- **CI** (.github/workflows/ci.yml): PR을 올리거나 브랜치에 푸시하면 테스트와 빌드를 자동으로 확인합니다.
- **배포** (.github/workflows/deploy.yml): main에 머지(반영)되면 GitHub Pages로 자동 배포합니다.
