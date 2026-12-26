#!/usr/bin/env python3
"""
Generate multi-speaker single-breath Hinglish voiceovers (edge-tts + silenceremove),
RMS lip-sync envelopes, timeline.json, SRT subtitles, and synchronized procedural
BGM/foley bed for CTRL+Z Episode 2 ("FREE TRIAL").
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
MANIFEST_PATH = ROOT / "projects" / "2d-chibi-anime" / "ctrlz-ep02.json"
GEN_DIR = ROOT / "public" / "generated" / "ctrlz-ep02"
AUDIO_DIR = ROOT / "public" / "audio" / "ctrlz-ep02"
SRT_OUT = ROOT / "out" / "ctrlz-ep02.srt"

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
    vals: list[float] = []
    for i in range(0, samples.size, win):
        chunk = samples[i : i + win]
        rms = float(np.sqrt(np.mean(chunk * chunk))) if chunk.size else 0.0
        vals.append(rms)
    peak = max(vals) if vals else 1e-6
    return [round(min(1.0, max(0.0, (v / max(peak, 1e-5)) * 1.45 - 0.08)), 3) for v in vals]


async def synth_line(text: str, voice: str, rate: str, pitch: str, out_mp3: Path, phone_eq: bool = False) -> float:
    raw_mp3 = out_mp3.with_suffix(".raw.mp3")
    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    await comm.save(str(raw_mp3))

    af_filters = [
        "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-42dB:stop_periods=-1:stop_duration=0.20:stop_threshold=-42dB:stop_silence=0.085"
    ]
    if phone_eq:
        af_filters.append("highpass=f=320,lowpass=f=3500,volume=1.18")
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
    rng = rng or np.random.default_rng(7)
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    return rng.standard_normal(t.size) * np.exp(-t * decay) * amp


def add_snap_and_rewind(left: np.ndarray, right: np.ndarray, t_start: float, rw_dur: float, rng: np.random.Generator) -> None:
    # Glasses glint *shing!*
    add_buf(left, tone(2040, 3200, 0.22, 0.19, 12.0), t_start + 0.18)
    add_buf(right, tone(2080, 3240, 0.22, 0.19, 12.0), t_start + 0.18)
    # Crisp finger SNAP!
    t_snap = t_start + 0.56
    snap = noise_burst(0.065, 0.55, 58.0, rng) + tone(2400, 560, 0.065, 0.35, 42.0)
    add_buf(left, snap, t_snap)
    add_buf(right, snap, t_snap)
    # Cassette VHS rewind sweep
    tt = np.linspace(0, rw_dur, int(SR * rw_dur), endpoint=False)
    whirr = np.sin(2 * np.pi * np.cumsum(380 + 820 * (tt / rw_dur) ** 0.72 + 165 * np.sin(2 * np.pi * 20 * tt)) / SR) * 0.16
    hiss = rng.standard_normal(tt.size) * 0.065
    env = np.minimum(1.0, tt / 0.07) * np.minimum(1.0, (rw_dur - tt) / 0.10)
    sig = (whirr + hiss) * env
    add_buf(left, sig, t_snap + 0.12, 0.95)
    add_buf(right, np.roll(sig, 180), t_snap + 0.12, 1.0)
    # Bass drop back into real time
    add_buf(left, tone(145, 42, 0.34, 0.42, 8.0), t_snap + 0.12 + rw_dur - 0.08)
    add_buf(right, tone(145, 42, 0.34, 0.42, 8.0), t_snap + 0.12 + rw_dur - 0.08)


def build_bed(timeline: dict[str, Any], out_wav: Path) -> None:
    rng = np.random.default_rng(202)
    total_s = timeline["totalDurationMs"] / 1000.0 + 0.1
    n = int(total_s * SR)
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    beats = {b["id"]: b for b in timeline["beats"]}
    t_crack = (beats["b1-sami-doubt"]["startMs"] + beats["b1-sami-doubt"]["durationMs"] - 220) / 1000.0
    t_title = beats["b3-title-sting"]["startMs"] / 1000.0
    t_rw1 = beats["b5-rewind-chair"]["startMs"] / 1000.0
    t_rw1_end = t_rw1 + beats["b5-rewind-chair"]["durationMs"] / 1000.0
    t_ring = beats["b6-client-fail"]["startMs"] / 1000.0
    t_rw2 = beats["b8-rewind-pitch"]["startMs"] / 1000.0
    t_rw2_end = t_rw2 + beats["b8-rewind-pitch"]["durationMs"] / 1000.0
    t_deal = (beats["b10-client-deal"]["startMs"] + beats["b10-client-deal"]["durationMs"] - 260) / 1000.0
    t_forget = beats["b11-kabir-forget"]["startMs"] / 1000.0
    t_freeze = beats["b12-freeze-hit"]["startMs"] / 1000.0

    # --- 1. Upbeat playful PG groove (pauses during both rewinds & cuts eerie on cliffhanger!) ---
    bpm = 104.0
    bl = 60.0 / bpm
    chords = [
        (293.66, 369.99, 440.00, 523.25),  # D7 vibe
        (246.94, 293.66, 369.99, 440.00),  # Bm7
        (196.00, 246.94, 293.66, 369.99),  # Gmaj7
        (220.00, 261.63, 329.63, 392.00),  # A/G playful bounce
    ]
    pos = 0.0
    bar = 0
    while pos < t_forget:
        in_rw = (t_rw1 - 0.1 <= pos <= t_rw1_end + 0.05) or (t_rw2 - 0.1 <= pos <= t_rw2_end + 0.05)
        if not in_rw:
            ch = chords[bar % len(chords)]
            dur = min(bl * 4, max(0.2, t_forget - pos))
            tt = np.linspace(0, dur, int(SR * dur), endpoint=False)
            env = np.minimum(1.0, tt / 0.06) * np.exp(-tt * 0.72)
            pad = sum(np.sin(2 * np.pi * f * tt) for f in ch) * 0.028 * env
            add_buf(left, pad, pos, 0.92)
            add_buf(right, pad, pos, 0.86)
            for k in range(4):
                kt = pos + k * bl
                if kt < t_forget and not (t_rw1 <= kt <= t_rw1_end) and not (t_rw2 <= kt <= t_rw2_end):
                    if k % 2 == 0:
                        kk = tone(116, 44, 0.16, 0.15, 15.0)
                        add_buf(left, kk, kt)
                        add_buf(right, kk, kt)
                    else:
                        tk = noise_burst(0.05, 0.045, 50.0, rng)
                        add_buf(left, tk, kt, 0.85)
                        add_buf(right, tk, kt, 1.0)
        bar += 1
        pos += bl * 4

    # Duck cleanly under dialogue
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
    # Wooden chair CRACK + THUD on cold open!
    crack = noise_burst(0.14, 0.50, 22.0, rng) + tone(540, 120, 0.14, 0.32, 26.0)
    add_buf(left, crack, t_crack)
    add_buf(right, crack, t_crack)
    add_buf(left, tone(120, 38, 0.28, 0.45, 11.0), t_crack + 0.14)
    add_buf(right, tone(120, 38, 0.28, 0.45, 11.0), t_crack + 0.14)

    # Title sting boom-chime
    add_buf(left, tone(140, 46, 0.55, 0.42, 6.2), t_title)
    add_buf(right, tone(140, 46, 0.55, 0.42, 6.2), t_title)
    for idx, freq in enumerate((523.25, 659.25, 783.99, 1046.5)):
        ch = tone(freq, freq * 1.005, 0.65, 0.14, 4.0)
        add_buf(left, ch, t_title + 0.06 + idx * 0.055, 0.9)
        add_buf(right, ch, t_title + 0.06 + idx * 0.055, 1.0)

    # Rewind 1 (chair fix!) & Rewind 2 (pitch redo!)
    add_snap_and_rewind(left, right, t_rw1, 1.95, rng)
    add_snap_and_rewind(left, right, t_rw2, 1.55, rng)

    # Client ringtone
    for r in (0.0, 0.24):
        add_buf(left, tone(980, 1240, 0.14, 0.20, 10.0), t_ring + r)
        add_buf(right, tone(980, 1240, 0.14, 0.20, 10.0), t_ring + r)

    # Deal Done cash/success DING!
    add_buf(left, tone(880, 880, 0.42, 0.22, 6.5), t_deal)
    add_buf(right, tone(880, 880, 0.42, 0.22, 6.5), t_deal)
    add_buf(left, tone(1318.5, 1324.0, 0.55, 0.20, 5.2), t_deal + 0.09)
    add_buf(right, tone(1318.5, 1324.0, 0.55, 0.20, 5.2), t_deal + 0.09)

    # Eerie silence + low drone + heartbeat on Kabir's forgotten-memory line!
    dr_dur = max(0.5, total_s - t_forget)
    tt_dr = np.linspace(0, dr_dur, int(SR * dr_dur), endpoint=False)
    drone = (np.sin(2 * np.pi * 65.4 * tt_dr) * 0.14 + np.sin(2 * np.pi * 92.5 * tt_dr) * 0.08) * np.minimum(1.0, tt_dr / 0.45)
    add_buf(left, drone, t_forget)
    add_buf(right, drone, t_forget)
    for hb in (0.20, 0.46, 1.55, 1.82):
        if t_forget + hb < total_s:
            add_buf(left, tone(94, 42, 0.18, 0.28, 14.0), t_forget + hb)
            add_buf(right, tone(94, 42, 0.18, 0.28, 14.0), t_forget + hb)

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
                phone_eq=(speaker == "client"),
            )
            lip_sync = extract_lipsync(mp3_path, fps=fps)
            dur_ms = lead_ms + audio_dur + tail_ms
            audio_file = f"generated/ctrlz-ep02/{bid}.mp3"

            s0 = cursor_ms + lead_ms
            s1 = s0 + audio_dur
            srt_entries.append(
                f"{srt_idx}\n{fmt_srt_time(s0)} --> {fmt_srt_time(s1)}\n{actor['name']}: {beat['captionText']}\n"
            )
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

    bed_wav = AUDIO_DIR / "ctrlz-ep02-bed.wav"
    print(f"[BGM/SFX] Synthesizing {timeline['totalDurationMs']/1000:.2f}s bed -> {bed_wav.name}")
    build_bed(timeline, bed_wav)
    print(f"[DONE] Total frames: {f_cursor} ({f_cursor/fps:.2f}s)")


if __name__ == "__main__":
    asyncio.run(main())
