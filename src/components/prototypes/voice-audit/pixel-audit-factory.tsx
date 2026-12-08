"use client";

import * as React from "react";
import { EntityKey, TranscriptChunk } from "@/lib/voice-audit-data";

interface PixelAuditFactoryProps {
  isLive: boolean;
  chunks: TranscriptChunk[];
  activeChunkProgress: number;
  analyserRef: React.RefObject<AnalyserNode | null>;
  onDeliverEntity: (key: EntityKey, value: string) => void;
  resetSignal: number;
}

interface WordRunner {
  id: string;
  text: string;
  x: number;
  y: number;
  entityKey?: EntityKey;
  entityValue?: string;
  stage: "stream" | "falling" | "belt" | "done";
  vy: number;
}

interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

const W = 420;
const H = 266;
const SPEC_BANDS = 16;
const SPEC_COLS = 54;
const ARCH_X = 352;
const SCAN_X = 310;
const PISTON_X = 168;
const BLADE_X = 36;
const BELT_Y = 216;
const BELT_END_X = 386;

function detectEntityMatch(
  word: string,
  chunk: TranscriptChunk
): { key: EntityKey; value: string } | null {
  const clean = word.toLowerCase().replace(/[.,?!]/g, "");
  if (chunk.updates.consent && /^(einverstanden|consent|agreed|stimme)$/i.test(clean)) {
    return { key: "consent", value: chunk.updates.consent };
  }
  if (chunk.updates.medication && /^(metformin|lisinopril)$/i.test(clean)) {
    return { key: "medication", value: chunk.updates.medication };
  }
  if (chunk.updates.bookingSlot && /^(09:30|2026-12-09|kardiologie|cardiology)$/i.test(clean)) {
    return { key: "bookingSlot", value: chunk.updates.bookingSlot };
  }
  return null;
}

function heatColor(energy: number): string {
  if (energy < 0.08) return "#000000";
  if (energy < 0.35) return "#3b1764";
  if (energy < 0.62) return "#b91c1c";
  if (energy < 0.84) return "#f97316";
  return "#fde047";
}

function snap2(v: number): number {
  return Math.round(v / 2) * 2;
}

function drawPixelBlade(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  activeHeat: boolean
) {
  const teeth = 8;
  // Outer pixel teeth stepped on 2px grid
  for (let i = 0; i < teeth; i += 1) {
    const a = angle + (i * Math.PI * 2) / teeth;
    const tipX = snap2(cx + Math.cos(a) * 22);
    const tipY = snap2(cy + Math.sin(a) * 22);
    const baseA = a + 0.28;
    const bx = snap2(cx + Math.cos(baseA) * 14);
    const by = snap2(cy + Math.sin(baseA) * 14);
    ctx.fillStyle = activeHeat ? "#f8fafc" : "#cbd5e1";
    ctx.fillRect(tipX - 3, tipY - 3, 6, 6);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(bx - 3, by - 3, 6, 6);
  }
  // Stepped circular hub
  ctx.fillStyle = "#334155";
  ctx.fillRect(cx - 12, cy - 12, 24, 24);
  ctx.fillStyle = "#475569";
  ctx.fillRect(cx - 14, cy - 8, 28, 16);
  ctx.fillRect(cx - 8, cy - 14, 16, 28);
  ctx.fillStyle = activeHeat ? "#f43f5e" : "#10b981";
  ctx.fillRect(cx - 4, cy - 4, 8, 8);
}

function drawPixelArch(ctx: CanvasRenderingContext2D, isLive: boolean, tick: number) {
  // 2D pixel-art industrial container portal on right edge
  const ax = ARCH_X;
  const ay = 18;
  const aw = 64;
  const ah = 104;

  // Outer industrial brick housing
  ctx.fillStyle = "#1a2230";
  ctx.fillRect(ax, ay, aw, ah);
  ctx.fillStyle = "#2b3648";
  ctx.fillRect(ax, ay, aw, 8);
  ctx.fillRect(ax, ay, 8, ah);

  // Dark portal tunnel inside arch
  ctx.fillStyle = "#05070b";
  ctx.fillRect(ax + 12, ay + 24, 44, 72);
  ctx.fillStyle = "#0b111c";
  ctx.fillRect(ax + 16, ay + 16, 36, 10);

  // Pixel archway brick keystone accents
  ctx.fillStyle = isLive ? "#10b981" : "#334155";
  ctx.fillRect(ax + 24, ay + 8, 16, 6);
  const blink = isLive && Math.floor(tick / 10) % 2 === 0;
  ctx.fillStyle = blink ? "#34d399" : "#065f46";
  ctx.fillRect(ax + 12, ay + 10, 6, 4);
  ctx.fillRect(ax + 46, ay + 10, 6, 4);

  // Mouth beam emitting spectrogram leftward
  if (isLive) {
    ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
    ctx.fillRect(ax + 6, ay + 28, 8, 64);
  }
}

