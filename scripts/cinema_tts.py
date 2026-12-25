#!/usr/bin/env python3
"""Tight, director-paced multi-speaker TTS pipeline for continuous Cinema Reels."""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import subprocess
from pathlib import Path
from typing import Any

import edge_tts
import numpy as np
from mutagen.mp3 import MP3

DEFAULT_ACTOR_VOICE: dict[str, dict[str, str]] = {
    "behen": {"voice": "hi-IN-SwaraNeural", "rate": "+8%", "pitch": "+0Hz"},
    "bhai": {"voice": "hi-IN-MadhurNeural", "rate": "+6%", "pitch": "-8Hz"},
    "aap": {"voice": "hi-IN-MadhurNeural", "rate": "+2%", "pitch": "+6Hz"},
    "customer-phone": {"voice": "hi-IN-SwaraNeural", "rate": "+28%", "pitch": "+12Hz"},
    "arjun": {"voice": "hi-IN-MadhurNeural", "rate": "+6%", "pitch": "+2Hz"},
    "kabir": {"voice": "hi-IN-MadhurNeural", "rate": "+2%", "pitch": "-7Hz"},
    "office-caller": {"voice": "hi-IN-SwaraNeural", "rate": "+32%", "pitch": "+10Hz"},
}

TICKS_PER_MS = 10_000.0


def fmt_srt(ms: float) -> str:
    ms_int = max(0, int(round(ms)))
    h = ms_int // 3_600_000
    m = (ms_int % 3_600_000) // 60_000
    s = (ms_int % 60_000) // 1_000
    rem = ms_int % 1_000
    return f"{h:02d}:{m:02d}:{s:02d},{rem:03d}"


def extract_rms(mp3_path: Path, fps: int = 30) -> list[float]:
    sr = 16_000
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(mp3_path), "-f", "f32le", "-ac", "1", "-ar", str(sr), "pipe:1"],
        capture_output=True,
        check=True,
    )
    samples = np.frombuffer(proc.stdout, dtype=np.float32)
    if samples.size == 0:
        return [0.0]
    hop = max(1, int(round(sr / fps)))
    nf = max(1, int(np.ceil(samples.size / hop)))
    padded = np.pad(samples, (0, nf * hop - samples.size))
    rms = np.sqrt(np.mean(padded.reshape(nf, hop) ** 2, axis=1))
    active = rms[rms > 0.004]
    ref = max(float(np.percentile(active, 96)) if active.size > 0 else 0.05, 0.02)
    norm = np.clip((rms - 0.008) / ref, 0.0, 1.0)
    smooth = np.convolve(norm, np.array([0.2, 0.6, 0.2], dtype=np.float32), mode="same")
    return [round(float(0.0 if v < 0.04 else v), 3) for v in smooth]


async def synth_line(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    mp3_path: Path,
    meta_path: Path,
) -> tuple[float, list[dict[str, Any]]]:
    key = hashlib.sha256(f"{text}|{voice}|{rate}|{pitch}|cinema-v2".encode("utf-8")).hexdigest()
    if mp3_path.exists() and meta_path.exists():
        try:
            c = json.loads(meta_path.read_text(encoding="utf-8"))
            if c.get("key") == key and mp3_path.stat().st_size > 0:
                return float(c["durMs"]), list(c["tokens"])
        except Exception:
            pass

    last_err: Exception | None = None
    raw_mp3 = mp3_path.with_suffix(".raw.mp3")
    for attempt in range(1, 5):
        try:
            audio = bytearray()
            tokens: list[dict[str, Any]] = []
            comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch, boundary="WordBoundary")
            async for ch in comm.stream():
                if ch["type"] == "audio":
                    audio.extend(ch["data"])
                elif ch["type"] == "WordBoundary":
                    st = float(ch["offset"]) / TICKS_PER_MS
                    en = st + max(30.0, float(ch["duration"]) / TICKS_PER_MS)
                    tokens.append({"text": str(ch["text"]).strip(), "startMs": round(st, 1), "endMs": round(en, 1)})
            if audio:
                raw_mp3.write_bytes(bytes(audio))
                # Gently compress artificial mid-sentence dead pauses (>0.24s -> natural 0.09s breath)
                raw_dur_ms = float(MP3(str(raw_mp3)).info.length) * 1000.0
                subprocess.run(
                    [
                        "ffmpeg", "-y", "-v", "error", "-i", str(raw_mp3),
                        "-af",
                        "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-42dB:"
                        "stop_periods=-1:stop_duration=0.22:stop_threshold=-42dB:stop_silence=0.09",
                        "-c:a", "libmp3lame", "-q:a", "2",
                        str(mp3_path),
                    ],
                    check=True,
                )
                raw_mp3.unlink(missing_ok=True)
                dur_ms = float(MP3(str(mp3_path)).info.length) * 1000.0
                if dur_ms < 120.0:
                    dur_ms = raw_dur_ms
                # Scale word boundary timestamps proportionally after pause tightening
                scale = dur_ms / max(1.0, raw_dur_ms)
                tokens = [
                    {
                        "text": t["text"],
                        "startMs": round(t["startMs"] * scale, 1),
                        "endMs": round(max(t["startMs"] * scale + 35.0, t["endMs"] * scale), 1),
                    }
                    for t in tokens
                ]
                if not tokens:
                    words = text.split()
                    cur = 0.0
                    tot = sum(max(1, len(w)) for w in words) or 1
                    for w in words:
                        sp = (max(1, len(w)) / tot) * dur_ms
                        tokens.append({"text": w, "startMs": round(cur, 1), "endMs": round(cur + sp, 1)})
                        cur += sp
                meta_path.write_text(json.dumps({"key": key, "durMs": dur_ms, "tokens": tokens}, ensure_ascii=False), encoding="utf-8")
                await asyncio.sleep(0.35)
                return dur_ms, tokens
        except Exception as err:
            last_err = err
            await asyncio.sleep(1.2 * attempt)
    raise RuntimeError(f"TTS failed for voice={voice}: {last_err}")


