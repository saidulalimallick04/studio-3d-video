#!/usr/bin/env python3
"""Synthesize clean, royalty-free stereo WAV background music and comic SFX."""

from __future__ import annotations

import wave
from pathlib import Path
import numpy as np

SR = 44_100
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "audio"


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
    # 4-bar gentle progression: Fmaj7 -> Dm7 -> Bbmaj7 -> C6 (6s per bar = 24s seamless loop)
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
        # Smooth attack/release envelope per bar with subtle overlap feel
        env = np.sin(np.pi * lt / bar_len) ** 0.7
        pad_l = np.zeros_like(lt)
        pad_r = np.zeros_like(lt)
        for idx, f in enumerate(freqs):
            detune = 0.003 * (idx - 1.5)
            wave_l = np.sin(2 * np.pi * f * (1 - detune) * lt) + 0.18 * np.sin(4 * np.pi * f * lt)
            wave_r = np.sin(2 * np.pi * f * (1 + detune) * lt) + 0.18 * np.sin(4 * np.pi * f * lt)
            pad_l += wave_l * (0.14 if idx > 0 else 0.18)
            pad_r += wave_r * (0.14 if idx > 0 else 0.18)
        # Subtle warm pluck pulse on beats
        beat_env = np.exp(-((lt % 1.5) * 4.2))
        pulse = 0.06 * np.sin(2 * np.pi * freqs[2] * 2.0 * lt) * beat_env
        left[mask] += (pad_l * env) + pulse * 0.85
        right[mask] += (pad_r * env) + pulse * 1.0

    # Gentle master scaling
    fade = np.minimum(np.minimum(t / 0.2, (duration_sec - t) / 0.2), 1.0)
    return left * fade * 0.55, right * fade * 0.55


def make_whoosh(duration_sec: float = 0.42) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(42)
    n = int(SR * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    noise = rng.standard_normal(n).astype(np.float64)
    # Simple moving-average smoothing modulated by bell envelope for soft air swipe
    window = np.hanning(n)
    k = 18
    kernel = np.ones(k) / k
    filtered = np.convolve(noise, kernel, mode="same")
    sweep = np.sin(2 * np.pi * (140 + 520 * (t / duration_sec) ** 1.3) * t)
    sig = (filtered * 0.65 + sweep * 0.08) * (window ** 1.4) * 0.65
    pan = np.linspace(0.75, 1.0, n)
    return sig * (1.2 - pan * 0.5), sig * pan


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


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    write_stereo_wav(OUT_DIR / "ambient-bgm.wav", *make_ambient_bgm())
    write_stereo_wav(OUT_DIR / "sfx-whoosh.wav", *make_whoosh())
    write_stereo_wav(OUT_DIR / "sfx-pop.wav", *make_pop())
    write_stereo_wav(OUT_DIR / "sfx-chime.wav", *make_chime())
    print(f"[Audio Assets] Generated WAV files in {OUT_DIR}")


if __name__ == "__main__":
    main()
