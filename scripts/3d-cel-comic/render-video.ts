#!/usr/bin/env tsx
/**
 * Unified CLI orchestrator for Cel-Shaded 3D Multilingual Videos.
 *
 * Examples:
 *   npm run render -- --manifest projects/3d-cel-comic/demo-comic-3d.json --lang hi --aspect 16:9
 *   npm run render -- --manifest projects/3d-cel-comic/demo-comic-3d.json --lang all --aspect 16:9
 *   npm run render -- --manifest projects/3d-cel-comic/demo-comic-3d.json --lang bn --aspect 9:16 --draft
 *   npm run render -- --manifest projects/3d-cel-comic/demo-comic-3d.json --lang hi --still 90 --out out/preview.png
 *   npm run voices -- --locale bn
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  AspectSchema,
  LanguageSchema,
  VideoManifestSchema,
  type AspectRatio,
  type Language,
  type VideoTimeline,
} from "../../src/styles/3d-cel-comic/schema/videoManifest";

const ROOT = path.resolve(__dirname, "../..");
const PYTHON = path.join(ROOT, ".venv", "bin", "python");
const TTS_SCRIPT = path.join(ROOT, "scripts", "shared", "tts_pipeline.py");
const AUDIO_SCRIPT = path.join(ROOT, "scripts", "3d-cel-comic", "generate_audio_assets.py");

function parseArgs(argv: string[]): Record<string, string | boolean> {
  const args: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const eqIdx = token.indexOf("=");
    if (eqIdx !== -1) {
      args[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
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

function ensureAudioAssets(): void {
  const bgmPath = path.join(ROOT, "public", "audio", "ambient-bgm.wav");
  if (!fs.existsSync(bgmPath)) {
    const res = spawnSync(PYTHON, [AUDIO_SCRIPT], { cwd: ROOT, stdio: "inherit" });
    if (res.status !== 0) process.exit(res.status ?? 1);
  }
}

function runTts(manifestPath: string, lang: Language, projectId: string, srtOut: string): VideoTimeline {
  const outDir = path.join(ROOT, "public", "generated", projectId, lang);
  const res = spawnSync(
    PYTHON,
    [TTS_SCRIPT, "--manifest", manifestPath, "--lang", lang, "--out-dir", outDir, "--srt-out", srtOut],
    { cwd: ROOT, stdio: "inherit" }
  );
  if (res.status !== 0) {
    throw new Error(`TTS pipeline failed for lang=${lang} (exit ${res.status})`);
  }
  const timelinePath = path.join(outDir, "timeline.json");
  return JSON.parse(fs.readFileSync(timelinePath, "utf-8")) as VideoTimeline;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));

  if (args["list-voices"]) {
    const locale = typeof args.locale === "string" ? ["--locale", args.locale] : [];
    const res = spawnSync(PYTHON, [TTS_SCRIPT, "--list-voices", ...locale], {
      cwd: ROOT,
      stdio: "inherit",
    });
    process.exit(res.status ?? 0);
  }

  const manifestArg =
    typeof args.manifest === "string" ? args.manifest : "projects/3d-cel-comic/demo-comic-3d.json";
  const manifestPath = path.resolve(ROOT, manifestArg);
  const rawManifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
  const manifest = VideoManifestSchema.parse(rawManifest);

  const aspect: AspectRatio = AspectSchema.parse(
    typeof args.aspect === "string" ? args.aspect : manifest.aspect
  );
  const isDraft = Boolean(args.draft);
  if (isDraft) {
    manifest.quality = "draft";
  }
  const skipTts = Boolean(args["skip-tts"]);
  const showCaptions = args["no-captions"] ? false : true;
  const stillFrame = typeof args.still === "string" ? Number(args.still) : null;
  const glMode = typeof args.gl === "string" ? args.gl : "angle-egl";
  const concurrency = typeof args.concurrency === "string" ? args.concurrency : "2";

  const langArg = typeof args.lang === "string" ? args.lang : "en";
  const langs: Language[] =
    langArg === "all" ? ["en", "hi", "bn"] : [LanguageSchema.parse(langArg)];

  ensureAudioAssets();
  const outRoot = path.join(ROOT, "out");
  fs.mkdirSync(outRoot, { recursive: true });

  for (const lang of langs) {
    const aspectTag = aspect.replace(":", "x");
    const srtOut = path.join(outRoot, `${manifest.projectId}-${lang}.srt`);
    let timeline: VideoTimeline;
    if (skipTts) {
      const timelinePath = path.join(
        ROOT,
        "public",
        "generated",
        manifest.projectId,
        lang,
        "timeline.json"
      );
      timeline = JSON.parse(fs.readFileSync(timelinePath, "utf-8")) as VideoTimeline;
    } else {
      timeline = runTts(manifestPath, lang, manifest.projectId, srtOut);
    }

    const propsPath = path.join(outRoot, `.props-${manifest.projectId}-${lang}-${aspectTag}.json`);
    fs.writeFileSync(
      propsPath,
      JSON.stringify({ manifest, timeline, lang, aspect, showCaptions }),
      "utf-8"
    );

    if (stillFrame !== null && !Number.isNaN(stillFrame)) {
      const stillOut =
        typeof args.out === "string"
          ? path.resolve(ROOT, args.out)
          : path.join(outRoot, `${manifest.projectId}-${lang}-${aspectTag}-f${stillFrame}.png`);
      console.log(`[Still] Rendering frame ${stillFrame} -> ${stillOut}`);
      const res = spawnSync(
        "npx",
        [
          "remotion",
          "still",
          "src/index.ts",
          "Comic3DVideo",
          stillOut,
          `--props=${propsPath}`,
          `--frame=${stillFrame}`,
          `--gl=${glMode}`,
        ],
        { cwd: ROOT, stdio: "inherit" }
      );
      if (res.status !== 0) process.exit(res.status ?? 1);
      continue;
    }

    const videoOut =
      typeof args.out === "string" && langs.length === 1
        ? path.resolve(ROOT, args.out)
        : path.join(
            outRoot,
            `${manifest.projectId}-${lang}-${aspectTag}${isDraft ? "-draft" : ""}.mp4`
          );

    console.log(
      `[Render] ${manifest.projectId} (${lang}, ${aspect}, ${isDraft ? "draft" : "hd"}) -> ${videoOut}`
    );
    const res = spawnSync(
      "npx",
      [
        "remotion",
        "render",
        "src/index.ts",
        "Comic3DVideo",
        videoOut,
        `--props=${propsPath}`,
        `--gl=${glMode}`,
        `--concurrency=${concurrency}`,
        "--codec=h264",
        "--pixel-format=yuv420p",
        "--crf=18",
      ],
      { cwd: ROOT, stdio: "inherit" }
    );
    if (res.status !== 0) process.exit(res.status ?? 1);

    const stats = fs.statSync(videoOut);
    console.log(
      `[Done] ${videoOut} (${(stats.size / (1024 * 1024)).toFixed(2)} MB, ${(
        timeline.totalDurationMs / 1000
      ).toFixed(2)}s)`
    );
  }
}

main();
