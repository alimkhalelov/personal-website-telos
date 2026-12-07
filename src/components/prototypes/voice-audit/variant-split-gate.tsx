"use client";

import * as React from "react";
import { AUDIT_MODES, AuditMode, ENTITY_SCHEMA } from "@/lib/voice-audit-data";
import { useVoiceAuditEngine } from "@/components/prototypes/voice-audit/use-voice-audit-engine";
import { FftSpectrogram } from "@/components/prototypes/voice-audit/fft-spectrogram";

export function VariantSplitGate() {
  const engine = useVoiceAuditEngine();

  const primaryActionLabel =
    engine.streamState === "streaming"
      ? "Pause Stream"
      : engine.streamState === "paused"
        ? "Resume Stream"
        : engine.streamState === "complete"
          ? "Replay Stream"
          : "Simulate Stream";

  return (
    <div className="min-h-screen bg-[#111214] text-[#f4f4f5] pb-24 lg:pb-0">
      <div className="grid grid-cols-1 lg:grid-cols-2 min-h-screen gap-0">
        <section className="bg-[#111214] p-6 sm:p-10 lg:pb-28 flex flex-col gap-8 min-w-0">
          <div className="flex flex-col gap-4 pr-12 lg:pr-0">
            <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300 tabular-nums">
              <span>On-Prem EU Node</span>
              <span className="text-emerald-400">Zero Audio Retention: Active</span>
              <span>~{engine.cadenceMs}ms</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-balance max-w-[20ch]">
              Sovereign Call Audit
            </h1>

            <div role="tablist" aria-label="Workflow Domain" className="flex flex-wrap gap-2">
              {(["hospital", "sepa"] as AuditMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={engine.mode === m}
                  onClick={() => engine.resetAll(m)}
                  className={`min-h-[44px] px-4 rounded-xl text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                    engine.mode === m
                      ? "bg-[#f4f4f5] text-[#111214]"
                      : "bg-[#1c1e22] text-zinc-300 hover:bg-[#25282e]"
                  }`}
                >
                  {AUDIT_MODES[m].tabLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={engine.toggleStream}
              className="min-h-[44px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090a0b] text-base font-semibold whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
            >
              {primaryActionLabel}
            </button>
            <button
              type="button"
              onClick={engine.toggleLiveMic}
              className={`min-h-[44px] px-5 rounded-xl text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                engine.micActive ? "bg-sky-500 text-[#090a0b] font-semibold" : "bg-[#1c1e22] text-zinc-200 hover:bg-[#25282e]"
              }`}
            >
              {engine.micActive ? "Stop Mic" : "Live Mic"}
            </button>
            <button
              type="button"
              onClick={() => engine.resetAll()}
              className="min-h-[44px] px-5 rounded-xl bg-[#1c1e22] hover:bg-[#25282e] text-zinc-300 text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-300 cursor-pointer"
            >
              Reset
            </button>
          </div>

          {engine.micError && (
            <div role="alert" className="rounded-xl bg-[#2d1e0e] text-amber-200 px-4 py-3 text-base flex flex-wrap items-center justify-between gap-2">
              <span>{engine.micError}</span>
              <button
                type="button"
                onClick={engine.startSimulatedStream}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-[#090a0b] text-base font-semibold whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 cursor-pointer"
              >
                Simulate Stream
              </button>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <FftSpectrogram
              isLive={engine.isLive}
              chunkCount={engine.chunks.length}
              baseColor="#0b0c0e"
              heightClass="h-24"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-300 tabular-nums">
              <span className="text-emerald-400">Raw Audio Purged -&gt; Signed Schema Kept</span>
              <span>{(engine.purgedBytes / 1024).toFixed(1)} KB scrubbed | 0 B stored</span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {engine.chunks.length === 0 && !engine.interimText ? (
              <p className="text-base text-zinc-400">
                Trigger Simulate Stream to inspect live compliance chunk extraction
              </p>
            ) : (
              engine.chunks.map((c) => (
                <div key={c.id} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-sm text-zinc-400 tabular-nums">
                    <span className="text-sky-300 font-medium">{c.speaker} ({c.lang})</span>
                    <span>{c.timestamp}</span>
                  </div>
                  <p className="text-base text-zinc-100 leading-relaxed">{c.text}</p>
                </div>
              ))
            )}
            {engine.interimText && (
              <p className="text-base text-sky-300">Listening: {engine.interimText}</p>
            )}
          </div>
        </section>

        <section className="bg-[#181a1e] p-6 sm:p-10 lg:pb-28 flex flex-col gap-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-12">
            <div className="flex flex-col">
              <h2 className="text-2xl font-semibold tracking-tight">Verification Gate</h2>
              <span className="text-sm text-zinc-400 tabular-nums">
                {engine.modeConfig.standard} | Digest {engine.digest}
              </span>
            </div>
            {Object.values(engine.entities).some(Boolean) && (
              <button
                type="button"
                onClick={engine.lockAllExtracted}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-[#090a0b] text-base font-semibold whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 cursor-pointer"
              >
                Verify All
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {ENTITY_SCHEMA.map((field) => {
              const value = engine.entities[field.key];
              const isLocked = Boolean(engine.locked[field.key]);
              const isPrimary = field.applicableModes.includes(engine.mode);

              return (
                <div
                  key={field.key}
                  className={`rounded-xl p-4 flex items-center justify-between gap-4 ${
                    isLocked ? "bg-[#0e3226]" : "bg-[#22252b]"
                  }`}
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-sm text-zinc-400">{field.label}</span>
                    <span className="text-base font-medium text-white break-words">
                      {value || (isPrimary ? "Waiting for call chunk" : "Not required")}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!value}
                    onClick={() => engine.toggleLockField(field.key)}
                    className={`min-h-[44px] px-4 rounded-xl text-base font-medium whitespace-nowrap shrink-0 transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
                      !value
                        ? "bg-[#2b2f36] text-zinc-500 opacity-55 cursor-not-allowed"
                        : isLocked
                          ? "bg-emerald-500 text-[#090a0b] font-semibold cursor-pointer"
                          : "bg-[#f4f4f5] text-[#111214] cursor-pointer"
                    }`}
                  >
                    {isLocked ? "Locked" : "Verify"}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-base font-medium text-zinc-200">{engine.modeConfig.standard} Output</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={engine.handleCopyJson}
                  className="min-h-[44px] px-4 rounded-xl bg-[#22252b] hover:bg-[#2c3038] text-zinc-100 text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-300 cursor-pointer"
                >
                  {engine.copiedJson ? "Copied" : "Copy JSON"}
                </button>
                <button
                  type="button"
                  onClick={engine.handleDownloadJson}
                  className="min-h-[44px] px-4 rounded-xl bg-[#22252b] hover:bg-[#2c3038] text-zinc-100 text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-300 cursor-pointer"
                >
                  Export
                </button>
              </div>
            </div>
            <pre className="rounded-xl bg-[#111214] text-zinc-300 p-4 text-sm font-mono overflow-x-auto max-h-56 leading-relaxed">
              {engine.complianceJson}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
