#!/usr/bin/env python3
"""Synthesize clean, royalty-free stereo WAV background music and comic SFX."""

from __future__ import annotations

import wave
from pathlib import Path
import numpy as np

SR = 44_100
OUT_DIR = Path(__file__).resolve().parent.parent.parent / "public" / "audio"


def write_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray) -> None:
    stereo = np.stack([np.clip(left, -1.0, 1.0), np.clip(right, -1.0, 1.0)], axis=1)
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def make_ambient_bgm(duration_sec: float = 24.0) -> tuple[np.ndarray, np.ndarray]:
    """Warm lo-fi editorial chord pad loop fitting the muted comic studio tone."""
    t = np.linspace(0, duration_sec, int(SR * duration_sec), endpoint=False)
    chords = [
        [174.61, 220.00, 261.63, 329.63],  # Fmaj7
        [146.83, 174.61, 220.00, 261.63],  # Dm7
        [116.54, 174.61, 220.00, 293.66],  # Bbmaj7
        [130.81, 164.81, 196.00, 220.00],  # C6
    ]
    bar_len = duration_sec / len(chords)
    left = np.zeros_like(t)
    right = np.zeros_like(t)

    for b, freqs in enumerate(chords):
        start = b * bar_len
        local = t - start
        mask = (local >= 0) & (local < bar_len)
        lt = local[mask]
        env = np.sin(np.pi * lt / bar_len) ** 0.7
        pad_l = np.zeros_like(lt)
        pad_r = np.zeros_like(lt)
        for idx, f in enumerate(freqs):
            detune = 0.003 * (idx - 1.5)
            wave_l = np.sin(2 * np.pi * f * (1 - detune) * lt) + 0.18 * np.sin(4 * np.pi * f * lt)
            wave_r = np.sin(2 * np.pi * f * (1 + detune) * lt) + 0.18 * np.sin(4 * np.pi * f * lt)
            pad_l += wave_l * (0.14 if idx > 0 else 0.18)
            pad_r += wave_r * (0.14 if idx > 0 else 0.18)
        beat_env = np.exp(-((lt % 1.5) * 4.2))
        pulse = 0.06 * np.sin(2 * np.pi * freqs[2] * 2.0 * lt) * beat_env
        left[mask] += (pad_l * env) + pulse * 0.85
        right[mask] += (pad_r * env) + pulse * 1.0

    fade = np.minimum(np.minimum(t / 0.2, (duration_sec - t) / 0.2), 1.0)
    return left * fade * 0.55, right * fade * 0.55


