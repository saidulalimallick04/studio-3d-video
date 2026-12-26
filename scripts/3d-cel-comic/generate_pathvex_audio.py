#!/usr/bin/env python3
"""Synthesize bespoke procedural SFX for the Pathvex Promo Film (blender, liquid splash, office foley)."""

from __future__ import annotations

import wave
from pathlib import Path
import numpy as np

SR = 44_100
OUT_DIR = Path(__file__).resolve().parent.parent.parent / "public" / "audio" / "pathvex"


def write_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray) -> None:
    stereo = np.stack([np.clip(left, -1.0, 1.0), np.clip(right, -1.0, 1.0)], axis=1)
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def make_pen_scribble(dur: float = 2.6) -> tuple[np.ndarray, np.ndarray]:
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(11)
    noise = rng.standard_normal(n)
    # Band-limited paper scratch texture
    scratch = noise - np.convolve(noise, np.ones(6) / 6, mode="same")
    scratch = np.convolve(scratch, np.ones(3) / 3, mode="same")
    strokes = np.zeros(n)
    for start in [0.05, 0.32, 0.58, 0.92, 1.18, 1.48, 1.82, 2.12]:
        m = (t >= start) & (t < start + 0.16)
        lt = t[m] - start
        strokes[m] = np.sin(np.pi * lt / 0.16) ** 0.7
    sig = scratch * strokes * 0.24
    return sig, sig * 0.9


def make_phone_dial_click(dur: float = 0.75) -> tuple[np.ndarray, np.ndarray]:
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    sig = np.zeros(n)
    # Soft outgoing ring beep then crisp pickup click
    ring = (t >= 0.04) & (t < 0.42)
    sig[ring] = (np.sin(2 * np.pi * 440 * t[ring]) + np.sin(2 * np.pi * 480 * t[ring])) * 0.12
    click_t = t - 0.55
    cm = (click_t >= 0) & (click_t < 0.045)
    sig[cm] = np.sin(2 * np.pi * 1650 * click_t[cm]) * np.exp(-click_t[cm] * 95) * 0.45
    return sig, sig


def make_phone_drop_glass(dur: float = 0.65) -> tuple[np.ndarray, np.ndarray]:
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    # Crisp glass pitcher clink + tiny bounce
    def clink(t_arr: np.ndarray, delay: float, amp: float) -> np.ndarray:
        lt = t_arr - delay
        m = lt >= 0
        out = np.zeros_like(t_arr)
        x = lt[m]
        out[m] = (
            0.5 * np.sin(2 * np.pi * 1920 * x) * np.exp(-x * 22)
            + 0.35 * np.sin(2 * np.pi * 2840 * x) * np.exp(-x * 30)
            + 0.25 * np.sin(2 * np.pi * 4120 * x) * np.exp(-x * 42)
            + 0.4 * np.sin(2 * np.pi * 210 * x) * np.exp(-x * 36)
        ) * amp
        return out

    sig = clink(t, 0.04, 0.62) + clink(t, 0.17, 0.28)
    return sig, sig * 0.96


def make_button_click(dur: float = 0.28) -> tuple[np.ndarray, np.ndarray]:
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(42)
    snap = rng.standard_normal(n) * np.exp(-t * 160) * 0.35
    body = np.sin(2 * np.pi * 520 * t) * np.exp(-t * 70) * 0.52
    latch = np.sin(2 * np.pi * 1240 * np.maximum(0, t - 0.04)) * (t >= 0.04) * np.exp(-np.maximum(0, t - 0.04) * 90) * 0.35
    sig = snap + body + latch
    return sig, sig


