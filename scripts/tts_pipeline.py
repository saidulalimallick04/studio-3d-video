#!/usr/bin/env python3
"""
Multilingual TTS + Word-Timing + Lip-Sync Amplitude Envelope Pipeline.

Uses Microsoft Edge neural TTS (`edge-tts`) with zero API keys required.
Supports Hindi (`hi`), Bengali (`bn`), and English (`en`) out of the box.
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

import edge_tts
import numpy as np
from mutagen.mp3 import MP3

DEFAULT_VOICES: dict[str, dict[str, str]] = {
    "hi": {"voice": "hi-IN-MadhurNeural", "rate": "+0%", "pitch": "+0Hz"},
    "bn": {"voice": "bn-IN-BashkarNeural", "rate": "+0%", "pitch": "+0Hz"},
    "en": {"voice": "en-IN-PrabhatNeural", "rate": "+0%", "pitch": "+0Hz"},
}

TICKS_PER_MS = 10_000.0  # edge-tts offset/duration are in 100ns ticks


def format_srt_timestamp(ms: float) -> str:
    ms_int = max(0, int(round(ms)))
    hours = ms_int // 3_600_000
    minutes = (ms_int % 3_600_000) // 60_000
    seconds = (ms_int % 60_000) // 1_000
    millis = ms_int % 1_000
    return f"{hours:02d}:{minutes:02d}:{seconds:02d},{millis:03d}"


def extract_lip_sync_envelope(mp3_path: Path, fps: int = 30) -> list[float]:
    """Decode MP3 via ffmpeg to 16kHz mono float32 and compute RMS per video frame."""
    sample_rate = 16_000
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        str(mp3_path),
        "-f",
        "f32le",
        "-ac",
        "1",
        "-ar",
        str(sample_rate),
        "pipe:1",
    ]
    proc = subprocess.run(cmd, capture_output=True, check=True)
    samples = np.frombuffer(proc.stdout, dtype=np.float32)
    if samples.size == 0:
        return [0.0]

    hop = max(1, int(round(sample_rate / fps)))
    n_frames = max(1, int(np.ceil(samples.size / hop)))
    padded = np.pad(samples, (0, n_frames * hop - samples.size))
    frames = padded.reshape(n_frames, hop)
    rms = np.sqrt(np.mean(frames * frames, axis=1))

    # Normalize robustly using 96th percentile so speech opens mouth crisply
    active = rms[rms > 0.004]
    ref = float(np.percentile(active, 96)) if active.size > 0 else 0.05
    ref = max(ref, 0.02)
    norm = np.clip((rms - 0.008) / ref, 0.0, 1.0)

    # Subtle 3-tap smoothing so jaw motion feels crisp yet fluid
    kernel = np.array([0.2, 0.6, 0.2], dtype=np.float32)
    smooth = np.convolve(norm, kernel, mode="same")
    smooth = np.where(smooth < 0.04, 0.0, smooth)
    return [round(float(v), 3) for v in smooth]


def fallback_word_timings(text: str, duration_ms: float) -> list[dict[str, Any]]:
    """Proportional word timing fallback if a voice omits WordBoundary events."""
    words = [w for w in text.split() if w.strip()]
    if not words:
        return []
    weights = [max(1, len(w)) for w in words]
    total_w = sum(weights)
    cursor = 0.0
    tokens: list[dict[str, Any]] = []
    for w, wt in zip(words, weights):
        span = (wt / total_w) * duration_ms
        tokens.append(
            {
                "text": w,
                "startMs": round(cursor, 1),
                "endMs": round(cursor + span, 1),
            }
        )
        cursor += span
    return tokens


FALLBACK_VOICES: dict[str, list[str]] = {
    "hi-IN-MadhurNeural": ["hi-IN-SwaraNeural"],
    "hi-IN-SwaraNeural": ["hi-IN-MadhurNeural"],
    "bn-IN-BashkarNeural": ["bn-BD-PradeepNeural", "bn-IN-TanishaaNeural"],
    "bn-IN-TanishaaNeural": ["bn-BD-NabanitaNeural", "bn-IN-BashkarNeural"],
    "en-IN-PrabhatNeural": ["en-IN-NeerjaNeural"],
    "en-IN-NeerjaNeural": ["en-IN-PrabhatNeural"],
}


async def synthesize_segment(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    out_mp3: Path,
    meta_cache: Path,
) -> tuple[float, list[dict[str, Any]]]:
    cache_key = hashlib.sha256(
        f"{text}|{voice}|{rate}|{pitch}|v1".encode("utf-8")
    ).hexdigest()

    if out_mp3.exists() and meta_cache.exists():
        try:
            cached = json.loads(meta_cache.read_text(encoding="utf-8"))
            if cached.get("cacheKey") == cache_key and out_mp3.stat().st_size > 0:
                return float(cached["audioDurationMs"]), list(cached["tokens"])
        except Exception:
            pass

    word_tokens: list[dict[str, Any]] = []
    sentence_tokens: list[dict[str, Any]] = []
    audio_bytes = bytearray()
    used_voice = voice

    candidates = [voice] + FALLBACK_VOICES.get(voice, [])
    last_err: Exception | None = None
    for cand_voice in candidates:
        for attempt in range(1, 4):
            try:
                word_tokens.clear()
                sentence_tokens.clear()
                audio_bytes.clear()
                communicate = edge_tts.Communicate(
                    text=text,
                    voice=cand_voice,
                    rate=rate,
                    pitch=pitch,
                    boundary="WordBoundary",
                )
                async for chunk in communicate.stream():
                    ctype = chunk.get("type")
                    if ctype == "audio":
                        audio_bytes.extend(chunk["data"])
                    elif ctype == "WordBoundary":
                        start_ms = float(chunk["offset"]) / TICKS_PER_MS
                        end_ms = start_ms + float(chunk["duration"]) / TICKS_PER_MS
                        word_tokens.append(
                            {
                                "text": str(chunk["text"]).strip(),
                                "startMs": round(start_ms, 1),
                                "endMs": round(max(end_ms, start_ms + 30.0), 1),
                            }
                        )
                    elif ctype == "SentenceBoundary":
                        start_ms = float(chunk["offset"]) / TICKS_PER_MS
                        end_ms = start_ms + float(chunk["duration"]) / TICKS_PER_MS
                        sentence_tokens.append(
                            {
                                "text": str(chunk["text"]).strip(),
                                "startMs": round(start_ms, 1),
                                "endMs": round(max(end_ms, start_ms + 120.0), 1),
                            }
                        )
                if audio_bytes:
                    used_voice = cand_voice
                    if cand_voice != voice:
                        print(f"[TTS] Fallback voice used: {voice} -> {cand_voice}")
                    break
            except Exception as err:
                last_err = err
                wait_s = 1.4 * attempt
                print(
                    f"[TTS] Retry {attempt}/3 for voice={cand_voice} after error: {err} (wait {wait_s:.1f}s)"
                )
                await asyncio.sleep(wait_s)
        if audio_bytes:
            break

    if not audio_bytes:
        raise RuntimeError(f"No audio received from edge-tts for voice={voice}: {last_err}")

    # Small pause between WebSocket calls to avoid rate limiting
    await asyncio.sleep(0.45)

    out_mp3.write_bytes(bytes(audio_bytes))
    audio_duration_ms = float(MP3(str(out_mp3)).info.length) * 1000.0

    if word_tokens:
        tokens = word_tokens
    elif sentence_tokens:
        tokens = []
        for s in sentence_tokens:
            sub_words = [w for w in s["text"].split() if w.strip()]
            if not sub_words:
                continue
            span = max(80.0, s["endMs"] - s["startMs"])
            total_len = sum(max(1, len(w)) for w in sub_words)
            cur = s["startMs"]
            for w in sub_words:
                w_span = (max(1, len(w)) / total_len) * span
                tokens.append(
                    {
                        "text": w,
                        "startMs": round(cur, 1),
                        "endMs": round(cur + w_span, 1),
                    }
                )
                cur += w_span
    else:
        tokens = fallback_word_timings(text, audio_duration_ms)

    meta_cache.write_text(
        json.dumps(
            {
                "cacheKey": cache_key,
                "voice": used_voice,
                "rate": rate,
                "pitch": pitch,
                "audioDurationMs": round(audio_duration_ms, 2),
                "tokens": tokens,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    return audio_duration_ms, tokens


def build_srt_cues(scenes: list[dict[str, Any]], max_words: int = 7) -> str:
    """Group word tokens per scene into clean SRT subtitle blocks."""
    cues: list[str] = []
    idx = 1
    for scene in scenes:
        words = scene["words"]
        if not words:
            continue
        for i in range(0, len(words), max_words):
            chunk = words[i : i + max_words]
            start_ms = chunk[0]["absStartMs"]
            end_ms = max(start_ms + 350.0, chunk[-1]["absEndMs"])
            text = " ".join(w["text"] for w in chunk)
            cues.append(
                f"{idx}\n{format_srt_timestamp(start_ms)} --> {format_srt_timestamp(end_ms)}\n{text}\n"
            )
            idx += 1
    return "\n".join(cues)


async def list_voices(locale_filter: str | None) -> None:
    voices = await edge_tts.list_voices()
    prefixes = [locale_filter] if locale_filter else ["hi-", "bn-", "en-IN", "en-US"]
    for v in sorted(voices, key=lambda x: x["ShortName"]):
        sn = v["ShortName"]
        if any(sn.startswith(p) for p in prefixes):
            print(f"{sn:34s} {v.get('Gender', ''):8s} {v.get('Locale', '')}")


async def run_pipeline(manifest_path: Path, lang: str, out_dir: Path, srt_out: Path | None) -> None:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    fps = int(manifest.get("fps", 30))
    project_id = manifest["projectId"]

    out_dir.mkdir(parents=True, exist_ok=True)
    voice_overrides = (manifest.get("voices") or {}).get(lang) or {}
    defaults = DEFAULT_VOICES.get(lang, DEFAULT_VOICES["en"])
    voice = voice_overrides.get("voice", defaults["voice"])
    rate = voice_overrides.get("rate", defaults["rate"])
    pitch = voice_overrides.get("pitch", defaults["pitch"])

    timeline_scenes: list[dict[str, Any]] = []
    cursor_ms = 0.0
    cursor_frame = 0

    for scene in manifest["scenes"]:
        scene_id = scene["id"]
        narration = scene["narration"].get(lang)
        if not narration:
            raise ValueError(f"Scene '{scene_id}' is missing narration for lang='{lang}'")

        pad = scene.get("durationPadSec") or {}
        lead_in_ms = float(pad.get("leadIn", 0.35)) * 1000.0
        tail_out_ms = float(pad.get("tailOut", 0.55)) * 1000.0

        scene_voice = (scene.get("voiceOverride") or {}).get(lang) or voice
        scene_pitch = (scene.get("voicePitchOverride") or {}).get(lang) or pitch
        mp3_path = out_dir / f"{scene_id}.mp3"
        cache_path = out_dir / f"{scene_id}.meta.json"

        audio_dur_ms, raw_tokens = await synthesize_segment(
            text=narration,
            voice=scene_voice,
            rate=rate,
            pitch=scene_pitch,
            out_mp3=mp3_path,
            meta_cache=cache_path,
        )

        lip_sync = extract_lip_sync_envelope(mp3_path, fps=fps)

        total_scene_ms = lead_in_ms + audio_dur_ms + tail_out_ms
        duration_frames = max(int(round(fps * 1.8)), int(np.ceil((total_scene_ms / 1000.0) * fps)))
        snapped_scene_ms = (duration_frames / fps) * 1000.0

        # If captionText is provided (e.g., Romanized Hinglish over Devanagari audio),
        # preserve the natural spoken MP3 timing window while displaying captionText words.
        caption_override = (scene.get("captionText") or {}).get(lang)
        if caption_override:
            cap_words = [w for w in caption_override.split() if w.strip()]
            span_start = raw_tokens[0]["startMs"] if raw_tokens else 0.0
            span_end = raw_tokens[-1]["endMs"] if raw_tokens else audio_dur_ms
            span_ms = max(120.0, span_end - span_start)
            total_len = sum(max(1, len(w)) for w in cap_words) or 1
            cur = span_start
            display_tokens = []
            for w in cap_words:
                w_span = (max(1, len(w)) / total_len) * span_ms
                display_tokens.append(
                    {
                        "text": w,
                        "startMs": round(cur, 1),
                        "endMs": round(cur + max(40.0, w_span), 1),
                    }
                )
                cur += w_span
        else:
            display_tokens = raw_tokens

        words_with_offsets = []
        for tok in display_tokens:
            rel_start = lead_in_ms + tok["startMs"]
            rel_end = lead_in_ms + tok["endMs"]
            words_with_offsets.append(
                {
                    "text": tok["text"],
                    "relStartMs": round(rel_start, 1),
                    "relEndMs": round(rel_end, 1),
                    "absStartMs": round(cursor_ms + rel_start, 1),
                    "absEndMs": round(cursor_ms + rel_end, 1),
                }
            )

        timeline_scenes.append(
            {
                "id": scene_id,
                "audioFile": f"generated/{project_id}/{lang}/{scene_id}.mp3",
                "voice": scene_voice,
                "startFrame": cursor_frame,
                "durationFrames": duration_frames,
                "startMs": round(cursor_ms, 1),
                "durationMs": round(snapped_scene_ms, 1),
                "leadInMs": round(lead_in_ms, 1),
                "audioDurationMs": round(audio_dur_ms, 1),
                "tailOutMs": round(tail_out_ms, 1),
                "narrationText": narration,
                "words": words_with_offsets,
                "lipSync": lip_sync,
            }
        )

        cursor_frame += duration_frames
        cursor_ms += snapped_scene_ms

    timeline = {
        "projectId": project_id,
        "lang": lang,
        "voice": voice,
        "fps": fps,
        "totalFrames": cursor_frame,
        "totalDurationMs": round(cursor_ms, 1),
        "scenes": timeline_scenes,
    }

    timeline_path = out_dir / "timeline.json"
    timeline_path.write_text(json.dumps(timeline, ensure_ascii=False, indent=2), encoding="utf-8")

    srt_content = build_srt_cues(timeline_scenes, max_words=6 if lang in ("hi", "bn") else 7)
    srt_path = srt_out if srt_out else (out_dir / "subtitles.srt")
    srt_path.parent.mkdir(parents=True, exist_ok=True)
    srt_path.write_text(srt_content, encoding="utf-8")

    print(
        f"[TTS] {lang}: voice={voice} scenes={len(timeline_scenes)} "
        f"total={cursor_ms/1000.0:.2f}s ({cursor_frame}f) -> {timeline_path}"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate multilingual neural TTS, lip-sync & SRT")
    parser.add_argument("--manifest", type=Path, help="Path to JSON scene manifest")
    parser.add_argument("--lang", choices=["en", "hi", "bn"], help="Language code")
    parser.add_argument("--out-dir", type=Path, help="Output directory under public/generated/...")
    parser.add_argument("--srt-out", type=Path, help="Optional extra SRT destination path")
    parser.add_argument("--list-voices", action="store_true", help="List available edge-tts voices")
    parser.add_argument("--locale", type=str, default=None, help="Locale prefix filter for --list-voices")
    args = parser.parse_args()

    if args.list_voices:
        asyncio.run(list_voices(args.locale))
        return

    if not args.manifest or not args.lang or not args.out_dir:
        parser.error("--manifest, --lang, and --out-dir are required unless --list-voices is used")

    asyncio.run(run_pipeline(args.manifest, args.lang, args.out_dir, args.srt_out))


if __name__ == "__main__":
    main()