def make_whoosh(duration_sec: float = 0.42) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(42)
    n = int(SR * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    noise = rng.standard_normal(n).astype(np.float64)
    window = np.hanning(n)
    k = 18
    filtered = np.convolve(noise, np.ones(k) / k, mode="same")
    sweep = np.sin(2 * np.pi * (140 + 520 * (t / duration_sec) ** 1.3) * t)
    sig = (filtered * 0.65 + sweep * 0.08) * (window ** 1.4) * 0.65
    pan = np.linspace(0.75, 1.0, n)
    return sig * (1.2 - pan * 0.5), sig * pan


def make_fast_whoosh(duration_sec: float = 0.55) -> tuple[np.ndarray, np.ndarray]:
    """Crisp energetic swipe + rising sparkle chime for instant-load reveal."""
    rng = np.random.default_rng(99)
    n = int(SR * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    noise = rng.standard_normal(n).astype(np.float64)
    filtered = np.convolve(noise, np.ones(10) / 10, mode="same")
    env = np.sin(np.pi * t / duration_sec) ** 1.15
    ding = (
        0.35 * np.sin(2 * np.pi * 659.25 * t)
        + 0.25 * np.sin(2 * np.pi * 987.77 * t)
        + 0.18 * np.sin(2 * np.pi * 1318.51 * t)
    ) * np.exp(-np.maximum(0.0, t - 0.14) * 6.0) * (t >= 0.12)
    sig = filtered * env * 0.5 + ding * 0.55
    pan = np.linspace(0.35, 1.0, n)
    return sig * (1.2 - pan * 0.35), sig * (0.65 + pan * 0.35)


def make_pop(duration_sec: float = 0.16) -> tuple[np.ndarray, np.ndarray]:
    n = int(SR * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    freq = 280 + 520 * np.exp(-t * 28.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 24.0) * np.minimum(t / 0.008, 1.0)
    sig = np.sin(phase) * env * 0.55
    return sig, sig


def make_chime(duration_sec: float = 0.9) -> tuple[np.ndarray, np.ndarray]:
    n = int(SR * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    env = np.exp(-t * 3.8) * np.minimum(t / 0.012, 1.0)
    sig = (
        0.50 * np.sin(2 * np.pi * 523.25 * t)
        + 0.30 * np.sin(2 * np.pi * 659.25 * t)
        + 0.20 * np.sin(2 * np.pi * 783.99 * t)
        + 0.08 * np.sin(2 * np.pi * 1046.50 * t)
    ) * env * 0.45
    return sig * 0.98, sig * 1.0


def make_loader_ticks(duration_sec: float = 1.15) -> tuple[np.ndarray, np.ndarray]:
    """Three crisp clockwork/loader tick pulses building tension."""
    n = int(SR * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    sig = np.zeros(n, dtype=np.float64)
    for idx, tick_t in enumerate([0.04, 0.38, 0.72]):
        lt = t - tick_t
        mask = (lt >= 0) & (lt < 0.12)
        pitch = 920 + idx * 180
        env = np.exp(-lt[mask] * 55.0)
        sig[mask] += (
            0.7 * np.sin(2 * np.pi * pitch * lt[mask])
            + 0.3 * np.sin(2 * np.pi * pitch * 2.1 * lt[mask])
        ) * env * (0.72 + idx * 0.12)
    return sig, sig


def make_cup_clink(duration_sec: float = 0.55) -> tuple[np.ndarray, np.ndarray]:
    """Warm ceramic chai cup clink."""
    n = int(SR * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    env = np.exp(-t * 14.0) * np.minimum(t / 0.002, 1.0)
    sig = (
        0.48 * np.sin(2 * np.pi * 2350.0 * t)
        + 0.32 * np.sin(2 * np.pi * 3420.0 * t)
        + 0.22 * np.sin(2 * np.pi * 4680.0 * t)
    ) * env * 0.65
    # Slight saucer tap 90ms later
    lt = np.maximum(0.0, t - 0.09)
    mask = t >= 0.09
    env2 = np.exp(-lt[mask] * 22.0) * np.minimum(lt[mask] / 0.002, 1.0)
    sig[mask] += 0.35 * np.sin(2 * np.pi * 1980.0 * lt[mask]) * env2
    return sig * 0.96, sig * 1.0


def make_record_scratch(duration_sec: float = 0.48) -> tuple[np.ndarray, np.ndarray]:
    """Playful comic record-scratch drop when smile disappears."""
    rng = np.random.default_rng(7)
    n = int(SR * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    freq = 560 * np.exp(-t * 5.2) + 190 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 4.5)
    freq = np.maximum(55.0, freq)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.minimum(t / 0.01, 1.0) * np.exp(-t * 4.8)
    grit = np.convolve(rng.standard_normal(n), np.ones(6) / 6, mode="same") * 0.25
    sig = (np.sin(phase) * 0.65 + np.sin(phase * 2.0) * 0.22 + grit) * env * 0.8
    return sig, sig


def make_laptop_thud(duration_sec: float = 0.38) -> tuple[np.ndarray, np.ndarray]:
    """Crisp low-mid thud of shutting a laptop."""
    n = int(SR * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    freq = 165 * np.exp(-t * 14.0) + 46
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 16.0)
    snap = np.sin(2 * np.pi * 680 * t) * np.exp(-t * 90.0) * 0.4
    sig = (body * 0.85 + snap) * np.minimum(t / 0.003, 1.0) * 0.9
    return sig, sig


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    write_stereo_wav(OUT_DIR / "ambient-bgm.wav", *make_ambient_bgm())
    write_stereo_wav(OUT_DIR / "sfx-whoosh.wav", *make_whoosh())
    write_stereo_wav(OUT_DIR / "sfx-fast-whoosh.wav", *make_fast_whoosh())
    write_stereo_wav(OUT_DIR / "sfx-pop.wav", *make_pop())
    write_stereo_wav(OUT_DIR / "sfx-chime.wav", *make_chime())
    write_stereo_wav(OUT_DIR / "sfx-loader-ticks.wav", *make_loader_ticks())
    write_stereo_wav(OUT_DIR / "sfx-cup-clink.wav", *make_cup_clink())
    write_stereo_wav(OUT_DIR / "sfx-record-scratch.wav", *make_record_scratch())
    write_stereo_wav(OUT_DIR / "sfx-laptop-thud.wav", *make_laptop_thud())
    print(f"[Audio Assets] Generated all WAV files in {OUT_DIR}")


if __name__ == "__main__":
    main()
