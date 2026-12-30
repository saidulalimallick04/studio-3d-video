#!/usr/bin/env python3
"""Generate warm morning balcony acoustic BGM + custom SFX for the Her POV 3D weekly series."""

from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

SR = 44_100
OUT_DIR = Path(__file__).resolve().parent.parent.parent / "public" / "audio" / "her-pov"


def write_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    peak = max(float(np.max(np.abs(left))), float(np.max(np.abs(right))), 1e-6)
    scale = min(1.0, 0.90 / peak)
    stereo = np.stack([np.clip(left * scale, -1.0, 1.0), np.clip(right * scale, -1.0, 1.0)], axis=1)
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def plucked_note(freq: float, dur: float, amp: float = 0.22) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    sig = (
        np.sin(2 * np.pi * freq * t) * 0.65
        + np.sin(2 * np.pi * freq * 2 * t) * 0.22 * np.exp(-t * 3.8)
        + np.sin(2 * np.pi * freq * 3 * t) * 0.08 * np.exp(-t * 7.2)
    )
    env = np.minimum(1.0, t / 0.012) * np.exp(-t * 2.1)
    return sig * env * amp


def add_buf(dest: np.ndarray, sig: np.ndarray, start_s: float, gain: float = 1.0) -> None:
    i0 = int(round(start_s * SR))
    if i0 >= dest.size or i0 + sig.size <= 0:
        return
    s0 = max(0, -i0)
    d0 = max(0, i0)
    n = min(dest.size - d0, sig.size - s0)
    dest[d0 : d0 + n] += sig[s0 : s0 + n] * gain


def make_morning_bgm() -> None:
    """38s gentle warm acoustic balcony loop (Fmaj7 -> Dm7 -> Bbmaj7 -> C6) + subtle morning air."""
    rng = np.random.default_rng(71)
    dur = 38.0
    n = int(dur * SR)
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    chords = [
        [174.61, 220.00, 261.63, 329.63],  # Fmaj7
        [146.83, 174.61, 220.00, 261.63],  # Dm7
        [233.08, 293.66, 349.23, 440.00],  # Bbmaj7
        [196.00, 261.63, 329.63, 392.00],  # C6
    ]
    bar_len = 2.6
    bar = 0
    pos = 0.0
    while pos < dur:
        ch = chords[bar % len(chords)]
        for i, f in enumerate(ch):
            # Gentle fingerpicked guitar/rhodes arpeggio
            note = plucked_note(f * (2.0 if i == 3 else 1.0), 2.8, 0.14 if i == 0 else 0.095)
            pan = 0.35 + (i / 3.0) * 0.30
            add_buf(left, note, pos + i * 0.42, 1.0 - pan * 0.5)
            add_buf(right, note, pos + i * 0.42, 0.5 + pan * 0.5)
        bar += 1
        pos += bar_len

    # Soft morning breeze bed (gentle filtered pink-ish hiss)
    raw = rng.standard_normal(n)
    breeze = np.convolve(raw, np.ones(48) / 48.0, mode="same") * 0.032
    left += breeze
    right += np.roll(breeze, 320)

    # Occasional tiny distant bird chirp
    for bt in (2.2, 12.8, 22.4, 30.6):
        t = np.linspace(0, 0.14, int(SR * 0.14), endpoint=False)
        chirp = np.sin(2 * np.pi * np.cumsum(np.linspace(2600, 3550, t.size)) / SR) * np.sin(np.pi * t / 0.14) * 0.032
        add_buf(left, chirp, bt, 0.8)
        add_buf(right, chirp, bt + 0.01, 0.5)

    write_stereo_wav(OUT_DIR / "herpov-morning-bgm.wav", left, right)


def make_sfx() -> None:
    rng = np.random.default_rng(72)

    # 1. Soft wooden phone-flip *tap!*
    dur = 0.45
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    thump = np.sin(2 * np.pi * np.cumsum(np.linspace(240, 88, t.size)) / SR) * np.exp(-t * 28.0) * 0.65
    click = rng.standard_normal(t.size) * np.exp(-t * 65.0) * 0.25
    sig = thump + click
    write_stereo_wav(OUT_DIR / "sfx-phone-flip-tap.wav", sig, sig)

    # 2. Gentle warm morning harmonic chime
    dur_c = 1.6
    tc = np.linspace(0, dur_c, int(SR * dur_c), endpoint=False)
    ch = (
        plucked_note(523.25, dur_c, 0.22)
        + np.pad(plucked_note(659.25, dur_c - 0.12, 0.18), (int(SR * 0.12), 0))[: tc.size]
        + np.pad(plucked_note(783.99, dur_c - 0.24, 0.15), (int(SR * 0.24), 0))[: tc.size]
    )
    write_stereo_wav(OUT_DIR / "sfx-morning-chime.wav", ch, np.roll(ch, 180))

    # 3. Peaceful outro chord (warm Fmaj9 lingering close)
    dur_o = 3.2
    out_l = np.zeros(int(SR * dur_o), dtype=np.float64)
    out_r = np.zeros(int(SR * dur_o), dtype=np.float64)
    for i, f in enumerate((174.61, 261.63, 329.63, 392.00, 440.00)):
        nt = plucked_note(f, 3.0 - i * 0.08, 0.18)
        add_buf(out_l, nt, i * 0.075, 0.92)
        add_buf(out_r, nt, i * 0.075, 1.0)
    write_stereo_wav(OUT_DIR / "sfx-warm-outro.wav", out_l, out_r)


if __name__ == "__main__":
    make_morning_bgm()
    make_sfx()
    print(f"[DONE] Generated Her POV audio assets in {OUT_DIR}")