async def run(manifest_path: Path, out_dir: Path, srt_out: Path | None) -> None:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    fps = int(manifest.get("fps", 30))
    pid = manifest["projectId"]
    out_dir.mkdir(parents=True, exist_ok=True)

    timeline_beats: list[dict[str, Any]] = []
    cur_frame = 0
    cur_ms = 0.0

    for beat in manifest["beats"]:
        bid = beat["id"]
        speaker = beat.get("speaker")
        tts_text = beat.get("ttsText")
        lead_ms = float(beat.get("leadInSec", 0.05)) * 1000.0
        tail_ms = float(beat.get("tailOutSec", 0.08)) * 1000.0
        min_ms = float(beat.get("minDurationSec", 1.2)) * 1000.0

        audio_file = None
        audio_dur_ms = 0.0
        lip_sync: list[float] = []
        words_out: list[dict[str, Any]] = []

        if tts_text and speaker:
            defs = DEFAULT_ACTOR_VOICE.get(speaker, DEFAULT_ACTOR_VOICE["aap"])
            voice = beat.get("voice") or defs["voice"]
            rate = beat.get("rate") or defs["rate"]
            pitch = beat.get("pitch") or defs["pitch"]
            mp3_path = out_dir / f"{bid}.mp3"
            meta_path = out_dir / f"{bid}.meta.json"
            audio_dur_ms, raw_tokens = await synth_line(tts_text, voice, rate, pitch, mp3_path, meta_path)
            lip_sync = extract_rms(mp3_path, fps=fps)
            audio_file = f"generated/{pid}/{bid}.mp3"

            cap_override = beat.get("captionText")
            if cap_override:
                cwords = [w for w in cap_override.split() if w.strip()]
                s0 = raw_tokens[0]["startMs"] if raw_tokens else 0.0
                s1 = raw_tokens[-1]["endMs"] if raw_tokens else audio_dur_ms
                span = max(120.0, s1 - s0)
                tot = sum(max(1, len(w)) for w in cwords) or 1
                c = s0
                disp = []
                for w in cwords:
                    ws = (max(1, len(w)) / tot) * span
                    disp.append({"text": w, "startMs": round(c, 1), "endMs": round(c + max(40.0, ws), 1)})
                    c += ws
            else:
                disp = raw_tokens

            for tk in disp:
                rs = lead_ms + tk["startMs"]
                re_ = lead_ms + tk["endMs"]
                words_out.append({
                    "text": tk["text"],
                    "relStartMs": round(rs, 1),
                    "relEndMs": round(re_, 1),
                    "absStartMs": round(cur_ms + rs, 1),
                    "absEndMs": round(cur_ms + re_, 1),
                })

        total_ms = max(min_ms, lead_ms + audio_dur_ms + tail_ms)
        dur_frames = max(12, int(np.ceil((total_ms / 1000.0) * fps)))
        snapped_ms = (dur_frames / fps) * 1000.0

        timeline_beats.append({
            "id": bid,
            "startFrame": cur_frame,
            "durationFrames": dur_frames,
            "startMs": round(cur_ms, 1),
            "durationMs": round(snapped_ms, 1),
            "audioFile": audio_file,
            "speaker": speaker,
            "leadInMs": round(lead_ms, 1),
            "audioDurationMs": round(audio_dur_ms, 1),
            "words": words_out,
            "lipSync": lip_sync,
        })
        cur_frame += dur_frames
        cur_ms += snapped_ms

    timeline = {
        "projectId": pid,
        "fps": fps,
        "totalFrames": cur_frame,
        "totalDurationMs": round(cur_ms, 1),
        "beats": timeline_beats,
    }
    (out_dir / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=2), encoding="utf-8")

    # Export clean UTF-8 SRT
    cues = []
    idx = 1
    for b in timeline_beats:
        ws = b["words"]
        for i in range(0, len(ws), 5):
            ch = ws[i : i + 5]
            st = ch[0]["absStartMs"]
            en = max(st + 350.0, ch[-1]["absEndMs"])
            cues.append(f"{idx}\n{fmt_srt(st)} --> {fmt_srt(en)}\n{' '.join(x['text'] for x in ch)}\n")
            idx += 1
    srt_p = srt_out or (out_dir / "subtitles.srt")
    srt_p.parent.mkdir(parents=True, exist_ok=True)
    srt_p.write_text("\n".join(cues), encoding="utf-8")

    print(f"[Cinema TTS] {pid}: beats={len(timeline_beats)} total={cur_ms/1000.0:.2f}s ({cur_frame}f)")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--manifest", type=Path, required=True)
    p.add_argument("--out-dir", type=Path, required=True)
    p.add_argument("--srt-out", type=Path, default=None)
    args = p.parse_args()
    asyncio.run(run(args.manifest, args.out_dir, args.srt_out))


if __name__ == "__main__":
    main()
