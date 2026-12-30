# 도트 우주의 그림과 녹음

## 그림

- `prompts.py`, `boat.json`: 처음 만든 별, 친구, 배의 그림 주문서. FLUX.2-klein-4B(Apache-2.0)로 그렸습니다.
- `zones_art.py`: 구역과 놀이기구의 그림 주문서. 작은 물건은 한 장에 넷씩 그리고, 어색한 것만 `S`에 적어 하나씩 다시 그립니다. 다시 그린 그림의 번호는 `seeds.json`에 적습니다.
- `dotify.py`, `zones_cut.py`: 바탕을 오리고 도트 격자로 줄인 뒤 색 수를 정리합니다. (`pip install rembg pillow numpy scipy`)
- `bits.py`: 별사탕, 꽃잎, 음표처럼 한 점씩 직접 찍은 작은 그림입니다.
- `art.json`: 처음 만든 그림의 원본, 크기(점), 색 수입니다.
- `pack.py 그림폴더`: 1024×640 그림판 `public/voyage/sheet-N.webp`와 `src/voyage/atlas.json`을 만듭니다. 0번은 처음에, 나머지는 필요한 차례로 불러옵니다.

글꼴은 Galmuri11 Bold(SIL OFL 1.1)를 한글과 기본 부호만 남겨 담았습니다. 사용 조건은 `public/voyage/Galmuri-OFL.txt`에 있습니다.

## 녹음

별에 도착하면 들리는 뜻과 음("물 수")은 Qwen3-TTS(Apache 2.0)로 만든 AI 합성 음성입니다. 도구와 목소리는 `dmlwjd85/bgw` 저장소의 `tools/voice-studio`에 있는 "낱말 선생님"(teacher)을 씁니다.

1. `VITE_DUB=1 npx vitest run src/voyage --disable-console-intercept`가 `DUB`로 시작하는 줄에 녹음할 목록을 적습니다.
2. 목록을 `{"물-수": "물 수."}` 꼴의 `lines.json`으로 바꿉니다.
3. `python3 studio.py say lines.json --voice teacher --out src/reading-audio --kbps 48`

수업의 정답 화면과 같은 녹음을 함께 씁니다. 녹음이 빠진 뜻이 있으면 `voyage.test.ts`가 알려 줍니다.
