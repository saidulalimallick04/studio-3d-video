# studio-3d-video

Reusable **cel-shaded 3D comic/anime animated video pipeline** built with **Remotion 4 + Three.js (`@react-three/fiber` + `@react-three/drei`)**, featuring zero-API-key **Hindi, Bengali, and English neural TTS (`edge-tts`)**, **30 Hz audio-amplitude lip-sync**, **synced Indic comic captions + `.srt` export**, and **auto-ducked procedural BGM & SFX**.

## Features

- **Cel-Shaded 3D Comic Aesthetic**: Custom 3-band GLSL toon shaders, smooth-normal inverted-hull black ink outlines, and symmetrical cream die-cut sticker borders.
- **Articulated 3D Host**: Procedural blinking, head-tilt/bobbing, emotion-driven thick eyebrows (`neutral`, `curious`, `happy`, `serious`, `surprised`), poses (`idle`, `pointing`, `presenting`, `thinking`, `wave`), and lip-sync mouth states driven by real speech RMS amplitude.
- **Pluggable 3D Props & Image Cards**: Built-in `3d-spark`, `3d-globe`, `3d-code-nodes`, and `3d-cube` props plus optional `cardImage` parallax die-cut 3D cards for custom PNG artwork.
- **Hindi / Bengali / English Audio**: `edge-tts` neural voices (`hi-IN-MadhurNeural`, `bn-IN-BashkarNeural`, `en-IN-PrabhatNeural` by default, fully overridable) with automatic retries, fallback voices, and SHA-256 caching.
- **Crisp Offline Indic Typography**: Bundled `@fontsource/noto-sans-devanagari`, `@fontsource/noto-sans-bengali`, and `@fontsource/inter`.
- **16:9 & 9:16 Layouts**: Dynamic aspect-aware camera presets, framing, and caption safe zones.

## Quick Start

```bash
# Render Hindi 16:9 1080p MP4 + SRT
npx tsx scripts/render-video.ts --manifest projects/demo-comic-3d.json --lang hi --aspect 16:9

# Render all 3 languages (en, hi, bn)
npx tsx scripts/render-video.ts --manifest projects/demo-comic-3d.json --lang all --aspect 16:9

# Render vertical 9:16 Shorts/Reels (1080x1920)
npx tsx scripts/render-video.ts --manifest projects/demo-comic-3d.json --lang en --aspect 9:16

# Fast draft preview
npx tsx scripts/render-video.ts --manifest projects/demo-comic-3d.json --lang en --aspect 16:9 --draft

# Single-frame preview PNG
npx tsx scripts/render-video.ts --manifest projects/demo-comic-3d.json --lang hi --skip-tts --still 270

# List available neural voices
npx tsx scripts/render-video.ts --list-voices --locale hi
```

## Authoring Your Own Video

Duplicate `projects/demo-comic-3d.json`, edit `title`, `scenes[].narration.{en,hi,bn}`, `emotion`, `pose`, `cameraPreset`, `propType` (or `cardImage`), and run `render-video.ts`.
Outputs are saved to `out/<projectId>-<lang>-<aspect>.mp4` and `out/<projectId>-<lang>.srt`.

## Verified Agent Skills Installed

- `remotion-best-practices` (from `remotion-dev/skills`)
- `threejs-fundamentals`, `threejs-materials`, `threejs-shaders`, `threejs-geometry`, `threejs-animation` (from `CloudAI-X/threejs-skills`)
- `studio-3d-video` (custom pipeline skill)
