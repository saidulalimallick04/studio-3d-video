#!/usr/bin/env python3
"""
Generate multi-speaker single-breath Hinglish voiceovers (edge-tts + silenceremove),
RMS lip-sync envelopes, timeline.json, SRT subtitles, and synchronized procedural
BGM/foley bed for CTRL+Z Episode 1 ("THE FIRST SNAP").
"""

from __future__ import annotations

import asyncio
import json
import subprocess
import wave
from pathlib import Path
from typing import Any

import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parent.parent.parent
MANIFEST_PATH = ROOT / "projects" / "2d-chibi-anime" / "ctrlz-ep01.json"
GEN_DIR = ROOT / "public" / "generated" / "ctrlz-ep01"
AUDIO_DIR = ROOT / "public" / "audio" / "ctrlz-ep01"
SRT_OUT = ROOT / "out" / "ctrlz-ep01.srt"

SR = 44_100


def fmt_srt_time(ms: float) -> str:
    ms = max(0, int(round(ms)))
    h = ms // 3_600_000
    m = (ms % 3_600_000) // 60_000
    s = (ms % 60_000) // 1000
    r = ms % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{r:03d}"


def run_ffmpeg_duration_ms(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out) * 1000.0


def extract_lipsync(mp3_path: Path, fps: int = 30) -> list[float]:
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(mp3_path), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"]
    )
    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if samples.size == 0:
        return []
    win = max(1, int(16000 / fps))
    vals: list[float] = []
    for i in range(0, samples.size, win):
        chunk = samples[i : i + win]
        rms = float(np.sqrt(np.mean(chunk * chunk))) if chunk.size else 0.0
        vals.append(rms)
    peak = max(vals) if vals else 1e-6
    norm = [round(min(1.0, max(0.0, (v / max(peak, 1e-5)) * 1.45 - 0.08)), 3) for v in vals]
    return norm


async def synth_line(text: str, voice: str, rate: str, pitch: str, out_mp3: Path, phone_eq: bool = False) -> float:
    raw_mp3 = out_mp3.with_suffix(".raw.mp3")
    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    await comm.save(str(raw_mp3))

    # Single-breath natural speech compaction: strip dead pauses >200ms down to 85ms!
    af_filters = [
        "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-42dB:stop_periods=-1:stop_duration=0.20:stop_threshold=-42dB:stop_silence=0.085"
    ]
    if phone_eq:
        af_filters.append("highpass=f=320,lowpass=f=3400,volume=1.18")
    else:
        af_filters.append("volume=1.08")

    subprocess.check_call(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(raw_mp3),
            "-af",
            ",".join(af_filters),
            "-ar",
            "44100",
            "-ac",
            "1",
            "-b:a",
            "128k",
            str(out_mp3),
        ]
    )
    raw_mp3.unlink(missing_ok=True)
    return run_ffmpeg_duration_ms(out_mp3)


def add_buf(dest: np.ndarray, sig: np.ndarray, start_s: float, gain: float = 1.0) -> None:
    i0 = int(round(start_s * SR))
    if i0 >= dest.size or i0 + sig.size <= 0:
        return
    s0 = max(0, -i0)
    d0 = max(0, i0)
    n = min(dest.size - d0, sig.size - s0)
    dest[d0 : d0 + n] += sig[s0 : s0 + n] * gain


def write_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray) -> None:
    peak = max(float(np.max(np.abs(left))), float(np.max(np.abs(right))), 1e-6)
    scale = min(1.0, 0.90 / peak)
    stereo = np.stack([np.clip(left * scale, -1.0, 1.0), np.clip(right * scale, -1.0, 1.0)], axis=1)
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def tone(freq_a: float, freq_b: float, dur: float, amp: float = 0.3, decay: float = 6.0) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freqs = np.linspace(freq_a, freq_b, t.size)
    phase = 2 * np.pi * np.cumsum(freqs) / SR
    return np.sin(phase) * np.exp(-t * decay) * amp


def noise_burst(dur: float, amp: float = 0.25, decay: float = 18.0, rng: np.random.Generator | None = None) -> np.ndarray:
    rng = rng or np.random.default_rng(42)
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    n = rng.standard_normal(t.size)
    return n * np.exp(-t * decay) * amp


