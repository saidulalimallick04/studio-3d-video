#!/usr/bin/env python3
"""
cinema-v3 — Director-paced, emotion-shaped Hinglish TTS & vocal mastering pipeline.

Supports:
- Single `ttsText` beats (legacy manifests, automatically upgraded with warm EQ + loudnorm!)
- Multi-segment `segments[]` beats where each segment is ONE natural flowing thought/breath
  with its own `emotion`, optional `breath` ("sigh" | "inhale" | "exhale"), optional explicit
  `rate`/`pitch`/`gainDb`, and intentional actor `pauseAfterSec` between thoughts.
- Broadcast Reels vocal mastering: warm chest EQ, subtle presence, gentle compression, and
  `loudnorm` to -16 LUFS / -1.5 dBTP (zero flat quiet -28 dB TTS!).
- Word-accurate timestamp alignment across intentional emotional pauses for Hinglish captions
  and RMS lip-sync.
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import subprocess
import wave
from pathlib import Path
from typing import Any

import edge_tts
import numpy as np
from mutagen.mp3 import MP3

SR = 48_000
TICKS_PER_MS = 10_000.0
PIPELINE_VER = "cinema-v3.1"

DEFAULT_ACTOR_VOICE: dict[str, dict[str, str]] = {
    "meera": {"voice": "hi-IN-SwaraNeural", "rate": "-2%", "pitch": "+0Hz"},
    "behen": {"voice": "hi-IN-SwaraNeural", "rate": "+6%", "pitch": "+0Hz"},
    "bhai": {"voice": "hi-IN-MadhurNeural", "rate": "+4%", "pitch": "-8Hz"},
    "aap": {"voice": "hi-IN-MadhurNeural", "rate": "+1%", "pitch": "+5Hz"},
    "customer-phone": {"voice": "hi-IN-SwaraNeural", "rate": "+24%", "pitch": "+11Hz"},
    "arjun": {"voice": "hi-IN-MadhurNeural", "rate": "+5%", "pitch": "+2Hz"},
    "kabir": {"voice": "hi-IN-MadhurNeural", "rate": "+1%", "pitch": "-7Hz"},
    "office-caller": {"voice": "hi-IN-SwaraNeural", "rate": "+28%", "pitch": "+9Hz"},
}

EMOTION_PRESETS: dict[str, dict[str, Any]] = {
    "neutral": {
        "rate": "+0%",
        "pitch": "+0Hz",
        "gain_db": 0.0,
        "eq": "highpass=f=85,equalizer=f=220:t=q:w=1.2:g=1.6,equalizer=f=3200:t=q:w=1.4:g=1.2",
        "room": "",
    },
    "warm": {
        "rate": "-5%",
        "pitch": "-1Hz",
        "gain_db": 0.6,
        "eq": "highpass=f=80,equalizer=f=210:t=q:w=1.2:g=2.5,equalizer=f=3200:t=q:w=1.5:g=1.8,equalizer=f=8800:t=q:w=1.2:g=1.2",
        "room": "aecho=0.8:0.88:18|32:0.05|0.03",
    },
    "intimate": {
        "rate": "-8%",
        "pitch": "-3Hz",
        "gain_db": 0.0,
        "eq": "highpass=f=75,equalizer=f=185:t=q:w=1.1:g=3.2,equalizer=f=3000:t=q:w=1.5:g=1.4,lowpass=f=9600",
        "room": "aecho=0.8:0.88:16|29:0.07|0.04",
    },
    "vulnerable": {
        "rate": "-9%",
        "pitch": "-2Hz",
        "gain_db": -0.6,
        "eq": "highpass=f=80,equalizer=f=200:t=q:w=1.1:g=2.6,equalizer=f=4200:t=q:w=1.4:g=-1.6,lowpass=f=9000",
        "room": "aecho=0.8:0.88:18|34:0.07|0.04",
    },
    "tired": {
        "rate": "-7%",
        "pitch": "-4Hz",
        "gain_db": -0.8,
        "eq": "highpass=f=85,equalizer=f=180:t=q:w=1.2:g=2.4,equalizer=f=3800:t=q:w=1.3:g=-2.2,lowpass=f=8400",
        "room": "aecho=0.8:0.88:18|32:0.05|0.03",
    },
    "smiling": {
        "rate": "-4%",
        "pitch": "+3Hz",
        "gain_db": 0.9,
        "eq": "highpass=f=85,equalizer=f=240:t=q:w=1.3:g=1.8,equalizer=f=3500:t=q:w=1.4:g=2.5,equalizer=f=9500:t=q:w=1.2:g=2.0",
        "room": "aecho=0.8:0.88:16|28:0.05|0.03",
    },
    "relieved": {
        "rate": "-6%",
        "pitch": "+1Hz",
        "gain_db": 0.5,
        "eq": "highpass=f=80,equalizer=f=215:t=q:w=1.2:g=2.4,equalizer=f=3200:t=q:w=1.5:g=1.8,equalizer=f=8500:t=q:w=1.2:g=1.1",
        "room": "aecho=0.8:0.88:18|32:0.06|0.03",
    },
    "confident": {
        "rate": "+2%",
        "pitch": "+0Hz",
        "gain_db": 1.0,
        "eq": "highpass=f=90,equalizer=f=190:t=q:w=1.2:g=2.0,equalizer=f=2800:t=q:w=1.5:g=2.4",
        "room": "",
    },
    "hurried": {
        "rate": "+14%",
        "pitch": "+3Hz",
        "gain_db": 0.5,
        "eq": "highpass=f=120,equalizer=f=2600:t=q:w=1.5:g=2.2",
        "room": "",
    },
    "whisper": {
        "rate": "-10%",
        "pitch": "-3Hz",
        "gain_db": -1.8,
        "eq": "highpass=f=175,equalizer=f=3500:t=q:w=1.4:g=2.8,lowpass=f=7600",
        "room": "aecho=0.8:0.88:14|26:0.08|0.05",
    },
    "excited": {
        "rate": "+8%",
        "pitch": "+5Hz",
        "gain_db": 1.0,
        "eq": "highpass=f=95,equalizer=f=3400:t=q:w=1.4:g=2.6,equalizer=f=9000:t=q:w=1.2:g=1.8",
        "room": "",
    },
}


def fmt_srt(ms: float) -> str:
    ms_int = max(0, int(round(ms)))
    h = ms_int // 3_600_000
    m = (ms_int % 3_600_000) // 60_000
    s = (ms_int % 60_000) // 1_000
    rem = ms_int % 1_000
    return f"{h:02d}:{m:02d}:{s:02d},{rem:03d}"


def decode_to_f32(audio_path: Path, sr: int = SR) -> np.ndarray:
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(audio_path), "-f", "f32le", "-ac", "1", "-ar", str(sr), "pipe:1"],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(proc.stdout, dtype=np.float32).copy()


def write_f32_wav(samples: np.ndarray, wav_path: Path, sr: int = SR) -> None:
    clipped = np.clip(samples, -1.0, 1.0)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(wav_path), "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def make_breath_samples(kind: str, seed: int = 11) -> np.ndarray:
    """Subtle, organic human breath/sigh lead-in shaped with soft vocal-tract bandpass."""
    rng = np.random.default_rng(seed)
    if kind == "sigh":
        dur = 0.44
        n = int(SR * dur)
        t = np.linspace(0, dur, n, endpoint=False)
        noise = rng.normal(0, 1.0, n)
        # Soft breath formant smoothing (moving average diff = gentle airy chest exhale)
        lo = np.convolve(noise, np.ones(18) / 18.0, mode="same")
        hi = np.convolve(noise, np.ones(68) / 68.0, mode="same")
        airy = lo - hi
        # Faint warm voiced sigh whisper descending smoothly (310 -> 205 Hz)
        f_inst = 310.0 * np.exp(-t * 1.1)
        phase = 2.0 * np.pi * np.cumsum(f_inst) / SR
        voic = 0.055 * np.sin(phase)
        env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.35 * np.exp(-t * 1.4)
        sig = (0.32 * airy + voic) * env
        return (sig * 0.20).astype(np.float32)  # subtle intimate breath (~ -18..-22 dB)
    if kind == "exhale":
        dur = 0.30
        n = int(SR * dur)
        t = np.linspace(0, dur, n, endpoint=False)
        noise = rng.normal(0, 1.0, n)
        lo = np.convolve(noise, np.ones(14) / 14.0, mode="same")
        hi = np.convolve(noise, np.ones(56) / 56.0, mode="same")
        env = (t / dur) ** 0.45 * np.exp(-t * 6.0)
        return ((lo - hi) * env * 0.14).astype(np.float32)
    # "inhale"
    dur = 0.24
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.normal(0, 1.0, n)
    lo = np.convolve(noise, np.ones(10) / 10.0, mode="same")
    hi = np.convolve(noise, np.ones(42) / 42.0, mode="same")
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return ((lo - hi) * env * 0.11).astype(np.float32)


def extract_rms(mp3_path: Path, fps: int = 30) -> list[float]:
    sr = 16_000
    samples = decode_to_f32(mp3_path, sr=sr)
    if samples.size == 0:
        return [0.0]
    hop = max(1, int(round(sr / fps)))
    nf = max(1, int(np.ceil(samples.size / hop)))
    padded = np.pad(samples, (0, nf * hop - samples.size))
    rms = np.sqrt(np.mean(padded.reshape(nf, hop) ** 2, axis=1))
    active = rms[rms > 0.005]
    ref = max(float(np.percentile(active, 95)) if active.size > 0 else 0.05, 0.025)
    norm = np.clip((rms - 0.010) / ref, 0.0, 1.0)
    smooth = np.convolve(norm, np.array([0.22, 0.56, 0.22], dtype=np.float32), mode="same")
    return [round(float(0.0 if v < 0.045 else v), 3) for v in smooth]


def apply_segment_fx(in_mp3: Path, out_wav: Path, preset: dict[str, Any], gain_db: float) -> None:
    """Applies emotion-specific EQ, gentle proximity warmth, and clean head/tail trim WITHOUT killing intentional pauseAfterSec beats."""
    filters = [
        # Trim dead leading silence and gently tighten accidental >0.36s Edge-TTS punctuation gaps to crisp 0.14s micro-breaths
        "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-46dB:"
        "stop_periods=-1:stop_duration=0.36:stop_threshold=-44dB:stop_silence=0.14",
        # Clean dead tail silence via reverse-trim-reverse
        "areverse",
        "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-46dB",
        "areverse",
    ]
    if preset.get("eq"):
        filters.append(preset["eq"])
    if preset.get("room"):
        filters.append(preset["room"])
    if abs(gain_db) > 0.05:
        filters.append(f"volume={gain_db:.2f}dB")

    # Gentle micro fade-in/out to prevent clicks between stitched emotional beats
    filters.append("afade=t=in:st=0:d=0.018")
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(in_mp3),
            "-af", ",".join(filters),
            "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le",
            str(out_wav),
        ],
        check=True,
    )


def master_final_voice(raw_wav: Path, out_mp3: Path) -> None:
    """Broadcast Instagram Reels vocal mastering: smooth compression + loudness normalization (-16 LUFS)."""
    af = (
        "acompressor=threshold=-20dB:ratio=2.8:attack=12:release=140:makeup=2.2dB,"
        "loudnorm=I=-16:TP=-1.5:LRA=9,"
        "alimiter=limit=0.92"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(raw_wav),
            "-af", af,
            "-ar", str(SR), "-ac", "1",
            "-c:a", "libmp3lame", "-q:a", "2",
            str(out_mp3),
        ],
        check=True,
    )


def allocate_caption_tokens(
    caption_text: str,
    raw_tokens: list[dict[str, Any]],
    seg_dur_ms: float,
    offset_ms: float,
) -> list[dict[str, Any]]:
    cwords = [w for w in caption_text.split() if w.strip()]
    if not cwords:
        return []
    s0 = raw_tokens[0]["startMs"] if raw_tokens else 0.0
    s1 = raw_tokens[-1]["endMs"] if raw_tokens else seg_dur_ms
    span = max(140.0, s1 - s0)
    tot = sum(max(1, len(w)) for w in cwords) or 1
    cur = s0
    out = []
    for w in cwords:
        ws = (max(1, len(w)) / tot) * span
        out.append({
            "text": w,
            "startMs": round(offset_ms + cur, 1),
            "endMs": round(offset_ms + cur + max(45.0, ws), 1),
        })
        cur += ws
    return out


async def synth_raw_edge(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    raw_mp3: Path,
) -> tuple[float, list[dict[str, Any]]]:
    last_err: Exception | None = None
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
                dur_ms = float(MP3(str(raw_mp3)).info.length) * 1000.0
                if not tokens:
                    words = text.split()
                    cur = 0.0
                    tot = sum(max(1, len(w)) for w in words) or 1
                    for w in words:
                        sp = (max(1, len(w)) / tot) * dur_ms
                        tokens.append({"text": w, "startMs": round(cur, 1), "endMs": round(cur + sp, 1)})
                        cur += sp
                await asyncio.sleep(0.28)
                return dur_ms, tokens
        except Exception as err:
            last_err = err
            await asyncio.sleep(1.1 * attempt)
    raise RuntimeError(f"TTS failed for voice={voice}: {last_err}")


async def synth_beat_audio(
    beat: dict[str, Any],
    speaker: str,
    mp3_path: Path,
    meta_path: Path,
    work_dir: Path,
) -> tuple[float, list[dict[str, Any]]]:
    defs = DEFAULT_ACTOR_VOICE.get(speaker, DEFAULT_ACTOR_VOICE["aap"])
    base_voice = beat.get("voice") or defs["voice"]
    base_emotion = beat.get("emotion") or "warm"

    raw_segments = beat.get("segments")
    if not raw_segments:
        raw_segments = [
            {
                "ttsText": beat["ttsText"],
                "captionText": beat.get("captionText"),
                "emotion": base_emotion,
                "rate": beat.get("rate") or defs["rate"],
                "pitch": beat.get("pitch") or defs["pitch"],
                "breath": beat.get("breath"),
                "pauseAfterSec": 0.0,
            }
        ]

    cache_payload = {
        "ver": PIPELINE_VER,
        "voice": base_voice,
        "segments": raw_segments,
    }
    key = hashlib.sha256(json.dumps(cache_payload, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()
    if mp3_path.exists() and meta_path.exists():
        try:
            c = json.loads(meta_path.read_text(encoding="utf-8"))
            if c.get("key") == key and mp3_path.stat().st_size > 0:
                return float(c["durMs"]), list(c["tokens"])
        except Exception:
            pass

    stitched_parts: list[np.ndarray] = []
    merged_tokens: list[dict[str, Any]] = []
    cursor_ms = 0.0

    bid = beat["id"]
    for idx, seg in enumerate(raw_segments):
        emo = seg.get("emotion") or base_emotion
        preset = EMOTION_PRESETS.get(emo, EMOTION_PRESETS["warm"])
        seg_voice = seg.get("voice") or base_voice
        seg_rate = seg.get("rate") or preset["rate"]
        seg_pitch = seg.get("pitch") or preset["pitch"]
        seg_gain = float(seg.get("gainDb", preset["gain_db"]))
        # Edge-TTS treats Devanagari/Unicode ellipsis as a ~850ms hard stall; keep captions expressive while keeping speech fluid!
        seg_text = " ".join(str(seg["ttsText"]).replace("…", " ").replace("...", " ").split()).strip(" ,")
        breath = seg.get("breath")
        pause_after_sec = float(seg.get("pauseAfterSec", 0.0))

        # Subtle organic human breath/sigh lead-in before emotional clause
        if breath in ("sigh", "inhale", "exhale"):
            b_samples = make_breath_samples(breath, seed=abs(hash(f"{bid}-{idx}")) % 10000)
            stitched_parts.append(b_samples)
            cursor_ms += (b_samples.size / SR) * 1000.0
            # Tiny natural 60ms settle between sigh and first word
            gap = np.zeros(int(SR * 0.06), dtype=np.float32)
            stitched_parts.append(gap)
            cursor_ms += 60.0

        seg_raw_mp3 = work_dir / f"{bid}.seg{idx}.raw.mp3"
        seg_fx_wav = work_dir / f"{bid}.seg{idx}.fx.wav"
        raw_dur_ms, raw_tokens = await synth_raw_edge(seg_text, seg_voice, seg_rate, seg_pitch, seg_raw_mp3)
        apply_segment_fx(seg_raw_mp3, seg_fx_wav, preset, seg_gain)
        seg_raw_mp3.unlink(missing_ok=True)

        seg_samples = decode_to_f32(seg_fx_wav, sr=SR)
        seg_fx_wav.unlink(missing_ok=True)
        seg_dur_ms = (seg_samples.size / SR) * 1000.0
        if seg_dur_ms < 80.0:
            seg_dur_ms = raw_dur_ms

        # Gentle tail micro-fade per segment
        fade_len = min(seg_samples.size, int(SR * 0.032))
        if fade_len > 0:
            seg_samples[-fade_len:] *= np.linspace(1.0, 0.0, fade_len, dtype=np.float32)

        scale = seg_dur_ms / max(1.0, raw_dur_ms)
        scaled_tokens = [
            {
                "text": t["text"],
                "startMs": round(t["startMs"] * scale, 1),
                "endMs": round(max(t["startMs"] * scale + 35.0, t["endMs"] * scale), 1),
            }
            for t in raw_tokens
        ]

        cap_text = seg.get("captionText")
        if cap_text:
            merged_tokens.extend(allocate_caption_tokens(str(cap_text), scaled_tokens, seg_dur_ms, cursor_ms))
        else:
            for tk in scaled_tokens:
                merged_tokens.append({
                    "text": tk["text"],
                    "startMs": round(cursor_ms + tk["startMs"], 1),
                    "endMs": round(cursor_ms + tk["endMs"], 1),
                })

        stitched_parts.append(seg_samples)
        cursor_ms += seg_dur_ms

        if pause_after_sec > 0.01 and idx < len(raw_segments) - 1:
            pause_samples = np.zeros(int(SR * pause_after_sec), dtype=np.float32)
            stitched_parts.append(pause_samples)
            cursor_ms += pause_after_sec * 1000.0

    combined = np.concatenate(stitched_parts) if stitched_parts else np.zeros(int(SR * 0.1), dtype=np.float32)
    raw_combined_wav = work_dir / f"{bid}.combined.wav"
    write_f32_wav(combined, raw_combined_wav, sr=SR)
    master_final_voice(raw_combined_wav, mp3_path)
    raw_combined_wav.unlink(missing_ok=True)

    final_dur_ms = float(MP3(str(mp3_path)).info.length) * 1000.0
    # Re-scale token timestamps slightly if encoder added container padding
    if cursor_ms > 1.0:
        final_scale = final_dur_ms / cursor_ms
        # Keep tight sync without stretching trailing padding
        if 0.92 <= final_scale <= 1.08:
            merged_tokens = [
                {
                    "text": t["text"],
                    "startMs": round(t["startMs"] * final_scale, 1),
                    "endMs": round(t["endMs"] * final_scale, 1),
                }
                for t in merged_tokens
            ]

    meta_path.write_text(
        json.dumps({"key": key, "durMs": final_dur_ms, "tokens": merged_tokens}, ensure_ascii=False),
        encoding="utf-8",
    )
    return final_dur_ms, merged_tokens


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
        has_speech = bool(beat.get("segments") or beat.get("ttsText"))
        lead_ms = float(beat.get("leadInSec", 0.08)) * 1000.0
        tail_ms = float(beat.get("tailOutSec", 0.14)) * 1000.0
        min_ms = float(beat.get("minDurationSec", 1.2)) * 1000.0

        audio_file = None
        audio_dur_ms = 0.0
        lip_sync: list[float] = []
        words_out: list[dict[str, Any]] = []

        if has_speech and speaker:
            mp3_path = out_dir / f"{bid}.mp3"
            meta_path = out_dir / f"{bid}.meta.json"
            audio_dur_ms, disp = await synth_beat_audio(beat, speaker, mp3_path, meta_path, out_dir)
            lip_sync = extract_rms(mp3_path, fps=fps)
            audio_file = f"generated/{pid}/{bid}.mp3"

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

    print(f"[Cinema TTS v3] {pid}: beats={len(timeline_beats)} total={cur_ms/1000.0:.2f}s ({cur_frame}f)")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--manifest", type=Path, required=True)
    p.add_argument("--out-dir", type=Path, required=True)
    p.add_argument("--srt-out", type=Path, default=None)
    args = p.parse_args()
    asyncio.run(run(args.manifest, args.out_dir, args.srt_out))


if __name__ == "__main__":
    main()
