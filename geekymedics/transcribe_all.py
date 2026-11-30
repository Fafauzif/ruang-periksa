import os, sys, subprocess
from pathlib import Path
import numpy as np

for sp in sys.path:
    nv = Path(sp) / "nvidia"
    if nv.is_dir():
        for dll_dir in nv.glob("*/bin"):
            os.add_dll_directory(str(dll_dir))

from faster_whisper import WhisperModel

def decode_audio(path):
    cmd = ["ffmpeg", "-nostdin", "-threads", "0", "-i", str(path), "-f", "s16le", "-ac", "1", "-acodec", "pcm_s16le", "-ar", "16000", "-"]
    out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL)
    return np.frombuffer(out, np.int16).astype(np.float32) / 32768.0

def load_model():
    try:
        print("Loading medium.en on CUDA...")
        return WhisperModel("medium.en", device="cuda", compute_type="float16")
    except Exception as exc:
        print("CUDA unavailable, falling back to CPU int8:", exc)
        return WhisperModel("medium.en", device="cpu", compute_type="int8")

model = load_model()

for category in ["neuro", "obgyn"]:
    video_dir = Path("videos") / category
    out_dir = Path("transcripts") / category
    out_dir.mkdir(parents=True, exist_ok=True)
    for video in sorted(video_dir.glob("*.mp4")):
        txt_path = out_dir / f"{video.stem}.txt"
        if txt_path.exists():
            print(f"[SKIP] {txt_path.name}")
            continue
        print(f"[TRANSCRIBING] {category}/{video.name}")
        segments, info = model.transcribe(decode_audio(video), beam_size=5, vad_filter=True)
        lines = [seg.text.strip() for seg in segments if seg.text.strip()]
        txt_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        print(f"[DONE] -> {txt_path}")
