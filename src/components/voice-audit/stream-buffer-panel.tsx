"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { TranscriptChunk } from "@/lib/voice-audit-data";

interface StreamBufferPanelProps {
  isLive: boolean;
  streamState: "idle" | "streaming" | "paused" | "complete";
  modeLabel: string;
  bars: number[];
  purgedBytes: number;
  chunks: TranscriptChunk[];
  interimText: string;
}

export function StreamBufferPanel({
  isLive,
  streamState,
  modeLabel,
  bars,
  purgedBytes,
  chunks,
  interimText,
}: StreamBufferPanelProps) {
  return (
    <section className="lg:col-span-6 flex flex-col gap-4 rounded-xl bg-[#111720] border border-slate-800 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-white">Live Audio Buffer and Transcript</h2>
        <span className="inline-flex items-center gap-2 text-xs font-mono text-slate-300">
          <span className={`w-2 h-2 rounded-full ${isLive ? "bg-emerald-400" : "bg-slate-600"}`} />
          {isLive ? "Streaming" : streamState === "complete" ? "Completed" : "Idle"}
        </span>
      </div>

      <div className="rounded-lg bg-[#0a0e13] border border-slate-800/90 p-3 flex flex-col gap-2.5">
        <svg viewBox="0 0 320 64" className="w-full h-16" aria-label="Live audio frame waveform">
          {bars.map((height, idx) => (
            <rect
              key={idx}
              x={idx * 10 + 2}
              y={(64 - height) / 2}
              width={6}
              height={height}
              rx={2}
              fill={isLive ? "#38bdf8" : "#334155"}
            />
          ))}
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono border-t border-slate-800 pt-2">
          <span className="text-emerald-300 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Raw Audio Purged -&gt; Signed Schema Kept
          </span>
          <span className="text-slate-400">
            Scrubbed: {(purgedBytes / 1024).toFixed(1)} KB | Retained: 0 B
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 min-h-[260px] max-h-[380px] overflow-y-auto pr-1">
        {chunks.length === 0 && !interimText ? (
          <div className="flex-1 rounded-lg border border-dashed border-slate-800 p-6 flex flex-col items-center justify-center text-center gap-2">
            <p className="text-sm text-slate-300 font-medium">No call stream active yet.</p>
            <p className="text-xs text-slate-400 max-w-sm">
              Press Simulate Call Stream for an instant {modeLabel} walkthrough, or use Live Mic (Web Speech).
            </p>
          </div>
        ) : (
          chunks.map((c) => (
            <article key={c.id} className="rounded-lg bg-[#0a0e13] border border-slate-800/80 p-3 flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="text-sky-300 font-semibold">{c.speaker} ({c.lang})</span>
                <span>{c.timestamp}</span>
              </div>
              <p className="text-sm text-slate-100 leading-relaxed">{c.text}</p>
            </article>
          ))
        )}
        {interimText && (
          <div className="rounded-lg border border-sky-500/40 bg-sky-950/20 p-3 text-sm text-sky-200">
            Listening: {interimText}
          </div>
        )}
      </div>
    </section>
  );
}
