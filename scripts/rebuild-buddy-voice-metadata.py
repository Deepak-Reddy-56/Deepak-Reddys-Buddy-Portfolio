"""Read existing MP3/WAV recordings; rebuild timing/mouth data without touching them.
Requires FFmpeg on PATH, or: python -m pip install imageio-ffmpeg
Run from anywhere: python scripts/rebuild-buddy-voice-metadata.py
"""
import json
import math
import shutil
import subprocess
import sys
from array import array
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINES = ROOT / "scripts" / "buddy-lines.json"
AUDIO = ROOT / "public" / "buddy" / "voice"
TARGET = ROOT / "src" / "content" / "buddyLines.ts"
SR, FPS = 24000, 60

def ffmpeg():
    if path := shutil.which("ffmpeg"):
        return path
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        raise SystemExit("Install FFmpeg or run: python -m pip install imageio-ffmpeg")

def measure(path, decoder):
    raw = subprocess.run([decoder, "-v", "error", "-i", str(path), "-f", "s16le",
                          "-ac", "1", "-ar", str(SR), "-"], check=True,
                         stdout=subprocess.PIPE).stdout
    pcm = array("h")
    pcm.frombytes(raw)
    if sys.byteorder != "little":
        pcm.byteswap()
    if not pcm:
        raise ValueError(f"No decoded samples: {path}")
    hop = SR // FPS
    rms = [math.sqrt(sum(v * v for v in pcm[i:i+hop]) / len(pcm[i:i+hop]))
           for i in range(0, len(pcm), hop)]
    peak = max(rms)
    if peak < 30:
        raise ValueError(f"Silent recording: {path}")
    # Keep original leading/trailing silence and all natural pauses.
    env = [round(min(1.0, (v / peak) * 1.15), 2) if v / peak >= .025 else 0
           for v in rms]
    return round(len(pcm) / SR, 3), env

def main():
    lines = json.loads(LINES.read_text(encoding="utf-8"))
    decoder = ffmpeg()
    entries = {}
    for key, line in lines.items():
        # A lossless WAV can be provided for a short, timing-sensitive clip.
        path = AUDIO / (key + ".wav")
        if not path.is_file():
            path = AUDIO / (key + ".mp3")
        if not path.is_file():
            raise FileNotFoundError(path)
        duration, envelope = measure(path, decoder)
        entries[key] = {"id": key, "group": line["group"], "text": line["text"],
                        "caption": line["caption"], "src": f"/buddy/voice/{path.name}",
                        "duration": duration, "envelope": envelope}
        print(f"{key:22} {duration:6.3f}s {len(envelope):4} frames")
    header = """// Generated from existing MP3/WAV recordings by scripts/rebuild-buddy-voice-metadata.py.
// Do not edit by hand. The audio is never synthesized or modified by this script.
export type BuddyLine = {
  id: string;
  group: string;
  text: string;
  caption: { lead: string; rest?: string };
  src: string;
  duration: number;
  envelope: readonly number[];
};

export const buddyLines: Record<string, BuddyLine> = {
"""
    body = "".join("  " + json.dumps(k) + ": " + json.dumps(v, ensure_ascii=False, separators=(",", ":")) + ",\n"
                   for k, v in entries.items())
    output = header + body + "};\n"
    # Only write after every recording has been decoded successfully.
    TARGET.write_text(output, encoding="utf-8")
    print(f"Indexed {len(entries)} recordings; Audio files untouched.")

if __name__ == "__main__":
    main()