def build_bed(timeline: dict[str, Any], out_wav: Path) -> None:
    rng = np.random.default_rng(101)
    total_s = timeline["totalDurationMs"] / 1000.0 + 0.1
    n = int(total_s * SR)
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)
    t_all = np.linspace(0, total_s, n, endpoint=False)

    beats = {b["id"]: b for b in timeline["beats"]}
    t_title = beats["b3-title-sting"]["startMs"] / 1000.0
    t_spill = (beats["b5-kabir-bump"]["startMs"] + beats["b5-kabir-bump"]["audioDurationMs"] + 160) / 1000.0
    t_rewind = beats["b7-rewind-fx"]["startMs"] / 1000.0
    t_rewind_end = (beats["b7-rewind-fx"]["startMs"] + beats["b7-rewind-fx"]["durationMs"]) / 1000.0
    t_catch = (beats["b8-kabir-repeat"]["startMs"] + beats["b8-kabir-repeat"]["audioDurationMs"] + 90) / 1000.0
    t_blank = beats["b11-tara-blank"]["startMs"] / 1000.0
    t_freeze = beats["b12-freeze-hit"]["startMs"] / 1000.0

    # --- 1. Cozy cafe lo-fi chord bed (ducks sharply during rewind & cliffhanger!) ---
    bpm = 96.0
    beat_len = 60.0 / bpm
    chords = [
        (261.63, 329.63, 392.00, 493.88),  # Cmaj7
        (220.00, 261.63, 329.63, 392.00),  # Am7
        (174.61, 220.00, 261.63, 329.63),  # Fmaj7
        (196.00, 246.94, 293.66, 392.00),  # G6
    ]
    bar = 0
    pos = 0.0
    while pos < t_blank:
        if t_rewind - 0.1 <= pos <= t_rewind_end + 0.05:
            pos += beat_len * 2
            continue
        ch = chords[bar % len(chords)]
        dur = min(beat_len * 4, max(0.2, total_s - pos))
        tt = np.linspace(0, dur, int(SR * dur), endpoint=False)
        env = np.minimum(1.0, tt / 0.08) * np.exp(-tt * 0.65)
        pad = sum(np.sin(2 * np.pi * f * tt) for f in ch) * 0.032 * env
        add_buf(left, pad, pos, 0.9)
        add_buf(right, pad, pos, 0.85)
        # Soft lo-fi kick & brush tick
        for k in range(4):
            kt = pos + k * beat_len
            if kt < t_rewind - 0.05 or kt > t_rewind_end:
                if kt < t_blank:
                    if k % 2 == 0:
                        kk = tone(108, 42, 0.18, 0.14, 14.0)
                        add_buf(left, kk, kt)
                        add_buf(right, kk, kt)
                    else:
                        tk = noise_burst(0.055, 0.04, 48.0, rng)
                        add_buf(left, tk, kt, 0.85)
                        add_buf(right, tk, kt, 1.0)
        bar += 1
        pos += beat_len * 4

    # Duck gently under dialogue lines using smooth envelope
    duck = np.ones(n, dtype=np.float64)
    for b in timeline["beats"]:
        if b["speaker"] is not None:
            s0 = max(0, int(((b["startMs"] + b["leadInMs"]) / 1000.0 - 0.08) * SR))
            s1 = min(n, int(((b["startMs"] + b["leadInMs"] + b["audioDurationMs"]) / 1000.0 + 0.10) * SR))
            duck[s0:s1] = 0.36
    # Smooth duck edges (~60ms moving average kernel)
    ksize = int(0.06 * SR)
    duck = np.convolve(duck, np.ones(ksize) / ksize, mode="same")
    left *= duck
    right *= duck

    # --- 2. Precision Foley & Story SFX ---
    # Laptop rejection ding + phone buzz (cold open)
    add_buf(left, tone(660, 440, 0.32, 0.15, 7.0), 0.12)
    add_buf(right, tone(660, 440, 0.32, 0.15, 7.0), 0.12)
    for bz in (0.30, 0.56):
        t_b = np.linspace(0, 0.16, int(SR * 0.16), endpoint=False)
        buzz = np.sin(2 * np.pi * 155 * t_b) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * t_b)) * 0.18
        add_buf(left, buzz, bz)
        add_buf(right, buzz, bz)

    # Title sting boom-chime (b3)
    add_buf(left, tone(140, 46, 0.55, 0.42, 6.2), t_title)
    add_buf(right, tone(140, 46, 0.55, 0.42, 6.2), t_title)
    for idx, freq in enumerate((523.25, 659.25, 783.99, 1046.5)):
        ch = tone(freq, freq * 1.005, 0.65, 0.14, 4.0)
        add_buf(left, ch, t_title + 0.06 + idx * 0.055, 0.9)
        add_buf(right, ch, t_title + 0.06 + idx * 0.055, 1.0)

    # Ceramic clatter + chai SPLASH!
    add_buf(left, tone(1650, 920, 0.14, 0.30, 22.0) + noise_burst(0.14, 0.25, 18.0, rng), t_spill - 0.12)
    add_buf(right, tone(1580, 880, 0.14, 0.28, 22.0) + noise_burst(0.14, 0.24, 18.0, rng), t_spill - 0.12)
    sp = noise_burst(0.45, 0.34, 7.5, rng)
    add_buf(left, sp, t_spill + 0.02, 1.0)
    add_buf(right, np.roll(sp, 90), t_spill + 0.02, 0.95)

    # Glasses glint *shing!* -> Crisp Finger SNAP! -> Sepia VHS cassette REWIND!
    add_buf(left, tone(1980, 3100, 0.24, 0.20, 11.0), t_rewind + 0.48)
    add_buf(right, tone(2020, 3200, 0.24, 0.20, 11.0), t_rewind + 0.48)
    # Snap pop at +0.98s into rewind beat
    t_snap = t_rewind + 0.98
    snap_sig = noise_burst(0.065, 0.55, 58.0, rng) + tone(2400, 560, 0.065, 0.35, 42.0)
    add_buf(left, snap_sig, t_snap)
    add_buf(right, snap_sig, t_snap)
    # Magnetic cassette VHS rewind sweep (+1.10s .. +3.45s)
    rw_dur = 2.35
    tt_rw = np.linspace(0, rw_dur, int(SR * rw_dur), endpoint=False)
    whirr = np.sin(2 * np.pi * np.cumsum(380 + 780 * (tt_rw / rw_dur) ** 0.7 + 160 * np.sin(2 * np.pi * 19 * tt_rw)) / SR) * 0.16
    tape_hiss = rng.standard_normal(tt_rw.size) * 0.065
    rw_env = np.minimum(1.0, tt_rw / 0.08) * np.minimum(1.0, (rw_dur - tt_rw) / 0.12)
    rw_sig = (whirr + tape_hiss) * rw_env
    add_buf(left, rw_sig, t_rewind + 1.10, 0.95)
    add_buf(right, np.roll(rw_sig, 180), t_rewind + 1.10, 1.0)
    # Bass thump dropping back into real time!
    add_buf(left, tone(150, 44, 0.38, 0.42, 7.5), t_rewind_end - 0.12)
    add_buf(right, tone(150, 44, 0.38, 0.42, 7.5), t_rewind_end - 0.12)

    # Hero mug catch *whoosh + crisp clink*
    cw = noise_burst(0.22, 0.22, 11.0, rng)
    add_buf(left, cw, t_catch - 0.06)
    add_buf(right, cw, t_catch - 0.06)
    add_buf(left, tone(1760, 1780, 0.20, 0.24, 15.0), t_catch + 0.08)
    add_buf(right, tone(1760, 1780, 0.20, 0.24, 15.0), t_catch + 0.08)

    # Eerie sketchbook reveal low drone + heartbeat
    dr_dur = max(0.5, total_s - t_blank)
    tt_dr = np.linspace(0, dr_dur, int(SR * dr_dur), endpoint=False)
    drone = (np.sin(2 * np.pi * 65.4 * tt_dr) * 0.15 + np.sin(2 * np.pi * 98.0 * tt_dr) * 0.08) * np.minimum(1.0, tt_dr / 0.5)
    add_buf(left, drone, t_blank)
    add_buf(right, drone, t_blank)
    for hb in (0.15, 0.42, 1.15, 1.42):
        add_buf(left, tone(95, 42, 0.18, 0.30, 14.0), t_blank + hb)
        add_buf(right, tone(95, 42, 0.18, 0.30, 14.0), t_blank + hb)

    # FREEZE-FRAME CLIFFHANGER HIT (glitch crack + deep sub + metallic shimmer chime!)
    add_buf(left, tone(132, 34, 0.85, 0.52, 3.8), t_freeze)
    add_buf(right, tone(132, 34, 0.85, 0.52, 3.8), t_freeze)
    gl = noise_burst(0.16, 0.36, 18.0, rng) + tone(2600, 320, 0.16, 0.25, 16.0)
    add_buf(left, gl, t_freeze)
    add_buf(right, gl, t_freeze)
    chime = tone(1046.5, 1038.0, 1.8, 0.18, 1.8) + tone(1567.98, 1556.0, 1.8, 0.11, 2.1)
    add_buf(left, chime, t_freeze + 0.04, 0.9)
    add_buf(right, chime, t_freeze + 0.04, 1.0)

    # Gentle master limiter
    left += np.sin(2 * np.pi * 0.25 * t_all) * 0.0001  # keep non-zero length safety
    write_stereo_wav(out_wav, left, right)


