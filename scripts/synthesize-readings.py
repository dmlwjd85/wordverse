"""Render the course's Korean readings locally. Called by record-readings.mjs."""

import json
import os
from pathlib import Path
import subprocess
import sys

from huggingface_hub import snapshot_download
import numpy as np
import soundfile as sf
from supertonic import TTS

REVISION = "3cadd1ee6394adea1bd021217a0e650ede09a323"
RATE = 44100
FRAME = RATE // 100


def trim(wave, text):
    # A bare two-syllable prompt can lose the last syllable. Read it in
    # context, then cut at the pause before the fixed closing phrase.
    frames = wave[: len(wave) // FRAME * FRAME].reshape(-1, FRAME)
    active = np.flatnonzero(np.mean(frames**2, axis=1) > 0.003**2)
    if len(active) < 30:
        return None

    # The F1 closing phrase lasts about 0.91 s. Require a clear gap.
    gap = np.diff(active)
    tail = active[-1] - active[1:]
    candidates = np.flatnonzero((gap >= 9) & (tail >= 81) & (tail <= 106))
    if not candidates.size:
        return None
    scores = np.minimum(gap[candidates], 11) - abs(tail[candidates] - 91) * 0.3
    best = candidates[np.argmax(scores)]
    left = max(active[0] - 6, 0)
    right = min(active[best] + 7, (active[best] + active[best + 1] + 1) // 2)
    syllables = len(text.replace(" ", ""))
    if not 26 + syllables * 12 <= right - left <= 108 + syllables * 15:
        return None
    return wave[left * FRAME : right * FRAME]


def prompts(text):
    # A whole word is a single utterance so Korean sound changes happen
    # naturally across syllables. Its file name contains no gloss separator.
    if " " not in text:
        # Preserve the medial ㅎ in words where the voice can drop it.
        prompt = " ".join(text) if text in {"심해", "잠항", "방향", "수학"} else text
        preferred = {
            "심해": 6, "잠항": 6, "방향": 6, "수학": 6,
            "잠수": 3, "의태": 5, "정수": 1, "점수": 1, "맹수": 1,
        }
        for take in dict.fromkeys([preferred.get(text, 0), 0, 2, 1, 3, 5, 4, 6, 8, 7]):
            end = ["!", ".", "..."][take % 3]
            yield prompt + end, 1124 + take // 3, 6 if take < 3 else 8
        return

    meaning, sound = text.rsplit(" ", 1)
    # Punctuation controls the pause and intonation. Retries use the same voice.
    # Keep the takes chosen in the listening pass, including a longer pause
    # where the final consonant in the gloss can change the sound that follows.
    preferred = {
        "낱 개": 1, "물 하": 1, "흐를 유": 1,
        "물 수": 2, "셈 수": 2, "위 상": 2, "모래 사": 2,
        "받을 수": 6, "나무 수": 6, "속 중": 6, "아래 하": 6, "수레 량": 6,
        "세울 건": 7, "비출 조": 8, "헤아릴 량": 8,
    }
    # Each take specifies punctuation after the gloss and the sound, then
    # the noise seed and the number of synthesis steps.
    takes = [
        (",", ".", 1124, 6), (",", "!", 1124, 8), (",", "...", 1124, 8),
        (",", ".", 1125, 8), (",", "!", 1125, 8), (",", "...", 1125, 8),
        (".", "!", 1124, 8), ("...", ".", 1124, 8), (".", ".", 1124, 8),
    ]
    for pause, end, seed, steps in takes[preferred.get(text, 0):]:
        yield f"{meaning}{pause} {sound}{end}", seed, steps


def synthesize(tts, style, text):
    for prompt, seed, steps in prompts(text):
        np.random.seed(seed)
        wave, _ = tts.synthesize(
            text=f"{prompt} 참 잘했어요.",
            voice_style=style,
            lang="ko",
            total_steps=steps,
            speed=0.77 if text == "기억" else 0.87,
        )
        clip = trim(wave.flatten(), text)
        if clip is not None:
            return clip
    raise ValueError(f"Check pronunciation and pause manually for {text}")


def encode(clip, path):
    # Limit long glosses while keeping the original pitch.
    speed = max(1, len(clip) / RATE / 1.24)
    temp = path.with_suffix(".mp3.part")
    try:
        subprocess.run(
            [
                "ffmpeg", "-loglevel", "error", "-nostdin", "-y",
                "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                "-af", f"atempo={speed},loudnorm=I=-18:TP=-2:LRA=7",
                "-ar", "24000", "-ac", "1", "-b:a", "64k", "-f", "mp3", str(temp),
            ],
            input=clip.astype("<f4").tobytes(),
            check=True,
        )
        decoded, rate = sf.read(temp)
        if (decoded.ndim != 1 or rate != 24000 or not 0.4 <= len(decoded) / rate <= 1.3
                or not 0.05 <= np.max(np.abs(decoded)) < 1):
            raise ValueError(f"Check audio level and length of {path.name}")
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def main():
    readings = json.load(sys.stdin)
    folder = Path(sys.argv[1])
    model = os.environ.get("SUPERTONIC_MODEL_DIR") or snapshot_download(
        "Supertone/supertonic-3", revision=REVISION,
        allow_patterns=["onnx/*", "voice_styles/*.json", "config.json", "LICENSE"],
    )
    tts = TTS(model="supertonic-3", model_dir=model, auto_download=False,
              intra_op_num_threads=3, inter_op_num_threads=1)
    if tts.sample_rate != RATE:
        raise ValueError("Unexpected model sample rate")
    style = tts.get_voice_style(voice_name="F1")
    for index, (filename, text) in enumerate(readings, 1):
        print(f"{index}/{len(readings)} {text}", flush=True)
        encode(synthesize(tts, style, text), folder / filename)


if __name__ == "__main__":
    main()
