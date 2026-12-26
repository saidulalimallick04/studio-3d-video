import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { AspectRatio, Language, StyleConfig } from "../schema/videoManifest";
import { clamp01, easeOutBack } from "../../../shared/easing";

interface HudBadgeProps {
  headline?: string;
  lang: Language;
  style: StyleConfig;
  aspect: AspectRatio;
  sceneIndex: number;
  totalScenes: number;
  overallProgress: number;
}

const FONT_MAP: Record<Language, string> = {
  en: '"Inter", sans-serif',
  hi: '"Noto Sans Devanagari", "Inter", sans-serif',
  bn: '"Noto Sans Bengali", "Inter", sans-serif',
};

const LANG_LABEL: Record<Language, string> = {
  en: "EN",
  hi: "हिन्दी",
  bn: "বাংলা",
};

export const HudBadge: React.FC<HudBadgeProps> = ({
  headline,
  lang,
  style,
  aspect,
  sceneIndex,
  totalScenes,
  overallProgress,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = aspect === "9:16";
  const enter = easeOutBack(clamp01((frame / fps) / 0.45), 1.4);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Top comic headline badge */}
      {headline && (
        <div
          style={{
            position: "absolute",
            top: isVertical ? 60 : 42,
            left: isVertical ? 44 : 48,
            display: "flex",
            alignItems: "center",
            gap: 12,
            transform: `translateY(${(1 - enter) * -18}px) scale(${0.92 + 0.08 * enter})`,
            transformOrigin: "left top",
          }}
        >
          <div
            style={{
              backgroundColor: style.accentColor,
              color: style.inkColor,
              border: `3px solid ${style.inkColor}`,
              boxShadow: `4px 4px 0px ${style.inkColor}`,
              borderRadius: 12,
              padding: "6px 14px",
              fontFamily: FONT_MAP[lang],
              fontWeight: 900,
              fontSize: isVertical ? 24 : 20,
              letterSpacing: lang === "en" ? "0.06em" : "0",
            }}
          >
            {LANG_LABEL[lang]}
          </div>
          <div
            style={{
              backgroundColor: style.stickerColor,
              color: style.inkColor,
              border: `3px solid ${style.inkColor}`,
              boxShadow: `4px 4px 0px ${style.inkColor}`,
              borderRadius: 12,
              padding: "6px 18px",
              fontFamily: FONT_MAP[lang],
              fontWeight: 800,
              fontSize: isVertical ? 26 : 22,
              lineHeight: 1.25,
            }}
          >
            {headline}
          </div>
        </div>
      )}

      {/* Scene counter pill */}
      <div
        style={{
          position: "absolute",
          top: isVertical ? 60 : 42,
          right: isVertical ? 44 : 48,
          backgroundColor: style.inkColor,
          color: style.stickerColor,
          borderRadius: 10,
          padding: "7px 14px",
          fontFamily: '"Inter", sans-serif',
          fontWeight: 800,
          fontSize: isVertical ? 20 : 17,
          letterSpacing: "0.08em",
        }}
      >
        {String(sceneIndex + 1).padStart(2, "0")} / {String(totalScenes).padStart(2, "0")}
      </div>

      {/* Subtle bottom progress bar inside frame */}
      <div
        style={{
          position: "absolute",
          bottom: 18,
          left: 24,
          right: 24,
          height: 6,
          backgroundColor: "rgba(11, 9, 8, 0.25)",
          borderRadius: 99,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${Math.round(clamp01(overallProgress) * 1000) / 10}%`,
            backgroundColor: style.accentColor,
            borderRight: `2px solid ${style.inkColor}`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
