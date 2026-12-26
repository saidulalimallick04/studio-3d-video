#!/usr/bin/env python3
"""
Generate multi-speaker single-breath Hinglish voiceovers (edge-tts + silenceremove),
RMS lip-sync envelopes, timeline.json, SRT subtitles, and synchronized procedural
BGM/foley bed for CTRL+Z Episode 3 ("CTRL+Z ABUSE").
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
MANIFEST_PATH = ROOT / "projects" / "2d-chibi-anime" / "ctrlz-ep03.json"
GEN_DIR = ROOT / "public" / "generated" / "ctrlz-ep03"
AUDIO_DIR = ROOT / "public" / "audio" / "ctrlz-ep03"
SRT_OUT = ROOT / "out" / "ctrlz-ep03.srt"

SR = 44_100


def fmt_srt_time(ms: float) -> str:
    ms = max(0, int(round(ms)))
    h = ms // 3_600_000
    m = (ms % 3_600_000) // 60_000
    s = (ms % 60_000) // 1000
    r = ms % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{r:03d}"


def probe_duration_ms(path: Path) -> float:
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
    vals = [float(np.sqrt(np.mean(samples[i : i + win] ** 2))) for i in range(0, samples.size, win)]
    peak = max(vals) if vals else 1e-6
    return [round(min(1.0, max(0.0, (v / max(peak, 1e-5)) * 1.45 - 0.08)), 3) for v in vals]


async def synth_line(text: str, voice: str, rate: str, pitch: str, out_mp3: Path, muffled: bool = False) -> float:
    raw_mp3 = out_mp3.with_suffix(".raw.mp3")
    await edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch).save(str(raw_mp3))
    af = [
        "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-42dB:stop_periods=-1:stop_duration=0.20:stop_threshold=-42dB:stop_silence=0.085"
    ]
    if muffled:
        af.append("lowpass=f=2200,volume=1.18")
    else:
        af.append("volume=1.08")
    subprocess.check_call(
        ["ffmpeg", "-y", "-v", "error", "-i", str(raw_mp3), "-af", ",".join(af), "-ar", "44100", "-ac", "1", "-b:a", "128k", str(out_mp3)]
    )
    raw_mp3.unlink(missing_ok=True)
    return probe_duration_ms(out_mp3)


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
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((stereo * 32767.0).astype(np.int16).tobytes())


def tone(freq_a: float, freq_b: float, dur: float, amp: float = 0.3, decay: float = 6.0) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    phase = 2 * np.pi * np.cumsum(np.linspace(freq_a, freq_b, t.size)) / SR
    return np.sin(phase) * np.exp(-t * decay) * amp


def noise_burst(dur: float, amp: float = 0.25, decay: float = 18.0, rng: np.random.Generator | None = None) -> np.ndarray:
    rng = rng or np.random.default_rng(303)
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    return rng.standard_normal(t.size) * np.exp(-t * decay) * amp


def add_clock_rewind(left: np.ndarray, right: np.ndarray, t_start: float, rw_dur: float, rng: np.random.Generator) -> None:
    # Glasses glint *shing!* + finger SNAP!
    add_buf(left, tone(2060, 3240, 0.20, 0.19, 12.0), t_start + 0.14)
    add_buf(right, tone(2100, 3280, 0.20, 0.19, 12.0), t_start + 0.14)
    t_snap = t_start + 0.48
    snap = noise_burst(0.065, 0.56, 58.0, rng) + tone(2420, 560, 0.065, 0.36, 42.0)
    add_buf(left, snap, t_snap)
    add_buf(right, snap, t_snap)
    # Rapid mechanical clock TICK-TICK-TICK whipping backward!
    tick_t = 0.06
    while tick_t < rw_dur - 0.12:
        p = tick_t / rw_dur
        freq = 1400 + (1 - abs(p * 2 - 1)) * 900
        tk = tone(freq, freq * 0.72, 0.032, 0.20, 62.0)
        add_buf(left, tk, t_snap + 0.10 + tick_t, 0.9)
        add_buf(right, tk, t_snap + 0.10 + tick_t, 1.0)
        tick_t += max(0.055, 0.13 - np.sin(p * np.pi) * 0.07)
    # Cassette VHS reverse whirr underneath!
    tt = np.linspace(0, rw_dur, int(SR * rw_dur), endpoint=False)
    whirr = np.sin(2 * np.pi * np.cumsum(360 + 860 * (tt / rw_dur) ** 0.7 + 140 * np.sin(2 * np.pi * 19 * tt)) / SR) * 0.13
    env = np.minimum(1.0, tt / 0.07) * np.minimum(1.0, (rw_dur - tt) / 0.10)
    add_buf(left, whirr * env, t_snap + 0.10, 0.92)
    add_buf(right, np.roll(whirr * env, 160), t_snap + 0.10, 0.96)
    # Crisp lock thump back into real time
    add_buf(left, tone(148, 42, 0.34, 0.42, 8.0), t_snap + 0.10 + rw_dur - 0.06)
    add_buf(right, tone(148, 42, 0.34, 0.42, 8.0), t_snap + 0.10 + rw_dur - 0.06)


def build_bed(timeline: dict[str, Any], out_wav: Path) -> None:
    rng = np.random.default_rng(303)
    total_s = timeline["totalDurationMs"] / 1000.0 + 0.1
    n = int(total_s * SR)
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    beats = {b["id"]: b for b in timeline["beats"]}
    t_rw1 = beats["b2-rewind-maggi"]["startMs"] / 1000.0
    t_rw1_end = t_rw1 + beats["b2-rewind-maggi"]["durationMs"] / 1000.0
    t_knock = beats["b3-landlord"]["startMs"] / 1000.0
    t_title = beats["b4-title-sting"]["startMs"] / 1000.0
    t_cricket = beats["b6-tara-deadpan"]["startMs"] / 1000.0 - 0.10
    t_rw2 = beats["b7-rewind-joke"]["startMs"] / 1000.0
    t_rw2_end = t_rw2 + beats["b7-rewind-joke"]["durationMs"] / 1000.0
    t_laugh = beats["b9-tara-laugh"]["startMs"] / 1000.0
    t_earphone = beats["b10-earphone-share"]["startMs"] / 1000.0
    t_silence = beats["b11-sami-silence"]["startMs"] / 1000.0
    t_freeze = beats["b12-freeze-hit"]["startMs"] / 1000.0

    # --- 1. Warm breezy rooftop lo-fi groove (cuts completely DEAD on earphone cliffhanger!) ---
    bpm = 98.0
    bl = 60.0 / bpm
    chords = [
        (261.63, 329.63, 392.00, 493.88),
        (246.94, 293.66, 369.99, 440.00),
        (220.00, 261.63, 329.63, 392.00),
        (174.61, 220.00, 261.63, 329.63),
    ]
    pos = 0.0
    bar = 0
    while pos < t_earphone + 1.8:
        in_rw = (t_rw1 - 0.1 <= pos <= t_rw1_end + 0.05) or (t_rw2 - 0.1 <= pos <= t_rw2_end + 0.05)
        if not in_rw:
            ch = chords[bar % len(chords)]
            dur = min(bl * 4, max(0.2, (t_silence - 0.15) - pos))
            if dur > 0.25:
                tt = np.linspace(0, dur, int(SR * dur), endpoint=False)
                env = np.minimum(1.0, tt / 0.07) * np.exp(-tt * 0.65)
                pad = sum(np.sin(2 * np.pi * f * tt) for f in ch) * 0.030 * env
                add_buf(left, pad, pos, 0.92)
                add_buf(right, pad, pos, 0.86)
                for k in range(4):
                    kt = pos + k * bl
                    if kt < t_silence - 0.18 and not (t_rw1 <= kt <= t_rw1_end) and not (t_rw2 <= kt <= t_rw2_end):
                        if k % 2 == 0:
                            kk = tone(110, 42, 0.16, 0.14, 15.0)
                            add_buf(left, kk, kt)
                            add_buf(right, kk, kt)
                        else:
                            tk = noise_burst(0.05, 0.04, 48.0, rng)
                            add_buf(left, tk, kt, 0.85)
                            add_buf(right, tk, kt, 1.0)
        bar += 1
        pos += bl * 4

    # Duck cleanly under speech
    duck = np.ones(n, dtype=np.float64)
    for b in timeline["beats"]:
        if b["speaker"] is not None:
            s0 = max(0, int(((b["startMs"] + b["leadInMs"]) / 1000.0 - 0.08) * SR))
            s1 = min(n, int(((b["startMs"] + b["leadInMs"] + b["audioDurationMs"]) / 1000.0 + 0.10) * SR))
            duck[s0:s1] = 0.34
    ksize = int(0.06 * SR)
    duck = np.convolve(duck, np.ones(ksize) / ksize, mode="same")
    left *= duck
    right *= duck

    # --- 2. Precision Foley & Story SFX ---
    # Sizzling burnt Maggi hiss (opening)
    sz = noise_burst(0.65, 0.12, 2.2, rng)
    add_buf(left, sz, 0.05)
    add_buf(right, np.roll(sz, 110), 0.05)

    # Rewind 1 (quick Maggi save!)
    add_clock_rewind(left, right, t_rw1, 1.48, rng)

    # Landlord angry door KNOCK-KNOCK-KNOCK!
    for kn in (0.0, 0.18, 0.36):
        k = tone(180, 62, 0.09, 0.44, 24.0) + noise_burst(0.07, 0.25, 32.0, rng)[: int(SR * 0.07)] if False else tone(180, 62, 0.09, 0.44, 24.0)
        add_buf(left, k, t_knock + kn)
        add_buf(right, k, t_knock + kn)

    # Title sting boom-chime
    add_buf(left, tone(140, 46, 0.55, 0.42, 6.2), t_title)
    add_buf(right, tone(140, 46, 0.55, 0.42, 6.2), t_title)
    for idx, freq in enumerate((523.25, 659.25, 783.99, 1046.5)):
        ch = tone(freq, freq * 1.005, 0.65, 0.14, 4.0)
        add_buf(left, ch, t_title + 0.06 + idx * 0.055, 0.9)
        add_buf(right, ch, t_title + 0.06 + idx * 0.055, 1.0)

    # Awkward cricket chirp on bad joke bomb!
    for cr in (0.0, 0.16):
        tt_c = np.linspace(0, 0.12, int(SR * 0.12), endpoint=False)
        chirp = np.sin(2 * np.pi * 4100 * tt_c) * (0.5 + 0.5 * np.sin(2 * np.pi * 45 * tt_c)) * 0.09
        add_buf(left, chirp, t_cricket + cr)
        add_buf(right, chirp, t_cricket + cr)

    # Rewind 2 (HERO full clock reverse!)
    add_clock_rewind(left, right, t_rw2, 2.55, rng)

    # Sparkle chime when Tara bursts laughing!
    for idx, freq in enumerate((784.0, 987.8, 1174.7, 1568.0)):
        add_buf(left, tone(freq, freq, 0.35, 0.10, 7.5), t_laugh + idx * 0.055)
        add_buf(right, tone(freq, freq, 0.35, 0.10, 7.5), t_laugh + idx * 0.055)

    # Earphone plug dead-silence record dip + faint static hiss + heartbeat!
    add_buf(left, tone(420, 95, 0.25, 0.22, 8.0), t_silence - 0.14)
    add_buf(right, tone(420, 95, 0.25, 0.22, 8.0), t_silence - 0.14)
    dr_dur = max(0.5, total_s - t_silence)
    tt_dr = np.linspace(0, dr_dur, int(SR * dr_dur), endpoint=False)
    hiss = rng.standard_normal(tt_dr.size) * 0.022
    drone = np.sin(2 * np.pi * 61.7 * tt_dr) * 0.11 * np.minimum(1.0, tt_dr / 0.4)
    add_buf(left, drone + hiss, t_silence)
    add_buf(right, drone + np.roll(hiss, 90), t_silence)
    for hb in (0.18, 0.44, 1.38, 1.66):
        if t_silence + hb < total_s:
            add_buf(left, tone(94, 42, 0.18, 0.30, 14.0), t_silence + hb)
            add_buf(right, tone(94, 42, 0.18, 0.30, 14.0), t_silence + hb)

    # Hard freeze-frame cliffhanger hit
    add_buf(left, tone(132, 34, 0.85, 0.52, 3.8), t_freeze)
    add_buf(right, tone(132, 34, 0.85, 0.52, 3.8), t_freeze)
    gl = noise_burst(0.16, 0.36, 18.0, rng) + tone(2600, 320, 0.16, 0.25, 16.0)
    add_buf(left, gl, t_freeze)
    add_buf(right, gl, t_freeze)
    chime = tone(1046.5, 1038.0, 1.8, 0.18, 1.8) + tone(1567.98, 1556.0, 1.8, 0.11, 2.1)
    add_buf(left, chime, t_freeze + 0.04, 0.9)
    add_buf(right, chime, t_freeze + 0.04, 1.0)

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
            audio_file, audio_dur, lip_sync = None, 0.0, []
        else:
            actor = cast[speaker]
            mp3_path = GEN_DIR / f"{bid}.mp3"
            print(f"[TTS] {bid} ({speaker}): {beat['captionText']}")
            audio_dur = await synth_line(
                beat["ttsText"], actor["voice"], actor["rate"], actor["pitch"], mp3_path, muffled=(speaker == "landlord")
            )
            lip_sync = extract_lipsync(mp3_path, fps=fps)
            dur_ms = lead_ms + audio_dur + tail_ms
            audio_file = f"generated/ctrlz-ep03/{bid}.mp3"
            s0 = cursor_ms + lead_ms
            srt_entries.append(f"{srt_idx}\n{fmt_srt_time(s0)} --> {fmt_srt_time(s0 + audio_dur)}\n{actor['name']}: {beat['captionText']}\n")
            srt_idx += 1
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
                "startFrame": 0,
                "durationFrames": dur_frames,
                "lipSync": lip_sync,
            }
        )
        cursor_ms += dur_ms

    f_cursor = 0
    for b in timeline_beats:
        b["startFrame"] = f_cursor
        f_cursor += b["durationFrames"]
    timeline = {
        "projectId": manifest["projectId"],
        "fps": fps,
        "totalFrames": f_cursor,
        "totalDurationMs": round((f_cursor / fps) * 1000.0, 1),
        "beats": timeline_beats,
    }
    (GEN_DIR / "timeline.json").write_text(json.dumps(timeline, indent=2, ensure_ascii=False), encoding="utf-8")
    SRT_OUT.write_text("\n".join(srt_entries), encoding="utf-8")

    bed_wav = AUDIO_DIR / "ctrlz-ep03-bed.wav"
    print(f"[BGM/SFX] Synthesizing {timeline['totalDurationMs']/1000:.2f}s bed -> {bed_wav.name}")
    build_bed(timeline, bed_wav)
    print(f"[DONE] Total frames: {f_cursor} ({f_cursor/fps:.2f}s)")


if __name__ == "__main__":
    asyncio.run(main())
