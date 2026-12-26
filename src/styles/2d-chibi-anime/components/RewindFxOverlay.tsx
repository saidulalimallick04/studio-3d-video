import React from "react";
import { BangPianText } from "./BangPianText";

interface RewindFxOverlayProps {
  /** 0..1 active sepia VHS rewind intensity */
  rewindAmount: number;
  /** Progress inside rewind (0..1) so tape clock counts cleanly backward */
  rewindProgress: number;
  /** 0..1 dramatic freeze-frame cliffhanger card */
  freezeAmount: number;
  nextEpisodeTease: string;
  frame: number;
  timeSec: number;
}

/**
 * Diegetic VHS Sepia Rewind VFX + Blank-White Polaroid Memory Flicker
 * AND zero-fade-to-black Freeze-Frame Cliffhanger hit (`CTRL+Z…?`).
 */
export const RewindFxOverlay: React.FC<RewindFxOverlayProps> = ({
  rewindAmount,
  rewindProgress,
  freezeAmount,
  nextEpisodeTease,
  frame,
  timeSec,
}) => {
  const showPolaroidFlash = rewindProgress > 0.42 && rewindProgress < 0.64;
  const secBack = Math.max(0, Math.round((1 - rewindProgress) * 180));
  const mm = String(Math.floor(secBack / 60)).padStart(2, "0");
  const ss = String(secBack % 60).padStart(2, "0");

  return (
    <>
      {/* 1. Sepia VHS Rewind Filter + Tracking Scanlines */}
      {rewindAmount > 0.02 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `rgba(196, 152, 86, ${(rewindAmount * 0.36).toFixed(3)})`,
            mixBlendMode: "multiply",
            pointerEvents: "none",
          }}
        />
      )}
      {rewindAmount > 0.02 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(255,248,228,0.12) 0px, rgba(255,248,228,0.12) 3px, rgba(0,0,0,0.08) 3px, rgba(0,0,0,0.08) 7px)",
            opacity: rewindAmount,
            transform: `translateY(${((frame * 17) % 14) - 7}px)`,
            pointerEvents: "none",
          }}
        />
      )}
      {rewindAmount > 0.15 && (
        <div
          style={{
            position: "absolute",
            top: 118,
            left: 72,
            right: 72,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            opacity: rewindAmount,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(28,30,27,0.82)",
              color: "#C7F23B",
              fontFamily: '"Inter", sans-serif',
              fontWeight: 900,
              fontSize: 38,
              padding: "10px 24px",
              borderRadius: 16,
              border: "4px solid #F5EFE2",
              letterSpacing: 3,
            }}
          >
            ⏪ {mm}:{ss}
          </div>
          {showPolaroidFlash && (
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "5px solid #1C1E1B",
                borderRadius: 8,
                padding: "10px 10px 26px 10px",
                transform: `rotate(${Math.sin(frame * 2.1) * 6}deg)`,
                boxShadow: "6px 6px 0 #1C1E1B",
              }}
            >
              <div style={{ width: 92, height: 74, backgroundColor: "#ECECE8", border: "3px dashed #999" }} />
            </div>
          )}
        </div>
      )}

      {/* 2. Hard Freeze-Frame Cliffhanger Hit (Zero fade-to-black!) */}
      {freezeAmount > 0.02 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(ellipse at 50% 48%, rgba(28,30,27,0.12) 0%, rgba(20,22,20,0.58) 100%)",
            opacity: freezeAmount,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "210px 60px 240px 60px",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              transform: `scale(${(0.75 + freezeAmount * 0.28).toFixed(3)}) translateX(${Math.sin(frame * 13) * (1 - freezeAmount) * 18}px)`,
            }}
          >
            <BangPianText text="CTRL+Z…?" fill="#C7F23B" fontSize={148} depth={14} timeSec={timeSec} seed={2} letterSpacing={4} />
          </div>

          <div
            style={{
              backgroundColor: "#FFFFFF",
              color: "#1C1E1B",
              fontFamily: '"Inter", sans-serif',
              fontWeight: 900,
              fontSize: 40,
              padding: "16px 38px",
              borderRadius: 999,
              border: "6px solid #1C1E1B",
              boxShadow: "8px 8px 0 #1C1E1B",
              transform: `translateY(${((1 - freezeAmount) * 40).toFixed(1)}px) rotate(-1.5deg)`,
            }}
          >
            {nextEpisodeTease}
          </div>
        </div>
      )}
    </>
  );
};
