import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { AspectRatio, Language, StyleConfig, TimelineScene } from "../schema/videoManifest";
import { easeOutBack, clamp01 } from "../../../shared/easing";

interface CaptionOverlayProps {
  scene: TimelineScene;
  lang: Language;
  style: StyleConfig;
  aspect: AspectRatio;
}

const FONT_MAP: Record<Language, string> = {
  en: '"Inter", sans-serif',
  hi: '"Noto Sans Devanagari", "Inter", sans-serif',
  bn: '"Noto Sans Bengali", "Inter", sans-serif',
};

/**
 * Comic die-cut sticker caption pill synced precisely to edge-tts WordBoundary
 * timings. Uses bundled Noto Sans Devanagari / Bengali / Inter fonts.
 */
export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({
  scene,
  lang,
  style,
  aspect,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;
  const isVertical = aspect === "9:16";

  const words = scene.words;
  if (!words || words.length === 0) return null;

  // Hide captions before voice starts + shortly after voice ends
  if (currentMs < scene.leadInMs - 120 || currentMs > scene.leadInMs + scene.audioDurationMs + 420) {
    return null;
  }

  const chunkSize = isVertical ? 4 : 6;
  // Find active word index
  let activeIdx = words.findIndex((w) => currentMs >= w.relStartMs && currentMs <= w.relEndMs);
  if (activeIdx === -1) {
    // Hold last spoken word during micro-gaps
    for (let i = words.length - 1; i >= 0; i--) {
      if (currentMs >= words[i].relStartMs) {
        activeIdx = i;
        break;
      }
    }
    if (activeIdx === -1) activeIdx = 0;
  }

  const pageIdx = Math.floor(activeIdx / chunkSize);
  const pageWords = words.slice(pageIdx * chunkSize, (pageIdx + 1) * chunkSize);
  const pageStartMs = pageWords[0].relStartMs;
  const enterT = clamp01((currentMs - pageStartMs + 100) / 200);
  const popScale = easeOutBack(enterT, 1.35);

  // Detect Romanized Hinglish inside `hi` or `bn` projects to render crisp Inter bold
  const isAsciiCaption = pageWords.every((w) => /^[\x00-\x7F…→·’‘“”]+$/.test(w.text));
  const resolvedFont = isAsciiCaption ? FONT_MAP.en : FONT_MAP[lang];

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        // Extra bottom/right clearance on 9:16 for Instagram Reels action buttons
        paddingBottom: isVertical ? 210 : 56,
        paddingLeft: isVertical ? 48 : 80,
        paddingRight: isVertical ? 104 : 80,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontFamily: resolvedFont,
          backgroundColor: style.stickerColor,
          border: `4px solid ${style.inkColor}`,
          boxShadow: `6px 6px 0px ${style.inkColor}`,
          borderRadius: 20,
          padding: isVertical ? "18px 26px" : "14px 30px",
          maxWidth: isVertical ? "96%" : "78%",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: isVertical ? "8px 12px" : "6px 12px",
          transform: `translateY(${(1 - enterT) * 14}px) scale(${0.92 + 0.08 * popScale})`,
        }}
      >
        {pageWords.map((w, idx) => {
          const globalIdx = pageIdx * chunkSize + idx;
          const isActive = globalIdx === activeIdx;
          const isSpoken = globalIdx < activeIdx;
          return (
            <span
              key={`${globalIdx}-${w.text}`}
              style={{
                fontSize: isVertical ? 44 : 38,
                fontWeight: 800,
                lineHeight: isAsciiCaption ? 1.18 : 1.38,
                padding: isActive ? "2px 10px" : "2px 4px",
                borderRadius: 10,
                color: isActive ? style.inkColor : isSpoken ? "#2B241E" : "#5A4F45",
                backgroundColor: isActive ? style.accentColor : "transparent",
                border: isActive ? `2px solid ${style.inkColor}` : "2px solid transparent",
                transition: "none",
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
