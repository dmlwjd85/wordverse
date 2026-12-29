# 도트 우주 그림

- `prompts.py`: 그림 주문서. FLUX.2-klein-4B(Apache-2.0)로 512점 안팎의 그림을 만들었습니다. 배 뒷모습은 `boat.json`처럼 `boatF`를 견본으로 넣어 같은 배로 그렸습니다.
- `dotify.py`: 배경을 오리고 도트 격자로 줄인 뒤 색 수를 정리합니다. (`pip install rembg pillow numpy`)
- `bits.py`: 별사탕, 꽃잎, 음표처럼 한 점씩 직접 찍은 작은 그림입니다.
- `art.json`: 이름마다 원본, 크기(점), 색 수를 정합니다.
- `pack.py 그림폴더`: 모두 모아 `public/voyage/atlas.webp`와 `src/voyage/atlas.json`을 만듭니다.

글꼴은 Galmuri11 Bold(SIL OFL 1.1)를 한글과 기본 부호만 남겨 담았습니다. 사용 조건은 `public/voyage/Galmuri-OFL.txt`에 있습니다.