export function PixelAuditFactory({
  isLive,
  chunks,
  activeChunkProgress,
  analyserRef,
  onDeliverEntity,
  resetSignal,
}: PixelAuditFactoryProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const gridRef = React.useRef<number[][]>(
    Array.from({ length: SPEC_COLS }, () => Array.from({ length: SPEC_BANDS }, () => 0))
  );
  const wordsRef = React.useRef<WordRunner[]>([]);
  const particlesRef = React.useRef<PixelParticle[]>([]);
  const spawnedWordIdsRef = React.useRef<Set<string>>(new Set());
  const deliveredEntityKeysRef = React.useRef<Set<EntityKey>>(new Set());
  const freqBufRef = React.useRef<Uint8Array<ArrayBuffer> | null>(null);
  const pistonProgressRef = React.useRef(0);
  const tickRef = React.useRef(0);

  const isLiveRef = React.useRef(isLive);
  const onDeliverRef = React.useRef(onDeliverEntity);
  isLiveRef.current = isLive;
  onDeliverRef.current = onDeliverEntity;

  // Hard reset on Reset / Language Switch
  React.useEffect(() => {
    gridRef.current = Array.from({ length: SPEC_COLS }, () => Array.from({ length: SPEC_BANDS }, () => 0));
    wordsRef.current = [];
    particlesRef.current = [];
    spawnedWordIdsRef.current.clear();
    deliveredEntityKeysRef.current.clear();
    pistonProgressRef.current = 0;
  }, [resetSignal]);

  // Spawn spoken words sequentially from just past the transcription scan strip
  React.useEffect(() => {
    if (chunks.length === 0) return;
    const latest = chunks[chunks.length - 1];
    const parts = latest.text.split(/\s+/).filter(Boolean);
    const revealed = Math.max(1, Math.ceil(parts.length * Math.min(1, activeChunkProgress * 1.08)));

    for (let i = 0; i < revealed; i += 1) {
      const tokenId = `${latest.id}-w-${i}`;
      if (spawnedWordIdsRef.current.has(tokenId)) continue;
      spawnedWordIdsRef.current.add(tokenId);

      const rawWord = parts[i];
      const match = detectEntityMatch(rawWord, latest);
      const laneY = 66 + (i % 2 === 0 ? -12 : 14);

      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        if (match && !deliveredEntityKeysRef.current.has(match.key)) {
          deliveredEntityKeysRef.current.add(match.key);
          onDeliverRef.current(match.key, match.value);
        }
        continue;
      }

      // Prevent consecutive badges in the same horizontal lane from overlapping
      const sameLane = wordsRef.current.filter((w) => w.stage === "stream" && Math.abs(w.y - laneY) < 6);
      const rightmostX = sameLane.reduce((maxX, w) => Math.max(maxX, w.x + w.text.length * 8.6 + 22), 0);
      const spawnX = Math.max(SCAN_X - 10, rightmostX);

      wordsRef.current.push({
        id: tokenId,
        text: rawWord.replace(/[.,?!]$/, ""),
        x: spawnX,
        y: laneY,
        entityKey: match && !deliveredEntityKeysRef.current.has(match.key) ? match.key : undefined,
        entityValue: match?.value,
        stage: "stream",
        vy: 0,
      });

      if (match) {
        deliveredEntityKeysRef.current.add(match.key);
      }
    }
  }, [chunks, activeChunkProgress]);

  React.useEffect(() => {
    let rafId = 0;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const spawnBurst = (x: number, y: number, color: string, count: number, dirX = 0) => {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.2 + Math.random() * 2.8;
        particlesRef.current.push({
          x: snap2(x),
          y: snap2(y),
          vx: Math.cos(angle) * speed + dirX,
          vy: Math.sin(angle) * speed - 0.6,
          size: Math.random() > 0.45 ? 4 : 3,
          color,
          life: 1,
        });
      }
    };

    const sampleSpectrumCol = (p: number): number[] => {
      const analyser = analyserRef.current;
      if (analyser) {
        const len = analyser.frequencyBinCount;
        if (!freqBufRef.current || freqBufRef.current.length !== len) {
          freqBufRef.current = new Uint8Array(new ArrayBuffer(len));
        }
        analyser.getByteFrequencyData(freqBufRef.current);
        let peak = 0;
        for (let i = 1; i < Math.min(len, 60); i += 1) {
          if (freqBufRef.current[i] > peak) peak = freqBufRef.current[i];
        }
        if (peak > 8) {
          return Array.from({ length: SPEC_BANDS }, (_, b) => {
            const idx = Math.floor(2 + Math.pow(b / (SPEC_BANDS - 1), 1.3) * 44);
            return Math.min(1, freqBufRef.current![idx] / 205);
          });
        }
      }
      const gate = Math.sin(p * 0.55) > -0.3 ? 1 : 0.2;
      return Array.from({ length: SPEC_BANDS }, (_, b) => {
        const f1 = Math.exp(-Math.pow((b - 4 - Math.sin(p * 0.45) * 2) / 2.2, 2)) * 0.92;
        const f2 = Math.exp(-Math.pow((b - 11 - Math.cos(p * 0.35) * 2.5) / 2.6, 2)) * 0.78;
        return Math.min(1, (f1 + f2) * gate);
      });
    };

    const frame = () => {
      tickRef.current += 1;
      const t = tickRef.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, W, H);

          const live = isLiveRef.current;

          // Update spectrogram moving RIGHT -> LEFT out of the pixel arch toward blades
          if (t % 2 === 0) {
            const incomingCol = live
              ? sampleSpectrumCol(t * 0.14)
              : Array.from({ length: SPEC_BANDS }, () => 0);

            // Shatter departing column at the twin left blades into flying pixels
            const hitCol = gridRef.current[0];
            let bladeContact = false;
            for (let b = 0; b < SPEC_BANDS; b += 2) {
              if (hitCol[b] > 0.35) {
                bladeContact = true;
                particlesRef.current.push({
                  x: BLADE_X + 16,
                  y: snap2(102 - (b / SPEC_BANDS) * 64),
                  vx: -1.4 - Math.random() * 1.8,
                  vy: (Math.random() - 0.5) * 3.2,
                  size: 3,
                  color: heatColor(hitCol[b]),
                  life: 0.95,
                });
              }
            }
            if (bladeContact && particlesRef.current.length > 90) {
              particlesRef.current.splice(0, particlesRef.current.length - 90);
            }

            gridRef.current = [...gridRef.current.slice(1), incomingCol];
          }

          // Draw scrolling FFT spectrogram (x: BLADE_X+16 .. ARCH_X+12)
          const streamLeft = BLADE_X + 16;
          const streamRight = ARCH_X + 14;
          const colW = (streamRight - streamLeft) / SPEC_COLS;
          const rowH = 66 / SPEC_BANDS;
          for (let x = 0; x < SPEC_COLS; x += 1) {
            for (let b = 0; b < SPEC_BANDS; b += 1) {
              const e = gridRef.current[x][b];
              if (e < 0.08) continue;
              ctx.fillStyle = heatColor(e);
              ctx.fillRect(
                snap2(streamLeft + x * colW),
                snap2(102 - (b + 1) * rowH),
                Math.max(2, Math.ceil(colW) - 1),
                Math.max(2, Math.ceil(rowH) - 1)
              );
            }
          }

          // Transcription vertical scan line ("полоска")
          ctx.fillStyle = live ? "#38bdf8" : "#334155";
          ctx.fillRect(SCAN_X, 24, 3, 92);

          // Lower Pixel Conveyor Belt (LEFT -> RIGHT toward Form Windows)
          ctx.fillStyle = "#161b24";
          ctx.fillRect(PISTON_X - 24, BELT_Y, BELT_END_X - (PISTON_X - 24) + 16, 18);
          ctx.fillStyle = "#064e3b";
          ctx.fillRect(PISTON_X - 22, BELT_Y + 2, BELT_END_X - (PISTON_X - 22) + 12, 4);

          const beltStep = reducedMotion ? 0 : (t * 1.4) % 18;
          ctx.fillStyle = "#10b981";
          for (let bx = PISTON_X - 18 + beltStep; bx < BELT_END_X; bx += 18) {
            const sx = snap2(bx);
            ctx.fillRect(sx, BELT_Y + 8, 4, 2);
            ctx.fillRect(sx + 2, BELT_Y + 10, 4, 2);
            ctx.fillRect(sx, BELT_Y + 12, 4, 2);
          }

          // Chute arrow pointing down into Form Windows below
          ctx.fillStyle = "#10b981";
          ctx.fillRect(BELT_END_X + 2, BELT_Y + 22, 6, 12);
          ctx.fillRect(BELT_END_X - 2, BELT_Y + 30, 14, 4);
          ctx.fillRect(BELT_END_X + 2, BELT_Y + 34, 6, 4);

          // Update & draw moving word chips (stream -> piston -> conveyor belt)
          const nextWords: WordRunner[] = [];
          for (const w of wordsRef.current) {
            if (w.stage === "stream") {
              w.x -= reducedMotion ? 0 : 1.75;

              // Check Piston extraction gate
              if (w.entityKey && w.x <= PISTON_X + 10) {
                w.stage = "falling";
                w.x = PISTON_X;
                w.vy = 2.6;
                pistonProgressRef.current = 1;
                spawnBurst(PISTON_X, w.y + 8, "#34d399", 10);
              } else if (!w.entityKey && w.x <= BLADE_X + 22) {
                // Ordinary words hit twin blades and disintegrate into sideways pixels
                spawnBurst(BLADE_X + 18, w.y, "#94a3b8", 16, -0.5);
                continue;
              }
            } else if (w.stage === "falling") {
              w.vy += 0.65;
              w.y += w.vy;
              if (w.y >= BELT_Y - 14) {
                w.y = BELT_Y - 14;
                w.stage = "belt";
                spawnBurst(w.x, BELT_Y, "#10b981", 8);
              }
            } else if (w.stage === "belt") {
              w.x += 2.4;
              if (w.x >= BELT_END_X) {
                if (w.entityKey && w.entityValue) {
                  onDeliverRef.current(w.entityKey, w.entityValue);
                }
                spawnBurst(BELT_END_X, BELT_Y + 18, "#34d399", 14);
                continue;
              }
            }

            // Draw crisp >=14px word badge right on top of the spectrogram / belt
            ctx.font = "bold 14px monospace";
            const textW = Math.ceil(ctx.measureText(w.text).width);
            const pillW = textW + 14;
            const px = Math.round(w.x - pillW / 2);
            const py = Math.round(w.y - 12);

            ctx.fillStyle = w.entityKey ? "#064e3b" : "rgba(17, 20, 28, 0.92)";
            ctx.fillRect(px, py, pillW, 24);
            ctx.fillStyle = w.entityKey ? "#6ee7b7" : "#f8fafc";
            ctx.fillText(w.text, px + 7, py + 17);

            nextWords.push(w);
          }
          wordsRef.current = nextWords;

          // Pixel Piston stamping down cleanly at PISTON_X
          if (pistonProgressRef.current > 0) {
            pistonProgressRef.current = Math.max(0, pistonProgressRef.current - 0.065);
          }
          const pistonDrop = Math.sin(pistonProgressRef.current * Math.PI) * 58;
          ctx.fillStyle = "#334155";
          ctx.fillRect(PISTON_X - 4, 2, 8, Math.round(24 + pistonDrop));
          ctx.fillStyle = pistonProgressRef.current > 0.1 ? "#f59e0b" : "#94a3b8";
          ctx.fillRect(PISTON_X - 14, Math.round(24 + pistonDrop), 28, 10);
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(PISTON_X - 10, Math.round(26 + pistonDrop), 20, 4);

          // Draw Pixel Arch on right
          drawPixelArch(ctx, live, t);

          // Draw 2 Stacked Animated 8-Bit Pixel Blades on the left
          const bladeAngle = reducedMotion ? 0 : Math.floor((t * 0.22) / 0.16) * 0.16;
          drawPixelBlade(ctx, BLADE_X, 46, bladeAngle, live);
          drawPixelBlade(ctx, BLADE_X, 94, -bladeAngle + 0.38, live);

          // Update & draw pixel debris particles bursting sideways (skip motion bursts under reduced-motion)
          const aliveParticles: PixelParticle[] = [];
          if (!reducedMotion) {
            for (const pt of particlesRef.current) {
              pt.x += pt.vx;
              pt.y += pt.vy;
              pt.vy += 0.08;
              pt.life -= 0.032;
              if (pt.life <= 0) continue;
              ctx.globalAlpha = Math.max(0, pt.life);
              ctx.fillStyle = pt.color;
              ctx.fillRect(snap2(pt.x), snap2(pt.y), pt.size, pt.size);
              aliveParticles.push(pt);
            }
          }
          ctx.globalAlpha = 1;
          particlesRef.current = aliveParticles;
        }
      }
      if (!reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [analyserRef, isLive, chunks.length]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      aria-label="8-bit pixel voice audit pipeline from archway to blades and conveyor"
      style={{ imageRendering: "pixelated" }}
      className="w-full h-auto block rounded-2xl bg-[#000000]"
    />
  );
}