async def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    GEN_DIR.mkdir(parents=True, exist_ok=True)
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    SRT_OUT.parent.mkdir(parents=True, exist_ok=True)

    fps = int(manifest["fps"])
    cast = manifest["cast"]
    cursor_ms = 0.0
    timeline_beats: list[dict[str, Any]] = []
    srt_entries: list[str] = []
    srt_idx = 1

    for beat in manifest["beats"]:
        bid = beat["id"]
        speaker = beat["speaker"]
        lead_ms = float(beat.get("leadInMs", 0))
        tail_ms = float(beat.get("tailOutMs", 0))

        if speaker is None:
            dur_ms = float(beat.get("fixedDurationMs", 2000))
            audio_file = None
            audio_dur = 0.0
            lip_sync: list[float] = []
        else:
            actor = cast[speaker]
            mp3_path = GEN_DIR / f"{bid}.mp3"
            print(f"[TTS] {bid} ({speaker}): {beat['captionText']}")
            audio_dur = await synth_line(
                text=beat["ttsText"],
                voice=actor["voice"],
                rate=actor["rate"],
                pitch=actor["pitch"],
                out_mp3=mp3_path,
                phone_eq=(speaker == "mom"),
            )
            lip_sync = extract_lipsync(mp3_path, fps=fps)
            dur_ms = lead_ms + audio_dur + tail_ms
            audio_file = f"generated/ctrlz-ep01/{bid}.mp3"

            s0 = cursor_ms + lead_ms
            s1 = s0 + audio_dur
            srt_entries.append(
                f"{srt_idx}\n{fmt_srt_time(s0)} --> {fmt_srt_time(s1)}\n{actor['name']}: {beat['captionText']}\n"
            )
            srt_idx += 1

        start_frame = int(round((cursor_ms / 1000.0) * fps))
        dur_frames = max(1, int(round((dur_ms / 1000.0) * fps)))
        timeline_beats.append(
            {
                "id": bid,
                "scene": beat["scene"],
                "speaker": speaker,
                "captionText": beat["captionText"],
                "audioFile": audio_file,
                "startMs": round(cursor_ms, 1),
                "durationMs": round(dur_ms, 1),
                "leadInMs": round(lead_ms, 1),
                "audioDurationMs": round(audio_dur, 1),
                "startFrame": start_frame,
                "durationFrames": dur_frames,
                "lipSync": lip_sync,
            }
        )
        cursor_ms += dur_ms

    total_frames = sum(b["durationFrames"] for b in timeline_beats)
    # Re-align startFrame consecutively for zero gap/overlap!
    f_cursor = 0
    for b in timeline_beats:
        b["startFrame"] = f_cursor
        f_cursor += b["durationFrames"]

    timeline = {
        "projectId": manifest["projectId"],
        "fps": fps,
        "totalFrames": total_frames,
        "totalDurationMs": round((total_frames / fps) * 1000.0, 1),
        "beats": timeline_beats,
    }
    (GEN_DIR / "timeline.json").write_text(json.dumps(timeline, indent=2, ensure_ascii=False), encoding="utf-8")
    SRT_OUT.write_text("\n".join(srt_entries), encoding="utf-8")

    bed_wav = AUDIO_DIR / "ctrlz-ep01-bed.wav"
    print(f"[BGM/SFX] Synthesizing {timeline['totalDurationMs']/1000:.2f}s bed -> {bed_wav.name}")
    build_bed(timeline, bed_wav)
    print(f"[DONE] Total frames: {total_frames} ({total_frames/fps:.2f}s)")


if __name__ == "__main__":
    asyncio.run(main())
