#!/usr/bin/env python3
"""Synthesize continuous cafe music (cozy -> upbeat shift), room tone, and B-roll SFX."""

from __future__ import annotations

import wave
from pathlib import Path
import numpy as np

SR = 44_100
OUT_DIR = Path(__file__).resolve().parent.parent.parent / "public" / "audio" / "cafe"


def write_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray) -> None:
    stereo = np.stack([np.clip(left, -1.0, 1.0), np.clip(right, -1.0, 1.0)], axis=1)
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def make_cozy_cafe_bgm(duration_sec: float = 20.0) -> tuple[np.ndarray, np.ndarray]:
    """Warm acoustic-electric cozy cafe lo-fi loop (gentle Rhodes chords + soft brushed pulse)."""
    t = np.linspace(0, duration_sec, int(SR * duration_sec), endpoint=False)
    chords = [
        [261.63, 329.63, 392.00, 493.88],  # Cmaj7
        [220.00, 261.63, 329.63, 392.00],  # Am7
        [174.61, 220.00, 261.63, 329.63],  # Fmaj7
        [196.00, 246.94, 293.66, 349.23],  # G7
    ]
    bar = duration_sec / len(chords)
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    for idx, freqs in enumerate(chords):
        lt = t - idx * bar
        m = (lt >= 0) & (lt < bar)
        x = lt[m]
        env = np.minimum(x / 0.08, 1.0) * np.exp(-x * 0.42)
        pl = np.zeros_like(x)
        pr = np.zeros_like(x)
        for j, f in enumerate(freqs):
            pl += (np.sin(2 * np.pi * f * x) + 0.22 * np.sin(4 * np.pi * f * x)) * 0.16
            pr += (np.sin(2 * np.pi * f * 1.002 * x) + 0.22 * np.sin(4 * np.pi * f * x)) * 0.16
        # Soft bass root
        bass = 0.18 * np.sin(2 * np.pi * (freqs[0] * 0.5) * x) * np.exp(-((x % 2.5) * 1.6))
        # Subtle warm brush tick on off-beats
        rng = np.random.default_rng(100 + idx)
        brush = np.convolve(rng.standard_normal(x.size), np.ones(12) / 12, mode="same")
        brush_env = np.exp(-((x % 0.625) * 28.0)) * 0.045
        left[m] = (pl * env + bass + brush * brush_env) * 0.65
        right[m] = (pr * env + bass + brush * brush_env * 0.8) * 0.65
    fade = np.minimum(np.minimum(t / 0.12, (duration_sec - t) / 0.12), 1.0)
    return left * fade, right * fade


def make_upbeat_solution_bgm(duration_sec: float = 20.0) -> tuple[np.ndarray, np.ndarray]:
    """Bright uplifting synth-pluck + warm clap groove for Scene 3 & 4 relief."""
    t = np.linspace(0, duration_sec, int(SR * duration_sec), endpoint=False)
    chords = [
        [261.63, 329.63, 392.00, 523.25],  # C major bright
        [293.66, 369.99, 440.00, 587.33],  # D major lift
        [246.94, 329.63, 392.00, 493.88],  # Em7
        [196.00, 293.66, 392.00, 493.88],  # G major
    ]
    bar = duration_sec / len(chords)
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    rng = np.random.default_rng(77)
    for idx, freqs in enumerate(chords):
        lt = t - idx * bar
        m = (lt >= 0) & (lt < bar)
        x = lt[m]
        beat = 0.5  # 120 BPM
        arp_step = (x / (beat * 0.5)).astype(int) % 4
        arp_local = x % (beat * 0.5)
        f_arp = np.array(freqs)[arp_step]
        pluck = np.sin(2 * np.pi * f_arp * 2.0 * x) * np.exp(-arp_local * 9.5) * 0.2
        pad = sum(np.sin(2 * np.pi * f * x) for f in freqs) * 0.085
        # Soft kick pulse
        kick_t = x % beat
        kick = np.sin(2 * np.pi * (120 * np.exp(-kick_t * 24) + 52) * kick_t) * np.exp(-kick_t * 14) * 0.28
        # Light shaker
        shaker = np.convolve(rng.standard_normal(x.size), np.ones(5) / 5, mode="same")
        sh_env = np.exp(-((x + beat * 0.5) % beat) * 26) * 0.06
        left[m] = (pad + pluck * 0.9 + kick + shaker * sh_env) * 0.72
        right[m] = (pad + pluck * 1.1 + kick + shaker * sh_env * 0.9) * 0.72
    fade = np.minimum(np.minimum(t / 0.12, (duration_sec - t) / 0.12), 1.0)
    return left * fade, right * fade


