# Animation Video Studio (`3D-Cel-Comic` & `2D-Chibi-Anime`)

Dual-style multilingual animated video studio built with **Remotion 4**, **`edge-tts`** neural voiceovers (English, Hindi/Hinglish, Bengali), lip-sync, and `.srt` export.

## Styles
1. **`3d-cel-comic`** — Continuous cel-shaded **3D** comic/anime videos powered by **Three.js + React Three Fiber + `@remotion/three`**.
   - Compositions: `Comic3DVideo`, `CinemaReel` (Bakery Promo Reel), `PathvexReel` (Moving Maze / Blender Liquid Wipe)
   - Commands:
     ```bash
     npm run render:3d -- --manifest projects/3d-cel-comic/demo-comic-3d.json --lang hi --aspect 16:9
     npm run render:3d:cinema -- --manifest projects/3d-cel-comic/bakery-promo-reel.json
     npm run render:3d:pathvex -- --manifest projects/3d-cel-comic/pathvex-promo-reel.json
     npm run audio:3d
     npm run voices -- --locale hi
     ```
2. **`2d-chibi-anime`** — Pure **2D** cozy chibi anime powered by **Anime.js v4 + Matter.js 0.20 + analytic 2-bone IK + Verlet gravity chains + SVG** (~10× faster CPU rendering than WebGL 3D).
   - Compositions: `SamiIntro` (`1920×1080` @ `30 fps`, `9.0s`)
   - Commands:
     ```bash
     npm run audio:2d
     npm run render:2d:sami
     ```

## Remotion Studio Preview
```bash
npm run dev
```
Compositions appear grouped under **`3D-Cel-Comic`** and **`2D-Chibi-Anime`** folders.

## Adding New Videos
- **New 3D video**: Add a JSON manifest in `projects/3d-cel-comic/` and run the matching `scripts/3d-cel-comic/render-*.ts` runner.
- **New 2D episode/reel**: Add characters/timelines under `src/styles/2d-chibi-anime/` reusing `src/styles/2d-chibi-anime/rig/` (`animeRigTypes.ts`, `ikSolver.ts`, `matterPhysicsBake.ts`), register it under `<Folder name="2D-Chibi-Anime">` in `src/Root.tsx`, and render via `remotion render`.