def make_blender_whirr(dur: float = 3.2) -> tuple[np.ndarray, np.ndarray]:
    """Ramping motor whine + blade crunch + turbulent liquid vortex."""
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(99)
    # Frequency ramps up smoothly from 90Hz -> 340Hz then surges near the end
    prog = t / dur
    freq = 85.0 + 230.0 * (prog ** 0.72) + 55.0 * (prog ** 3.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    motor = (
        0.35 * np.sin(phase)
        + 0.22 * np.sin(phase * 2.01)
        + 0.14 * np.sin(phase * 3.03)
        + 0.08 * np.sin(phase * 5.0)
    )
    # Crunchy phone-to-liquid swirl modulation
    chop = 0.72 + 0.28 * np.sin(2 * np.pi * (14.0 + 26.0 * prog) * t)
    noise = rng.standard_normal(n)
    turbulence = np.convolve(noise, np.ones(8) / 8, mode="same") * (0.28 + 0.55 * prog)
    # Initial glass crunch spikes right after blades start
    crunch_env = np.exp(-((t - 0.35) / 0.18) ** 2) + 0.6 * np.exp(-((t - 0.78) / 0.15) ** 2)
    crunch = noise * crunch_env * 0.18
    env = np.minimum(t / 0.16, 1.0) * np.minimum((dur - t) / 0.12, 1.0)
    left = (motor * chop * 0.55 + turbulence * 0.42 + crunch) * env * 0.78
    # Slight stereo swirl panning
    pan = 0.85 + 0.15 * np.sin(2 * np.pi * (3.0 + 6.0 * prog) * t)
    right = (motor * chop * 0.55 + np.roll(turbulence, 35) * 0.42 + crunch) * env * 0.78 * pan
    return left, right


def make_liquid_splash(dur: float = 2.1) -> tuple[np.ndarray, np.ndarray]:
    """Glossy full-screen liquid whoosh + resonant splash peak transitioning to clean reveal."""
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(123)
    noise = rng.standard_normal(n)
    # Smooth rushing wave filter envelope
    rush = np.convolve(noise, np.ones(14) / 14, mode="same")
    hiss = noise - np.convolve(noise, np.ones(5) / 5, mode="same")
    peak_env = np.exp(-((t - 0.58) / 0.34) ** 2)
    drain_env = np.exp(-np.maximum(0, t - 0.62) * 1.9) * (t >= 0.45)
    # Deep glossy sub-whoosh + playful bright chime droplets
    sub_f = 180.0 * np.exp(-t * 1.4) + 55.0
    sub = np.sin(2 * np.pi * np.cumsum(sub_f) / SR) * peak_env * 0.42
    droplets = (
        0.16 * np.sin(2 * np.pi * 660 * np.maximum(0, t - 0.42)) * np.exp(-np.maximum(0, t - 0.42) * 12)
        + 0.18 * np.sin(2 * np.pi * 990 * np.maximum(0, t - 0.68)) * np.exp(-np.maximum(0, t - 0.68) * 10)
        + 0.20 * np.sin(2 * np.pi * 1320 * np.maximum(0, t - 0.92)) * np.exp(-np.maximum(0, t - 0.92) * 9)
    )
    left = (rush * peak_env * 0.72 + hiss * drain_env * 0.25 + sub + droplets) * 0.78
    right = (np.roll(rush, 60) * peak_env * 0.72 + np.roll(hiss, 30) * drain_env * 0.25 + sub + droplets * 1.05) * 0.78
    return left, right


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    assets = {
        "pen-scribble.wav": make_pen_scribble(),
        "phone-dial-click.wav": make_phone_dial_click(),
        "phone-drop-glass.wav": make_phone_drop_glass(),
        "button-click.wav": make_button_click(),
        "blender-whirr.wav": make_blender_whirr(),
        "liquid-splash.wav": make_liquid_splash(),
    }
    for name, (l, r) in assets.items():
        p = OUT_DIR / name
        write_stereo_wav(p, l, r)
        print(f"Wrote {p.relative_to(OUT_DIR.parent.parent.parent)} ({len(l)/SR:.2f}s)")


if __name__ == "__main__":
    main()