def make_phone_buzz(fast: bool = False) -> tuple[np.ndarray, np.ndarray]:
    dur = 1.65 if fast else 0.95
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    sig = np.zeros(n, dtype=np.float64)
    pulses = [0.02, 0.34, 0.62, 0.88, 1.10, 1.30] if fast else [0.04, 0.45]
    plen = 0.18 if fast else 0.24
    for p in pulses:
        lt = t - p
        m = (lt >= 0) & (lt < plen)
        env = np.sin(np.pi * lt[m] / plen) ** 0.4
        # Realistic table-vibrate rattle (145Hz + 290Hz modulated by 28Hz)
        vibe = (np.sin(2 * np.pi * 148 * lt[m]) + 0.5 * np.sin(2 * np.pi * 296 * lt[m]))
        rattle = 0.7 + 0.3 * np.sin(2 * np.pi * 28 * lt[m])
        sig[m] += vibe * rattle * env * 0.48
    return sig, sig


def make_notif_pop() -> tuple[np.ndarray, np.ndarray]:
    dur = 0.22
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    sig = (
        0.55 * np.sin(2 * np.pi * 880 * t) * np.exp(-t * 28)
        + 0.45 * np.sin(2 * np.pi * 1318 * np.maximum(0, t - 0.055)) * (t >= 0.055) * np.exp(-np.maximum(0, t - 0.055) * 22)
    ) * 0.55
    return sig, sig


def make_site_ding() -> tuple[np.ndarray, np.ndarray]:
    dur = 0.85
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    env = np.exp(-t * 4.2) * np.minimum(t / 0.006, 1.0)
    sig = (
        0.5 * np.sin(2 * np.pi * 1046.5 * t)
        + 0.3 * np.sin(2 * np.pi * 1567.98 * t)
        + 0.2 * np.sin(2 * np.pi * 2093.0 * t)
    ) * env * 0.5
    return sig, sig * 0.98


def make_whoosh_pan() -> tuple[np.ndarray, np.ndarray]:
    dur = 0.34
    rng = np.random.default_rng(19)
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = np.convolve(rng.standard_normal(n), np.ones(14) / 14, mode="same")
    env = np.sin(np.pi * t / dur) ** 1.3
    sig = noise * env * 0.42
    pan = np.linspace(0.3, 1.0, n)
    return sig * (1.2 - pan * 0.4), sig * (0.6 + pan * 0.4)


def make_final_beat() -> tuple[np.ndarray, np.ndarray]:
    dur = 1.1
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    kick = np.sin(2 * np.pi * (140 * np.exp(-t * 20) + 48) * t) * np.exp(-t * 6.5) * 0.55
    chord = (
        0.22 * np.sin(2 * np.pi * 261.63 * t)
        + 0.18 * np.sin(2 * np.pi * 329.63 * t)
        + 0.18 * np.sin(2 * np.pi * 392.00 * t)
        + 0.14 * np.sin(2 * np.pi * 523.25 * t)
    ) * np.exp(-t * 2.8)
    sig = kick + chord
    return sig, sig


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    write_stereo_wav(OUT_DIR / "cafe-cozy-bgm.wav", *make_cozy_cafe_bgm())
    write_stereo_wav(OUT_DIR / "cafe-upbeat-bgm.wav", *make_upbeat_solution_bgm())
    write_stereo_wav(OUT_DIR / "sfx-phone-buzz.wav", *make_phone_buzz(fast=False))
    write_stereo_wav(OUT_DIR / "sfx-phone-buzz-fast.wav", *make_phone_buzz(fast=True))
    write_stereo_wav(OUT_DIR / "sfx-notif-pop.wav", *make_notif_pop())
    write_stereo_wav(OUT_DIR / "sfx-site-ding.wav", *make_site_ding())
    write_stereo_wav(OUT_DIR / "sfx-whoosh-pan.wav", *make_whoosh_pan())
    write_stereo_wav(OUT_DIR / "sfx-final-beat.wav", *make_final_beat())
    print(f"[Cafe Audio] Generated WAVs in {OUT_DIR}")


if __name__ == "__main__":
    main()
