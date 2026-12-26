#!/usr/bin/env tsx
/**
 * CLI runner for continuous multi-camera 3D Cinema Reels (`CinemaReel`).
 *
 * Examples:
 *   npx tsx scripts/3d-cel-comic/render-cinema.ts --manifest projects/3d-cel-comic/bakery-promo-reel.json
 *   npx tsx scripts/3d-cel-comic/render-cinema.ts --manifest projects/3d-cel-comic/bakery-promo-reel.json --skip-tts --still 45 --out out/rpg.png
 *   npx tsx scripts/3d-cel-comic/render-cinema.ts --manifest projects/3d-cel-comic/bakery-promo-reel.json --draft
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { CinemaManifestSchema, type CinemaTimeline } from "../../src/styles/3d-cel-comic/schema/cinemaManifest";

const ROOT = path.resolve(__dirname, "../..");
const PYTHON = path.join(ROOT, ".venv", "bin", "python");
const TTS_SCRIPT = path.join(ROOT, "scripts", "shared", "cinema_tts.py");
const AUDIO_SCRIPT = path.join(ROOT, "scripts", "3d-cel-comic", "generate_cafe_audio.py");

function parseArgs(argv: string[]): Record<string, string | boolean> {
  const args: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const eq = token.indexOf("=");
    if (eq !== -1) {
      args[token.slice(2, eq)] = token.slice(eq + 1);
      continue;
    }
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      i++;
    }
  }
  return args;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const manifestArg =
    typeof args.manifest === "string" ? args.manifest : "projects/3d-cel-comic/bakery-promo-reel.json";
  const manifestPath = path.resolve(ROOT, manifestArg);
  const manifest = CinemaManifestSchema.parse(JSON.parse(fs.readFileSync(manifestPath, "utf-8")));

  if (args.draft) manifest.quality = "draft";
  if (typeof args.aspect === "string" && (args.aspect === "9:16" || args.aspect === "16:9")) {
    manifest.aspect = args.aspect;
  }

  const cafeBgm = path.join(ROOT, "public", "audio", "cafe", "cafe-cozy-bgm.wav");
  if (!fs.existsSync(cafeBgm)) {
    const r = spawnSync(PYTHON, [AUDIO_SCRIPT], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }

  const outRoot = path.join(ROOT, "out");
  fs.mkdirSync(outRoot, { recursive: true });
  const genDir = path.join(ROOT, "public", "generated", manifest.projectId);
  const srtOut = path.join(outRoot, `${manifest.projectId}.srt`);

  let timeline: CinemaTimeline;
  if (args["skip-tts"]) {
    timeline = JSON.parse(fs.readFileSync(path.join(genDir, "timeline.json"), "utf-8")) as CinemaTimeline;
  } else {
    const r = spawnSync(PYTHON, [TTS_SCRIPT, "--manifest", manifestPath, "--out-dir", genDir, "--srt-out", srtOut], {
      cwd: ROOT,
      stdio: "inherit",
    });
    if (r.status !== 0) process.exit(r.status ?? 1);
    timeline = JSON.parse(fs.readFileSync(path.join(genDir, "timeline.json"), "utf-8")) as CinemaTimeline;
  }

  const propsPath = path.join(outRoot, `.props-${manifest.projectId}.json`);
  fs.writeFileSync(propsPath, JSON.stringify({ manifest, timeline }), "utf-8");

  const glMode = typeof args.gl === "string" ? args.gl : "angle-egl";
  const concurrency = typeof args.concurrency === "string" ? args.concurrency : "3";

  if (typeof args.still === "string") {
    const frame = Number(args.still);
    const outPng =
      typeof args.out === "string"
        ? path.resolve(ROOT, args.out)
        : path.join(outRoot, `${manifest.projectId}-f${frame}.png`);
    const r = spawnSync(
      "npx",
      ["remotion", "still", "src/index.ts", "CinemaReel", outPng, `--props=${propsPath}`, `--frame=${frame}`, `--gl=${glMode}`],
      { cwd: ROOT, stdio: "inherit" }
    );
    process.exit(r.status ?? 0);
  }

  const aspectTag = manifest.aspect.replace(":", "x");
  const outMp4 =
    typeof args.out === "string"
      ? path.resolve(ROOT, args.out)
      : path.join(outRoot, `${manifest.projectId}-${aspectTag}${manifest.quality === "draft" ? "-draft" : ""}.mp4`);

  console.log(`[Cinema Render] ${manifest.projectId} (${manifest.aspect}) -> ${outMp4}`);
  const r = spawnSync(
    "npx",
    [
      "remotion",
      "render",
      "src/index.ts",
      "CinemaReel",
      outMp4,
      `--props=${propsPath}`,
      `--gl=${glMode}`,
      `--concurrency=${concurrency}`,
      "--codec=h264",
      "--pixel-format=yuv420p",
      "--crf=18",
    ],
    { cwd: ROOT, stdio: "inherit" }
  );
  if (r.status !== 0) process.exit(r.status ?? 1);
  const sz = fs.statSync(outMp4).size / (1024 * 1024);
  console.log(`[Done] ${outMp4} (${sz.toFixed(2)} MB, ${(timeline.totalDurationMs / 1000).toFixed(2)}s)`);
}

main();
