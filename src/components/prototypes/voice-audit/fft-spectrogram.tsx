"use client";

import * as React from "react";
import { AuditLang } from "@/lib/voice-audit-data";

interface FftSpectrogramProps {
  isLive: boolean;
  chunkCount: number;
  activeLang?: AuditLang | null;
  analyserRef?: React.RefObject<AnalyserNode | null>;
  bilingual?: boolean;
  baseColor?: string;
  heightClass?: string;
  ariaLabel?: string;
}

const SINGLE_BANDS = 28;
const DUAL_BANDS = 20;
const DUAL_GAP = 4;
const COLS = 84;

function singleBandColor(energy: number, baseColor: string): string {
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

function langBandColor(energy: number, lang: AuditLang, baseColor: string): string {
  if (energy < 0.07) return baseColor;
  if (lang === "DE") {
    if (energy < 0.4) {
      const t = (energy - 0.07) / 0.33;
      return `rgb(${Math.round(6 + t * 10)}, ${Math.round(52 + t * 130)}, ${Math.round(44 + t * 82)})`;
    }
    if (energy < 0.78) {
      const t = (energy - 0.4) / 0.38;
      return `rgb(${Math.round(16 + t * 234)}, ${Math.round(182 + t * 10)}, ${Math.round(126 - t * 92)})`;
    }
    const t = Math.min(1, (energy - 0.78) / 0.22);
    return `rgb(254, ${Math.round(215 + t * 36)}, ${Math.round(70 + t * 140)})`;
  }

  if (energy < 0.4) {
    const t = (energy - 0.07) / 0.33;
    return `rgb(${Math.round(8 + t * 14)}, ${Math.round(46 + t * 124)}, ${Math.round(82 + t * 158)})`;
  }
  if (energy < 0.78) {
    const t = (energy - 0.4) / 0.38;
    return `rgb(${Math.round(22 + t * 88)}, ${Math.round(170 + t * 52)}, ${Math.round(240 + t * 15)})`;
  }
  const t = Math.min(1, (energy - 0.78) / 0.22);
  return `rgb(${Math.round(160 + t * 86)}, ${Math.round(226 + t * 28)}, 255)`;
}

function emptyDualCol() {
  return {
    de: Array.from({ length: DUAL_BANDS }, () => 0),
    en: Array.from({ length: DUAL_BANDS }, () => 0),
  };
}

export function FftSpectrogram({
  isLive,
  chunkCount,
  activeLang = null,
  analyserRef,
  bilingual = false,
  baseColor = "#000000",
  heightClass = "h-24",
  ariaLabel = "Bilingual German and English acoustic FFT spectrogram",
}: FftSpectrogramProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const singleGridRef = React.useRef<number[][]>(
    Array.from({ length: COLS }, () => Array.from({ length: SINGLE_BANDS }, () => 0))
  );
  const dualGridRef = React.useRef<Array<{ de: number[]; en: number[] }>>(
    Array.from({ length: COLS }, () => emptyDualCol())
  );
  const phaseRef = React.useRef(0);
  const seenHardwareSignalRef = React.useRef(false);
  const freqBytesRef = React.useRef<Uint8Array<ArrayBuffer> | null>(null);
  const activeLangRef = React.useRef<AuditLang | null>(activeLang);
  activeLangRef.current = activeLang;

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

    if (!bilingual) {
      const rowH = h / SINGLE_BANDS;
      for (let x = 0; x < COLS; x += 1) {
        const purgeEnvelope = Math.min(1, Math.max(0, (x - 8) / 14));
        for (let y = 0; y < SINGLE_BANDS; y += 1) {
          const energy = singleGridRef.current[x][y] * purgeEnvelope;
          ctx.fillStyle = singleBandColor(energy, baseColor);
          const drawY = h - (y + 1) * rowH;
          ctx.fillRect(x * colW, drawY, Math.ceil(colW), Math.ceil(rowH));
        }
      }
      ctx.fillStyle = "rgba(16, 185, 129, 0.72)";
      ctx.fillRect(Math.round(16 * colW), 0, 2, h);
      return;
    }

    const totalRows = DUAL_BANDS * 2 + DUAL_GAP;
    const rowH = h / totalRows;

    for (let x = 0; x < COLS; x += 1) {
      const purgeEnvelope = Math.min(1, Math.max(0, (x - 3) / 8));
      const col = dualGridRef.current[x];

      // Top lane: German (DE) vocal bands (row 0 at bottom of DE lane, growing upward)
      for (let b = 0; b < DUAL_BANDS; b += 1) {
        const energy = col.de[b] * purgeEnvelope;
        ctx.fillStyle = langBandColor(energy, "DE", baseColor);
        const drawY = (DUAL_BANDS - 1 - b) * rowH;
        ctx.fillRect(x * colW, drawY, Math.ceil(colW), Math.ceil(rowH));
      }

      // Bottom lane: English (EN) vocal bands below pure black separator gap
      const enOffsetRows = DUAL_BANDS + DUAL_GAP;
      for (let b = 0; b < DUAL_BANDS; b += 1) {
        const energy = col.en[b] * purgeEnvelope;
        ctx.fillStyle = langBandColor(energy, "EN", baseColor);
        const drawY = (enOffsetRows + DUAL_BANDS - 1 - b) * rowH;
        ctx.fillRect(x * colW, drawY, Math.ceil(colW), Math.ceil(rowH));
      }
    }

    ctx.fillStyle = "rgba(16, 185, 129, 0.78)";
    ctx.fillRect(Math.round(10 * colW), 0, 2, h);
  }, [baseColor, bilingual]);

  React.useEffect(() => {
    if (chunkCount === 0 && !isLive) {
      singleGridRef.current = Array.from({ length: COLS }, () => Array.from({ length: SINGLE_BANDS }, () => 0));
      dualGridRef.current = Array.from({ length: COLS }, () => emptyDualCol());
      seenHardwareSignalRef.current = false;
    }
    drawFrame();
  }, [drawFrame, chunkCount, isLive]);

  React.useEffect(() => {
    if (!isLive) {
      singleGridRef.current = singleGridRef.current.map((col) => col.map((v) => v * 0.45));
      dualGridRef.current = dualGridRef.current.map((col) => ({
        de: col.de.map((v) => v * 0.45),
        en: col.en.map((v) => v * 0.45),
      }));
      drawFrame();
      return;
    }

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const readRealSpectrum = (bands: number): number[] | null => {
      const analyser = analyserRef?.current;
      if (!analyser) return null;
      const binCount = analyser.frequencyBinCount;
      if (!freqBytesRef.current || freqBytesRef.current.length !== binCount) {
        freqBytesRef.current = new Uint8Array(new ArrayBuffer(binCount));
      }
      analyser.getByteFrequencyData(freqBytesRef.current);

      let peak = 0;
      for (let i = 1; i < Math.min(binCount, 72); i += 1) {
        if (freqBytesRef.current[i] > peak) peak = freqBytesRef.current[i];
      }
      if (peak > 8) {
        seenHardwareSignalRef.current = true;
      }

      if (!seenHardwareSignalRef.current && peak === 0) {
        return null;
      }

      return Array.from({ length: bands }, (_, b) => {
        const binLo = Math.floor(1 + Math.pow(b / Math.max(1, bands - 1), 1.5) * Math.min(58, binCount - 3));
        const binHi = Math.min(binCount - 1, binLo + 2);
        let sum = 0;
        let count = 0;
        for (let k = binLo; k <= binHi; k += 1) {
          sum += freqBytesRef.current![k];
          count += 1;
        }
        return Math.min(1, Math.pow(sum / Math.max(1, count) / 220, 0.88));
      });
    };

    const synthFallbackBands = (bands: number, p: number): number[] => {
      const syllableGate = Math.sin(p * 0.55) > -0.35 ? 1 : 0.14;
      const f1 = bands * 0.16 + Math.sin(p * 0.42) * 2.0;
      const f2 = bands * 0.46 + Math.cos(p * 0.31) * 3.0;
      const f3 = bands * 0.74 + Math.sin(p * 0.67) * 2.1;
      return Array.from({ length: bands }, (_, b) => {
        const g1 = Math.exp(-Math.pow((b - f1) / 2.0, 2)) * 0.94;
        const g2 = Math.exp(-Math.pow((b - f2) / 2.4, 2)) * 0.78;
        const g3 = Math.exp(-Math.pow((b - f3) / 2.9, 2)) * 0.46;
        const noise = ((Math.sin(p * 3.7 + b * 1.9) + 1) * 0.5) * 0.14;
        return Math.min(1, (g1 + g2 + g3 + noise) * syllableGate);
      });
    };

    const step = () => {
      phaseRef.current += 0.32;
      const p = phaseRef.current;

      if (!bilingual) {
        const liveCol = readRealSpectrum(SINGLE_BANDS) || synthFallbackBands(SINGLE_BANDS, p);
        singleGridRef.current = [...singleGridRef.current.slice(1), liveCol];
        drawFrame();
        return;
      }

      const targetLang = activeLangRef.current;
      const liveSpectrum = targetLang ? readRealSpectrum(DUAL_BANDS) || synthFallbackBands(DUAL_BANDS, p) : null;
      const quietBand = Array.from({ length: DUAL_BANDS }, (_, b) => (b < 2 ? 0.04 : 0));

      const nextCol = {
        de: targetLang === "DE" && liveSpectrum ? liveSpectrum : quietBand,
        en: targetLang === "EN" && liveSpectrum ? liveSpectrum : quietBand,
      };
      dualGridRef.current = [...dualGridRef.current.slice(1), nextCol];
      drawFrame();
    };

    step();
    if (reducedMotion) return;
    const id = window.setInterval(step, 39);
    return () => window.clearInterval(id);
  }, [analyserRef, bilingual, drawFrame, isLive]);

  if (!bilingual) {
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

  return (
    <div className="flex items-stretch gap-4 w-full">
      <div className="flex flex-col justify-between py-2 shrink-0 select-none">
        <div className="flex flex-col gap-0.5">
          <span
            className={`text-sm font-medium transition-colors duration-150 ${
              activeLang === "DE" ? "text-emerald-400" : "text-white/65"
            }`}
          >
            German (DE)
          </span>
          <span className="text-sm text-white/60 tabular-nums">
            {activeLang === "DE" ? "Active" : "Standby"}
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <span
            className={`text-sm font-medium transition-colors duration-150 ${
              activeLang === "EN" ? "text-sky-400" : "text-white/65"
            }`}
          >
            English (EN)
          </span>
          <span className="text-sm text-white/60 tabular-nums">
            {activeLang === "EN" ? "Active" : "Standby"}
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={760}
        height={180}
        aria-label={ariaLabel}
        className={`flex-1 min-w-0 ${heightClass} rounded-xl block`}
      />
    </div>
  );
}
