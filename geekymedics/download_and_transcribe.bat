@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ============================================================
echo   Geeky Medics: Neuro + OB/GYN Downloader & Transcriber
echo ============================================================
echo.

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    pause
    exit /b 1
)

echo [1/4] Installing / updating packages (yt-dlp, faster-whisper, CUDA libs)...
python -m pip install -U yt-dlp faster-whisper nvidia-cublas-cu12 nvidia-cudnn-cu12
if errorlevel 1 (
    echo [WARN] CUDA runtime libs failed or skipped; continuing with faster-whisper...
    python -m pip install -U yt-dlp faster-whisper
)

mkdir "videos\neuro" 2>nul
mkdir "videos\obgyn" 2>nul
mkdir "transcripts\neuro" 2>nul
mkdir "transcripts\obgyn" 2>nul

echo [2/4] Writing video URL lists...
(
echo https://www.youtube.com/watch?v=yZ5kV7dJoZw
echo https://www.youtube.com/watch?v=4uAAjYzi7SY
echo https://www.youtube.com/watch?v=IdmQSVZN05I
echo https://www.youtube.com/watch?v=esRIQcxal6s
echo https://www.youtube.com/watch?v=kGuUXTuHyp4
echo https://www.youtube.com/watch?v=Nd1YTagM1rs
echo https://www.youtube.com/watch?v=H-DVuHM0Bpo
echo https://www.youtube.com/watch?v=qYaU5Xo2i58
echo https://www.youtube.com/watch?v=H1lJ5VbJzQ0
echo https://www.youtube.com/watch?v=R4e7vcvDgHw
echo https://www.youtube.com/watch?v=D6qEdlFVxig
echo https://www.youtube.com/watch?v=SVuP5Td23AQ
echo https://www.youtube.com/watch?v=YqL6IMGE5os
) > "urls_neuro.txt"

(
echo https://www.youtube.com/watch?v=mhA7W-XNDso
echo https://www.youtube.com/watch?v=NEVyzP82T1U
echo https://www.youtube.com/watch?v=XllmA5dLPqs
echo https://www.youtube.com/watch?v=DdWVmIBhMn0
echo https://www.youtube.com/watch?v=-pkkgBX7OFQ
echo https://www.youtube.com/watch?v=ruIa1bC4tsw
echo https://www.youtube.com/watch?v=-CLxiLOXdH4
echo https://www.youtube.com/watch?v=J3oky60tXCc
echo https://www.youtube.com/watch?v=rDjqScVskcA
echo https://www.youtube.com/watch?v=76g_tNWMhCE
) > "urls_obgyn.txt"

echo [3/4] Downloading Neurological Examination videos...
python -m yt_dlp --no-overwrites --merge-output-format mp4 -f "bv*+ba/b" -o "videos\neuro\%%(title)s [%%(id)s].%%(ext)s" -a "urls_neuro.txt"

echo [3/4] Downloading Obstetrics & Gynaecology videos...
python -m yt_dlp --no-overwrites --merge-output-format mp4 -f "bv*+ba/b" -o "videos\obgyn\%%(title)s [%%(id)s].%%(ext)s" -a "urls_obgyn.txt"

echo [4/4] Writing and running local Whisper transcriber...
(
echo import os, sys, subprocess
echo from pathlib import Path
echo import numpy as np
echo.
echo for sp in sys.path:
echo     nv = Path^(sp^) / "nvidia"
echo     if nv.is_dir^(^):
echo         for dll_dir in nv.glob^("*/bin"^):
echo             os.add_dll_directory^(str^(dll_dir^)^)
echo.
echo from faster_whisper import WhisperModel
echo.
echo def decode_audio^(path^):
echo     cmd = ["ffmpeg", "-nostdin", "-threads", "0", "-i", str^(path^), "-f", "s16le", "-ac", "1", "-acodec", "pcm_s16le", "-ar", "16000", "-"]
echo     out = subprocess.check_output^(cmd, stderr=subprocess.DEVNULL^)
echo     return np.frombuffer^(out, np.int16^).astype^(np.float32^) / 32768.0
echo.
echo def load_model^(^):
echo     try:
echo         print^("Loading medium.en on CUDA..."^)
echo         return WhisperModel^("medium.en", device="cuda", compute_type="float16"^)
echo     except Exception as exc:
echo         print^("CUDA unavailable, falling back to CPU int8:", exc^)
echo         return WhisperModel^("medium.en", device="cpu", compute_type="int8"^)
echo.
echo model = load_model^(^)
echo.
echo for category in ["neuro", "obgyn"]:
echo     video_dir = Path^("videos"^) / category
echo     out_dir = Path^("transcripts"^) / category
echo     out_dir.mkdir^(parents=True, exist_ok=True^)
echo     for video in sorted^(video_dir.glob^("*.mp4"^)^):
echo         txt_path = out_dir / f"{video.stem}.txt"
echo         if txt_path.exists^(^):
echo             print^(f"[SKIP] {txt_path.name}"^)
echo             continue
echo         print^(f"[TRANSCRIBING] {category}/{video.name}"^)
echo         segments, info = model.transcribe^(decode_audio^(video^), beam_size=5, vad_filter=True^)
echo         lines = [seg.text.strip^(^) for seg in segments if seg.text.strip^(^)]
echo         txt_path.write_text^("\n".join^(lines^) + "\n", encoding="utf-8"^)
echo         print^(f"[DONE] -> {txt_path}"^)
) > "transcribe_all.py"

python "transcribe_all.py"

echo.
echo ============================================================
echo   All done!
echo   Videos:      %~dp0videos\
echo   Transcripts: %~dp0transcripts\
echo ============================================================
pause
