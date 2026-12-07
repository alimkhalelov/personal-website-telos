"use client";

import * as React from "react";
import { AUDIT_MODES, AuditMode, ENTITY_SCHEMA } from "@/lib/voice-audit-data";
import { useVoiceAuditEngine } from "@/components/prototypes/voice-audit/use-voice-audit-engine";
import { FftSpectrogram } from "@/components/prototypes/voice-audit/fft-spectrogram";

export function VariantClinicalPaper() {
  const engine = useVoiceAuditEngine();
  const [showJson, setShowJson] = React.useState(false);

  const primaryActionLabel =
    engine.streamState === "streaming"
      ? "Pause Stream"
      : engine.streamState === "paused"
        ? "Resume Stream"
        : engine.streamState === "complete"
          ? "Replay Stream"
          : "Simulate Stream";

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#141413] px-5 py-8 sm:px-10 sm:py-12 pb-28">
      <div className="max-w-6xl mx-auto flex flex-col gap-10">
        <header className="flex flex-col gap-6 pr-12">
          <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-[#57534e] tabular-nums">
            <span>On-Prem EU Node</span>
            <span className="text-[#065f46] font-medium">Zero Audio Retention: Active</span>
            <span>Chunk Cadence ~{engine.cadenceMs}ms</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-balance max-w-[20ch]">
                Sovereign Call Audit
              </h1>
              <p className="text-base sm:text-lg text-[#44403c] text-pretty max-w-[56ch]">
                {engine.modeConfig.title} with instant raw audio scrubbing into signed {engine.modeConfig.standard} records
              </p>
            </div>

            <div role="tablist" aria-label="Domain Mode" className="flex flex-wrap gap-2">
              {(["hospital", "sepa"] as AuditMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={engine.mode === m}
                  onClick={() => engine.resetAll(m)}
                  className={`min-h-[44px] px-5 rounded-xl text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                    engine.mode === m
                      ? "bg-[#141413] text-[#f7f4ee]"
                      : "bg-[#ece7dc] text-[#292524] hover:bg-[#e2dbd0]"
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
              className="min-h-[44px] px-6 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
            >
              {primaryActionLabel}
            </button>
            <button
              type="button"
              onClick={engine.toggleLiveMic}
              className={`min-h-[44px] px-5 rounded-xl text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] ${
                engine.micActive
                  ? "bg-[#141413] text-[#f7f4ee]"
                  : "bg-[#ece7dc] text-[#141413] hover:bg-[#e2dbd0]"
              }`}
            >
              {engine.micActive ? "Stop Mic" : "Live Mic"}
            </button>
            <button
              type="button"
              onClick={() => engine.resetAll()}
              className="min-h-[44px] px-5 rounded-xl bg-[#ece7dc] hover:bg-[#e2dbd0] text-[#292524] text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
            >
              Reset
            </button>
          </div>

          {engine.micError && (
            <div role="alert" className="rounded-xl bg-[#fde68a] text-[#451a03] px-5 py-3.5 text-base flex flex-wrap items-center justify-between gap-3">
              <span>{engine.micError}</span>
              <button
                type="button"
                onClick={engine.startSimulatedStream}
                className="min-h-[44px] px-4 rounded-xl bg-[#141413] text-[#f7f4ee] text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] cursor-pointer"
              >
                Simulate Stream
              </button>
            </div>
          )}
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <section className="lg:col-span-7 flex flex-col gap-6 min-w-0">
            <div className="flex flex-col gap-3">
              <FftSpectrogram
                isLive={engine.isLive}
                chunkCount={engine.chunks.length}
                baseColor="#1a1714"
                heightClass="h-24"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[#44403c] tabular-nums">
                <span className="font-medium text-[#065f46]">Raw Audio Purged -&gt; Signed Schema Kept</span>
                <span>Scrubbed {(engine.purgedBytes / 1024).toFixed(1)} KB | Retained 0 B</span>
              </div>
            </div>

            <div className="flex flex-col gap-6 pt-2">
              {engine.chunks.length === 0 && !engine.interimText ? (
                <p className="text-base text-[#57534e] py-10">
                  Press Simulate Stream or Live Mic to open the bilingual transcript dossier
                </p>
              ) : (
                engine.chunks.map((c) => (
                  <article key={c.id} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-4 text-sm text-[#57534e] tabular-nums">
                      <span className="font-semibold text-[#141413]">
                        {c.speaker} ({c.lang})
                      </span>
                      <span>{c.timestamp}</span>
                    </div>
                    <p className="text-lg leading-relaxed text-[#1c1917] text-pretty">{c.text}</p>
                  </article>
                ))
              )}
              {engine.interimText && (
                <p className="text-lg text-[#047857]">Listening: {engine.interimText}</p>
              )}
            </div>
          </section>

          <aside className="lg:col-span-5 rounded-2xl bg-[#ece7dc] p-6 flex flex-col gap-6 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold tracking-tight">Verified Schema</h2>
              {Object.values(engine.entities).some(Boolean) && (
                <button
                  type="button"
                  onClick={engine.lockAllExtracted}
                  className="min-h-[44px] px-4 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] cursor-pointer"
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
                      isLocked ? "bg-[#d1fae5]" : "bg-[#f7f4ee]"
                    }`}
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-sm font-medium text-[#57534e]">{field.label}</span>
                      <span className="text-base font-medium text-[#141413] break-words">
                        {value || (isPrimary ? "Awaiting segment" : "Not in domain")}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!value}
                      onClick={() => engine.toggleLockField(field.key)}
                      className={`min-h-[44px] px-4 rounded-xl text-base font-medium whitespace-nowrap shrink-0 transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                        !value
                          ? "bg-[#e5dfd3] text-[#78716c] opacity-55 cursor-not-allowed"
                          : isLocked
                            ? "bg-[#047857] text-white cursor-pointer"
                            : "bg-[#141413] text-[#f7f4ee] cursor-pointer"
                      }`}
                    >
                      {isLocked ? "Locked" : "Verify"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowJson((v) => !v)}
                className="min-h-[44px] px-4 rounded-xl bg-[#f7f4ee] text-[#141413] text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] cursor-pointer"
              >
                {showJson ? `Hide ${engine.modeConfig.standard}` : `Inspect ${engine.modeConfig.standard}`}
              </button>
              <button
                type="button"
                onClick={engine.handleCopyJson}
                className="min-h-[44px] px-4 rounded-xl bg-[#f7f4ee] text-[#141413] text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] cursor-pointer"
              >
                {engine.copiedJson ? "Copied" : "Copy JSON"}
              </button>
              <button
                type="button"
                onClick={engine.handleDownloadJson}
                className="min-h-[44px] px-4 rounded-xl bg-[#f7f4ee] text-[#141413] text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] cursor-pointer"
              >
                Export
              </button>
            </div>

            {showJson && (
              <pre className="rounded-xl bg-[#1c1917] text-[#e7e5e4] p-4 text-sm font-mono overflow-x-auto max-h-60 leading-relaxed">
                {engine.complianceJson}
              </pre>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
