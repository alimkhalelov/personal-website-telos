"use client";

import * as React from "react";

interface FftSpectrogramProps {
  isLive: boolean;
  chunkCount: number;
  baseColor?: string;
  heightClass?: string;
  ariaLabel?: string;
}

const BANDS = 28;
const COLS = 72;

function energyToHeatmapColor(energy: number, baseColor: string): string {
  if (energy < 0.06) return baseColor;
  if (energy < 0.28) {
    const t = (energy - 0.06) / 0.22;
    return `rgb(${Math.round(38 + t * 44)}, ${Math.round(10 + t * 14)}, ${Math.round(65 + t * 65)})`;
  }
  if (energy < 0.54) {
    const t = (energy - 0.28) / 0.26;
    return `rgb(${Math.round(82 + t * 116)}, ${Math.round(24 + t * 22)}, ${Math.round(130 - t * 74)})`;
  }
  if (energy < 0.8) {
    const t = (energy - 0.54) / 0.26;
    return `rgb(${Math.round(198 + t * 54)}, ${Math.round(46 + t * 88)}, ${Math.round(56 - t * 38)})`;
  }
  const t = Math.min(1, (energy - 0.8) / 0.2);
  return `rgb(255, ${Math.round(134 + t * 92)}, ${Math.round(18 + t * 76)})`;
}

export function FftSpectrogram({
  isLive,
  chunkCount,
  baseColor = "#000000",
  heightClass = "h-24",
  ariaLabel = "Multi-band vocal formant spectrogram",
}: FftSpectrogramProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const gridRef = React.useRef<number[][]>(
    Array.from({ length: COLS }, () => Array.from({ length: BANDS }, () => 0))
  );
  const phaseRef = React.useRef(0);

  const drawFrame = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, w, h);

    const colW = w / COLS;
    const rowH = h / BANDS;

    for (let x = 0; x < COLS; x += 1) {
      // Older acoustic frames fade cleanly toward zero on the left to show raw buffer purge
      const purgeEnvelope = Math.min(1, Math.max(0, (x - 8) / 14));
      for (let y = 0; y < BANDS; y += 1) {
        const energy = gridRef.current[x][y] * purgeEnvelope;
        ctx.fillStyle = energyToHeatmapColor(energy, baseColor);
        const drawY = h - (y + 1) * rowH;
        ctx.fillRect(x * colW, drawY, Math.ceil(colW), Math.ceil(rowH));
      }
    }

    // Subtle redaction sweep line marking the volatile buffer boundary
    ctx.fillStyle = "rgba(16, 185, 129, 0.72)";
    ctx.fillRect(Math.round(16 * colW), 0, 2, h);
  }, [baseColor]);

  React.useEffect(() => {
    drawFrame();
  }, [drawFrame, chunkCount]);

  React.useEffect(() => {
    if (!isLive) {
      gridRef.current = gridRef.current.map((col) => col.map((v) => v * 0.55));
      drawFrame();
      return;
    }

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const step = () => {
      phaseRef.current += 0.32;
      const p = phaseRef.current;
      const syllableGate = Math.sin(p * 0.55) > -0.35 ? 1 : 0.14;
      const f1 = 4 + Math.sin(p * 0.42) * 2.2;
      const f2 = 12 + Math.cos(p * 0.31) * 3.5;
      const f3 = 20 + Math.sin(p * 0.67) * 2.5;

      const nextCol = Array.from({ length: BANDS }, (_, b) => {
        const g1 = Math.exp(-Math.pow((b - f1) / 2.2, 2)) * 0.95;
        const g2 = Math.exp(-Math.pow((b - f2) / 2.6, 2)) * 0.78;
        const g3 = Math.exp(-Math.pow((b - f3) / 3.1, 2)) * 0.48;
        const noise = ((Math.sin(p * 3.7 + b * 1.9) + 1) * 0.5) * 0.16;
        return Math.min(1, (g1 + g2 + g3 + noise) * syllableGate);
      });

      gridRef.current = [...gridRef.current.slice(1), nextCol];
      drawFrame();
    };

    step();
    if (reducedMotion) return;
    const id = window.setInterval(step, 39);
    return () => window.clearInterval(id);
  }, [isLive, drawFrame]);

  return (
    <canvas
      ref={canvasRef}
      width={720}
      height={140}
      aria-label={ariaLabel}
      className={`w-full ${heightClass} rounded-xl block`}
    />
  );
}
