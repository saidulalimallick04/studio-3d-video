#!/usr/bin/env python3
"""Generate crisp procedural SFX, funky lo-fi groove, and single-breath off-screen voice for the 9.0s SAMI 2D chibi intro."""

from __future__ import annotations

import asyncio
import subprocess
import wave
from pathlib import Path

import edge_tts
import numpy as np

SR = 44_100
DUR = 9.0
OUT_DIR = Path(__file__).resolve().parent.parent.parent / "public" / "audio" / "sami-intro"


def write_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray) -> None:
    peak = max(float(np.max(np.abs(left))), float(np.max(np.abs(right))), 1e-6)
    scale = min(1.0, 0.92 / peak)
    stereo = np.stack([np.clip(left * scale, -1.0, 1.0), np.clip(right * scale, -1.0, 1.0)], axis=1)
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def add_at(buf: np.ndarray, sig: np.ndarray, t_sec: float, gain: float = 1.0) -> None:
    idx = int(round(t_sec * SR))
    if idx < 0:
        sig = sig[-idx:]
        idx = 0
    end = min(buf.size, idx + sig.size)
    if end > idx:
        buf[idx:end] += sig[: end - idx] * gain


def make_bgm_and_sfx() -> None:
    n = int(SR * DUR)
    t = np.linspace(0, DUR, n, endpoint=False)
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)
    rng = np.random.default_rng(2026)

    # 1. Warm cozy lo-fi bed (0.0 -> 3.8s), quick 2-frame breath right before snap (3.80 -> 3.88s), funky groove (4.0 -> 9.0s)
    chords_cozy = [
        [261.63, 329.63, 392.00, 493.88],  # Cmaj7
        [220.00, 261.63, 329.63, 392.00],  # Am7
    ]
    for ci, freqs in enumerate(chords_cozy):
        st = ci * 1.9
        m = (t >= st) & (t < min(st + 1.9, 3.78))
        x = t[m] - st
        env = np.minimum(x / 0.08, 1.0) * np.exp(-x * 0.65)
        pad = sum(np.sin(2 * np.pi * f * x) + 0.16 * np.sin(4 * np.pi * f * x) for f in freqs) * 0.08
        # Quiet duck during off-screen line (0.3 -> 1.5s)
        duck = np.where((t[m] >= 0.25) & (t[m] <= 1.48), 0.45, 1.0)
        left[m] += pad * env * duck * 0.65
        right[m] += pad * env * duck * 0.68

    # Funky groove after the snap (4.0s -> 7.45s)
    chords_funk = [
        (4.00, [261.63, 329.63, 392.00, 493.88]),
        (5.00, [293.66, 369.99, 440.00, 523.25]),
        (6.00, [329.63, 392.00, 493.88, 587.33]),
    ]
    for st, freqs in chords_funk:
        m = (t >= st) & (t < min(st + 1.0, 6.9))
        x = t[m] - st
        beat = 0.25
        env = np.exp(-((x % beat) * 8.5))
        pluck = sum(np.sin(2 * np.pi * f * 1.0 * x) for f in freqs) * 0.065 * env
        bass = np.sin(2 * np.pi * freqs[0] * 0.5 * x) * np.exp(-((x % 0.5) * 7.5)) * 0.18
        left[m] += pluck * 0.9 + bass
        right[m] += pluck * 1.05 + bass

    # Crisp kick pulses during funky section (4.0 -> 6.3s)
    for kt in np.arange(4.0, 6.35, 0.5):
        lt = np.linspace(0, 0.22, int(SR * 0.22), endpoint=False)
        kick = np.sin(2 * np.pi * (128 * np.exp(-lt * 24) + 50) * lt) * np.exp(-lt * 15) * 0.34
        add_at(left, kick, kt)
        add_at(right, kick, kt)

    # 2. Foley & cartoon SFX precisely locked to frames (fps=30)
    # Cold-open fidget rustle + shoe heel taps (0.15, 0.55, 0.90s)
    for tt in [0.15, 0.48, 0.82]:
        lt = np.linspace(0, 0.07, int(SR * 0.07), endpoint=False)
        tap = np.sin(2 * np.pi * 170 * lt) * np.exp(-lt * 65) * 0.18
        rustle = np.convolve(rng.standard_normal(lt.size), np.ones(6) / 6, mode="same") * np.sin(np.pi * lt / 0.07) * 0.12
        add_at(left, tap + rustle, tt)
        add_at(right, tap + rustle * 0.9, tt)

    # '!' reaction pop blip (frame 35 = 1.17s)
    lt = np.linspace(0, 0.14, int(SR * 0.14), endpoint=False)
    blip = np.sin(2 * np.pi * (520 + 780 * np.exp(-lt * 18) * (1 - np.exp(-lt * 50))) * lt) * np.exp(-lt * 22) * 0.32
    add_at(left, blip, 1.17)
    add_at(right, blip, 1.17)

    # Startled bouncy hop BOING-whoosh (frame 48 = 1.60s)
    lt = np.linspace(0, 0.42, int(SR * 0.42), endpoint=False)
    f_boing = 180 + 420 * (lt / 0.42) ** 0.65 + 45 * np.sin(2 * np.pi * 18 * lt)
    boing = np.sin(2 * np.pi * np.cumsum(f_boing) / SR) * np.sin(np.pi * lt / 0.42) ** 0.5 * 0.28
    whoosh = np.convolve(rng.standard_normal(lt.size), np.ones(12) / 12, mode="same") * np.sin(np.pi * lt / 0.42) * 0.2
    add_at(left, boing + whoosh, 1.60)
    add_at(right, boing + np.roll(whoosh, 15), 1.60)

    # Sneaker landing pat-pat (frame 72 = 2.40s)
    for dt, amp in [(2.40, 0.3), (2.49, 0.18)]:
        lt = np.linspace(0, 0.11, int(SR * 0.11), endpoint=False)
        pat = np.sin(2 * np.pi * (145 * np.exp(-lt * 22) + 60) * lt) * np.exp(-lt * 34) * amp
        add_at(left, pat, dt)
        add_at(right, pat, dt)

    # Glasses fix + crystalline glint SHING (frame 96 = 3.20s)
    lt = np.linspace(0, 0.38, int(SR * 0.38), endpoint=False)
    shing = (
        0.5 * np.sin(2 * np.pi * 1760 * lt) * np.exp(-lt * 10)
        + 0.4 * np.sin(2 * np.pi * 2637 * np.maximum(0, lt - 0.04)) * np.exp(-np.maximum(0, lt - 0.04) * 12)
        + 0.25 * np.sin(2 * np.pi * 3520 * np.maximum(0, lt - 0.08)) * np.exp(-np.maximum(0, lt - 0.08) * 15)
    ) * 0.26
    add_at(left, shing, 3.20)
    add_at(right, shing * 1.05, 3.20)

    # Razor-sharp finger SNAP! (frame 118 = 3.93s)
    lt = np.linspace(0, 0.12, int(SR * 0.12), endpoint=False)
    snap_n = rng.standard_normal(lt.size)
    hp = snap_n - np.convolve(snap_n, np.ones(4) / 4, mode="same")
    snap = hp * np.exp(-lt * 120) * 0.72 + np.sin(2 * np.pi * 2100 * lt) * np.exp(-lt * 95) * 0.38 + np.sin(2 * np.pi * 880 * lt) * np.exp(-lt * 65) * 0.22
    add_at(left, snap, 3.93)
    add_at(right, snap, 3.93)

    # SAMI boom-slide whoosh (frame 120 = 4.00s)
    lt = np.linspace(0, 0.65, int(SR * 0.65), endpoint=False)
    boom = np.sin(2 * np.pi * (115 * np.exp(-lt * 8) + 46) * lt) * np.exp(-lt * 6) * 0.48
    slide = np.convolve(rng.standard_normal(lt.size), np.ones(10) / 10, mode="same") * np.sin(np.pi * lt / 0.65) ** 0.7 * 0.3
    add_at(left, boom + slide, 4.00)
    add_at(right, boom + np.roll(slide, 30), 4.00)

    # Lean thump against 'S' (frame 152 = 5.07s)
    lt = np.linspace(0, 0.16, int(SR * 0.16), endpoint=False)
    thump = np.sin(2 * np.pi * (120 * np.exp(-lt * 20) + 52) * lt) * np.exp(-lt * 24) * 0.32
    add_at(left, thump, 5.07)
    add_at(right, thump, 5.07)

    # SAMI center collapse vacuum ZOOOOP-pop! (frame 186 = 6.20s)
    lt = np.linspace(0, 0.42, int(SR * 0.42), endpoint=False)
    f_vac = 680 * np.exp(-lt * 5.2) + 95
    vac = np.sin(2 * np.pi * np.cumsum(f_vac) / SR) * np.sin(np.pi * lt / 0.42) ** 0.5 * 0.3
    add_at(left, vac, 6.20)
    add_at(right, vac, 6.20)
    lt_p = np.linspace(0, 0.08, int(SR * 0.08), endpoint=False)
    pop = np.sin(2 * np.pi * (920 * np.exp(-lt_p * 30) + 220) * lt_p) * np.exp(-lt_p * 42) * 0.42
    add_at(left, pop, 6.58)
    add_at(right, pop, 6.58)

    # Slip-whoosh fall (frame 192 = 6.40s) -> padded THUD + glasses rattle (frame 216 = 7.20s)
    lt = np.linspace(0, 0.65, int(SR * 0.65), endpoint=False)
    f_fall = 520 * np.exp(-lt * 2.4) + 110
    fall_w = np.sin(2 * np.pi * np.cumsum(f_fall) / SR) * np.sin(np.pi * lt / 0.65) ** 0.6 * 0.22
    add_at(left, fall_w, 6.40)
    add_at(right, fall_w, 6.40)

    lt = np.linspace(0, 0.32, int(SR * 0.32), endpoint=False)
    thud = np.sin(2 * np.pi * (98 * np.exp(-lt * 16) + 38) * lt) * np.exp(-lt * 13) * 0.62
    rattle = np.sin(2 * np.pi * 1950 * np.maximum(0, lt - 0.04)) * np.exp(-np.maximum(0, lt - 0.04) * 38) * 0.16
    add_at(left, thud + rattle, 7.20)
    add_at(right, thud + rattle * 0.9, 7.20)

    # Punchy episode title STING chord (frame 226 = 7.53s -> 9.0s)
    lt = np.linspace(0, 1.45, int(SR * 1.45), endpoint=False)
    sting_freqs = [261.63, 329.63, 392.00, 493.88, 587.33]  # Cmaj9 lush bright anime title sting!
    sting = sum(
        (np.sin(2 * np.pi * f * lt) + 0.22 * np.sin(4 * np.pi * f * lt))
        for f in sting_freqs
    ) * 0.11 * np.minimum(lt / 0.025, 1.0) * np.exp(-lt * 2.1)
    add_at(left, sting, 7.53)
    add_at(right, sting * 1.04, 7.53)

    # Soft tail fade
    fade_out = np.minimum((DUR - t) / 0.25, 1.0)
    write_stereo_wav(OUT_DIR / "sami-intro-bed.wav", left * fade_out, right * fade_out)
    print("Wrote public/audio/sami-intro/sami-intro-bed.wav (9.00s)")


async def make_offscreen_vo() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    raw = OUT_DIR / "crew-cue.raw.mp3"
    out = OUT_DIR / "crew-cue.mp3"
    text = "अरे भाई कैमरा कब का चालू है"
    comm = edge_tts.Communicate(text=text, voice="hi-IN-MadhurNeural", rate="+12%", pitch="+4Hz")
    audio = bytearray()
    async for ch in comm.stream():
        if ch["type"] == "audio":
            audio.extend(ch["data"])
    raw.write_bytes(bytes(audio))
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(raw),
            "-af", "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-42dB:stop_periods=-1:stop_duration=0.18:stop_threshold=-42dB:stop_silence=0.06",
            "-c:a", "libmp3lame", "-q:a", "2",
            str(out),
        ],
        check=True,
    )
    raw.unlink(missing_ok=True)
    print("Wrote public/audio/sami-intro/crew-cue.mp3")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    make_bgm_and_sfx()
    asyncio.run(make_offscreen_vo())


if __name__ == "__main__":
    main()
