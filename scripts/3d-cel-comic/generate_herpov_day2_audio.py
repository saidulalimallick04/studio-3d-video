#!/usr/bin/env python3
"""
Procedural warm acoustic bedroom lo-fi BGM & tactile foley SFX generator
for Her POV — Day 2 (Tuesday): "Borrowed Mirror".
Outputs: public/audio/her-pov/{herpov-vanity-bgm.wav, sfx-reel-scroll.wav,
         sfx-haze-whisper.wav, sfx-phone-lock.wav, sfx-mirror-wipe.wav}
"""
import os
import wave
import numpy as np

SR = 44100
OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "public", "audio", "her-pov")
os.makedirs(OUT_DIR, exist_ok=True)


def save_wav(name: str, samples: np.ndarray) -> None:
    s = np.clip(samples, -1.0, 1.0)
    pcm = (s * 32767).astype(np.int16)
    path = os.path.join(OUT_DIR, name)
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def pluck(freq: float, dur: float, amp: float = 0.25) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.exp(-t * 3.8) * (1.0 - np.exp(-t * 140.0))
    wave_sig = (
        np.sin(2 * np.pi * freq * t)
        + 0.36 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 6.0)
        + 0.14 * np.sin(2 * np.pi * freq * 3.0 * t) * np.exp(-t * 9.0)
    )
    return amp * env * wave_sig


def rhodes_chord(freqs, dur: float, amp: float = 0.08) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.minimum(1.0, t / 0.18) * np.exp(-t * 0.72)
    trem = 0.88 + 0.12 * np.sin(2 * np.pi * 4.2 * t)
    sig = np.zeros_like(t)
    for f in freqs:
        sig += np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * f * 2.0 * t)
    return (amp / max(1, len(freqs))) * env * trem * sig


def make_vanity_bgm() -> None:
    dur = 46.0
    total = int(SR * dur)
    bgm = np.zeros(total, dtype=np.float64)
    # Warm sunlit Fmaj7 - Em7 - Dm7 - Cmaj7 bedroom acoustic progression
    chords = [
        [174.61, 220.00, 261.63, 329.63],  # Fmaj7
        [164.81, 196.00, 246.94, 293.66],  # Em7
        [146.83, 174.61, 220.00, 261.63],  # Dm7
        [130.81, 164.81, 196.00, 246.94],  # Cmaj7
    ]
    bar_sec = 3.2
    rng = np.random.default_rng(202)
    pos = 0.0
    bar_idx = 0
    while pos < dur:
        ch = chords[bar_idx % len(chords)]
        start = int(pos * SR)
        pad = rhodes_chord(ch, min(bar_sec + 0.4, dur - pos), amp=0.22)
        end = min(total, start + len(pad))
        bgm[start:end] += pad[: end - start]

        # Delicate fingerpicked arpeggio pattern
        pattern = [0, 2, 1, 3, 2, 1, 3, 2]
        for step, note_idx in enumerate(pattern):
            t_note = pos + step * (bar_sec / 8.0)
            if t_note >= dur - 0.1:
                break
            freq = ch[note_idx] * (2.0 if step in (3, 6) else 1.0)
            ns = int(t_note * SR)
            pl = pluck(freq, 1.35, amp=0.14 if step in (0, 4) else 0.10)
            ne = min(total, ns + len(pl))
            bgm[ns:ne] += pl[: ne - ns]

        pos += bar_sec
        bar_idx += 1

    # Soft filtered vinyl / morning room tone bed
    noise = rng.normal(0, 0.006, total)
    kernel = np.ones(18) / 18.0
    soft_air = np.convolve(noise, kernel, mode="same")
    bgm += soft_air

    peak = np.max(np.abs(bgm))
    if peak > 0:
        bgm = (bgm / peak) * 0.72
    save_wav("herpov-vanity-bgm.wav", bgm)


def make_reel_scroll() -> None:
    dur = 0.85
    total = int(SR * dur)
    out = np.zeros(total)
    rng = np.random.default_rng(42)
    for swipe_t in [0.04, 0.42]:
        s = int(swipe_t * SR)
        ln = int(0.18 * SR)
        t = np.linspace(0, 0.18, ln, endpoint=False)
        env = np.sin(np.pi * t / 0.18) ** 1.4
        n = rng.normal(0, 1.0, ln)
        # Light band-ish airy thumb flick
        filt = np.convolve(n, np.ones(8) / 8.0, mode="same") - np.convolve(n, np.ones(42) / 42.0, mode="same")
        tick = 0.16 * np.sin(2 * np.pi * (420 + 620 * t) * t) * np.exp(-t * 18.0)
        out[s : s + ln] += 0.28 * env * filt + tick
    save_wav("sfx-reel-scroll.wav", np.clip(out * 1.4, -1, 1))


def make_haze_whisper() -> None:
    dur = 1.6
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(77)
    n = rng.normal(0, 1.0, len(t))
    soft = np.convolve(n, np.ones(24) / 24.0, mode="same")
    env = np.sin(np.pi * t / dur) ** 1.15
    shimmer = 0.10 * np.sin(2 * np.pi * 659.25 * t) * env + 0.08 * np.sin(2 * np.pi * 587.33 * t) * env
    sig = 0.42 * soft * env + shimmer
    save_wav("sfx-haze-whisper.wav", sig)


def make_phone_lock() -> None:
    dur = 0.28
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(99)
    # Crisp mechanical side-button click + subtle downward mute tone
    click = np.exp(-t * 190.0) * (0.55 * rng.normal(0, 0.8, len(t)) + 0.65 * np.sin(2 * np.pi * 1850 * t))
    thump = 0.35 * np.exp(-t * 65.0) * np.sin(2 * np.pi * 320 * np.exp(-t * 10.0) * t)
    save_wav("sfx-phone-lock.wav", np.clip((click + thump) * 0.9, -1, 1))


def make_mirror_wipe() -> None:
    dur = 1.45
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(123)
    raw = rng.normal(0, 1.0, len(t))
    # Two graceful sweeping arcs across smooth glass
    env1 = np.exp(-((t - 0.38) / 0.22) ** 2)
    env2 = np.exp(-((t - 0.96) / 0.24) ** 2)
    wipe_env = env1 + 0.85 * env2
    swoosh = np.convolve(raw, np.ones(12) / 12.0, mode="same") - np.convolve(raw, np.ones(56) / 56.0, mode="same")
    # Soft glossy glass sparkle harmonic as clarity returns
    gleam = (
        0.16 * np.sin(2 * np.pi * 1046.5 * t) * np.exp(-np.maximum(0, t - 0.72) * 3.2) * (t > 0.72)
        + 0.12 * np.sin(2 * np.pi * 1318.5 * t) * np.exp(-np.maximum(0, t - 0.82) * 2.8) * (t > 0.82)
    )
    sig = 0.75 * swoosh * wipe_env + gleam
    save_wav("sfx-mirror-wipe.wav", np.clip(sig, -1, 1))


if __name__ == "__main__":
    make_vanity_bgm()
    make_reel_scroll()
    make_haze_whisper()
    make_phone_lock()
    make_mirror_wipe()
    print(f"[DONE] Generated Day 2 Her POV audio assets in {OUT_DIR}")
