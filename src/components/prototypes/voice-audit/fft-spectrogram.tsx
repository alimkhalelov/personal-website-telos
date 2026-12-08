"use client";

import * as React from "react";

interface FftSpectrogramProps {
  isLive: boolean;
  chunkCount: number;
  analyserRef?: React.RefObject<AnalyserNode | null>;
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
  analyserRef,
  baseColor = "#000000",
  heightClass = "h-24",
  ariaLabel = "Multi-band vocal formant spectrogram",
}: FftSpectrogramProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const gridRef = React.useRef<number[][]>(
    Array.from({ length: COLS }, () => Array.from({ length: BANDS }, () => 0))
  );
  const phaseRef = React.useRef(0);
  const seenHardwareSignalRef = React.useRef(false);
  const freqBytesRef = React.useRef<Uint8Array<ArrayBuffer> | null>(null);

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
      const purgeEnvelope = Math.min(1, Math.max(0, (x - 8) / 14));
      for (let y = 0; y < BANDS; y += 1) {
        const energy = gridRef.current[x][y] * purgeEnvelope;
        ctx.fillStyle = energyToHeatmapColor(energy, baseColor);
        const drawY = h - (y + 1) * rowH;
        ctx.fillRect(x * colW, drawY, Math.ceil(colW), Math.ceil(rowH));
      }
    }

    ctx.fillStyle = "rgba(16, 185, 129, 0.72)";
    ctx.fillRect(Math.round(16 * colW), 0, 2, h);
  }, [baseColor]);

  React.useEffect(() => {
    if (chunkCount === 0 && !isLive) {
      gridRef.current = Array.from({ length: COLS }, () => Array.from({ length: BANDS }, () => 0));
      seenHardwareSignalRef.current = false;
    }
    drawFrame();
  }, [drawFrame, chunkCount, isLive]);

  React.useEffect(() => {
    if (!isLive) {
      gridRef.current = gridRef.current.map((col) => col.map((v) => v * 0.55));
      drawFrame();
      return;
    }

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const readRealSpectrum = (): number[] | null => {
      const analyser = analyserRef?.current;
      if (!analyser) return null;
      const binCount = analyser.frequencyBinCount;
      if (!freqBytesRef.current || freqBytesRef.current.length !== binCount) {
        freqBytesRef.current = new Uint8Array(new ArrayBuffer(binCount));
      }
      analyser.getByteFrequencyData(freqBytesRef.current);

      let peak = 0;
      for (let i = 1; i < Math.min(binCount, 68); i += 1) {
        if (freqBytesRef.current[i] > peak) peak = freqBytesRef.current[i];
      }
      if (peak > 8) {
        seenHardwareSignalRef.current = true;
      }
      if (!seenHardwareSignalRef.current && peak === 0) {
        return null;
      }

      // Phone call speech band 300Hz-3.4kHz maps cleanly into vocal formant bands
      return Array.from({ length: BANDS }, (_, b) => {
        const binLo = Math.floor(2 + Math.pow(b / Math.max(1, BANDS - 1), 1.35) * Math.min(48, binCount - 4));
        const binHi = Math.min(binCount - 1, binLo + 2);
        let sum = 0;
        let count = 0;
        for (let k = binLo; k <= binHi; k += 1) {
          sum += freqBytesRef.current![k];
          count += 1;
        }
        return Math.min(1, Math.pow(sum / Math.max(1, count) / 210, 0.88));
      });
    };

    const step = () => {
      phaseRef.current += 0.32;
      const p = phaseRef.current;

      const realCol = readRealSpectrum();
      const nextCol =
        realCol ||
        Array.from({ length: BANDS }, (_, b) => {
          const syllableGate = Math.sin(p * 0.55) > -0.35 ? 1 : 0.14;
          const f1 = 4 + Math.sin(p * 0.42) * 2.2;
          const f2 = 12 + Math.cos(p * 0.31) * 3.5;
          const f3 = 20 + Math.sin(p * 0.67) * 2.5;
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
  }, [analyserRef, isLive, drawFrame]);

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
