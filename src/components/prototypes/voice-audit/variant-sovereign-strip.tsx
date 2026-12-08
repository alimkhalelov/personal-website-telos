"use client";

import * as React from "react";
import { X } from "lucide-react";
import { AUDIT_MODES, AuditMode, ENTITY_SCHEMA } from "@/lib/voice-audit-data";
import { useVoiceAuditEngine } from "@/components/prototypes/voice-audit/use-voice-audit-engine";
import { FftSpectrogram } from "@/components/prototypes/voice-audit/fft-spectrogram";

export function VariantSovereignStrip() {
  const engine = useVoiceAuditEngine();
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const primaryActionLabel =
    engine.streamState === "streaming"
      ? "Pause"
      : engine.streamState === "paused"
        ? "Resume"
        : engine.streamState === "complete"
          ? "Replay"
          : "Simulate Stream";

  const activeChunk = engine.chunks[engine.chunks.length - 1];
  const priorChunksDescending = React.useMemo(
    () => engine.chunks.slice(0, -1).reverse(),
    [engine.chunks]
  );

  const visibleActiveText = React.useMemo(() => {
    if (!activeChunk) return "";
    if (engine.streamState !== "streaming" || engine.activeChunkProgress >= 0.98) {
      return activeChunk.text;
    }
    const words = activeChunk.text.split(/\s+/);
    const count = Math.max(1, Math.ceil(words.length * Math.min(1, engine.activeChunkProgress * 1.08)));
    return words.slice(0, count).join(" ");
  }, [activeChunk, engine.activeChunkProgress, engine.streamState]);

  const activeChannelTone =
    (engine.activeLang || (activeChunk?.lang === "EN" ? "EN" : "DE")) === "EN"
      ? "text-sky-400"
      : "text-emerald-400";

  return (
    <div className="min-h-screen bg-[#000000] text-[#ffffff] px-5 py-8 sm:px-10 sm:py-12 pb-28">
      <div className="max-w-6xl mx-auto flex flex-col gap-10">
        <header className="flex flex-col gap-6 pr-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-balance max-w-[20ch]">
              Sovereign Call Audit
            </h1>

            <div role="tablist" aria-label="Audit Domain" className="flex flex-wrap gap-2">
              {(["hospital", "sepa"] as AuditMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={engine.mode === m}
                  onClick={() => engine.resetAll(m)}
                  className={`min-h-[44px] px-4 rounded-xl text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                    engine.mode === m
                      ? "bg-[#1a1f28] text-white"
                      : "bg-transparent text-white/65 hover:text-white"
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
              className="min-h-[44px] px-6 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#000000] text-base font-semibold whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
            >
              {primaryActionLabel}
            </button>
            <button
              type="button"
              onClick={engine.toggleLiveMic}
              className={`min-h-[44px] px-5 rounded-xl text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                engine.micActive
                  ? "bg-[#0284c7] text-white"
                  : "bg-[#12151b] text-white/90 hover:bg-[#1a1f28]"
              }`}
            >
              {engine.micActive ? "Stop Mic" : "Live Mic"}
            </button>
            <button
              type="button"
              onClick={() => engine.switchMicLang(engine.micLang === "DE" ? "EN" : "DE")}
              className="min-h-[44px] px-4 rounded-xl bg-[#12151b] hover:bg-[#1a1f28] text-white/85 text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {engine.micLang === "DE" ? "Mic: German" : "Mic: English"}
            </button>
            <button
              type="button"
              onClick={engine.toggleMute}
              className="min-h-[44px] px-4 rounded-xl bg-[#12151b] hover:bg-[#1a1f28] text-white/85 text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {engine.muted ? "Voice: Muted" : "Voice: On"}
            </button>
            <button
              type="button"
              onClick={() => engine.resetAll()}
              className="min-h-[44px] px-5 rounded-xl bg-[#12151b] hover:bg-[#1a1f28] text-white/85 text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="min-h-[44px] px-5 rounded-xl bg-[#12151b] hover:bg-[#1a1f28] text-white/85 text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              {engine.modeConfig.standard}
            </button>
            <span className="text-sm text-emerald-400 tabular-nums lg:ml-auto">
              Zero Audio Retention: Active
            </span>
          </div>

          {engine.micError && (
            <div
              role="alert"
              className="rounded-xl bg-[#2a1c0a] text-amber-200 px-5 py-3.5 text-base flex flex-wrap items-center justify-between gap-3"
            >
              <span>{engine.micError}</span>
              <button
                type="button"
                onClick={engine.startSimulatedStream}
                className="min-h-[44px] px-4 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#000000] text-base font-semibold whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
              >
                Simulate Stream
              </button>
            </div>
          )}
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <section className="lg:col-span-7 flex flex-col gap-8 min-w-0">
            <div className="flex flex-col gap-3">
              <FftSpectrogram
                bilingual
                isLive={engine.isLive}
                chunkCount={engine.chunks.length}
                activeLang={engine.activeLang}
                analyserRef={engine.analyserNodeRef}
                baseColor="#000000"
                heightClass="h-44"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-white/75 tabular-nums">
                <span className="text-emerald-400">Raw Audio Purged -&gt; Signed Schema Kept</span>
                <span>
                  {(engine.purgedBytes / 1024).toFixed(1)} KB scrubbed | 0 B retained
                </span>
              </div>
            </div>

            <div className="min-h-[220px] flex flex-col justify-start gap-6">
              {engine.interimText && (
                <div className="voice-audit-spawn flex flex-col gap-1.5">
                  <span className="text-sm text-sky-400 tabular-nums">
                    Live Mic ({engine.micLang})
                  </span>
                  <p className="text-2xl sm:text-3xl font-medium leading-snug text-sky-300 text-pretty">
                    {engine.interimText}
                  </p>
                </div>
              )}

              {activeChunk ? (
                <div key={activeChunk.id} className="voice-audit-spawn flex flex-col gap-2">
                  <span className={`text-sm tabular-nums ${activeChannelTone}`}>
                    {activeChunk.speaker} ({engine.activeLang || activeChunk.lang}) {activeChunk.timestamp}
                  </span>
                  <p className="text-2xl sm:text-3xl font-medium leading-snug text-white text-pretty">
                    {visibleActiveText}
                  </p>
                </div>
              ) : !engine.interimText ? (
                <p className="text-2xl sm:text-3xl font-medium leading-snug text-white/45 text-pretty">
                  Start stream to hear real bilingual voice and watch speech spawn below
                </p>
              ) : null}

              {priorChunksDescending.map((c) => (
                <div key={c.id} className="voice-audit-spawn flex flex-col gap-1">
                  <span className="text-sm text-white/60 tabular-nums">
                    {c.speaker} ({c.lang}) {c.timestamp}
                  </span>
                  <p className="text-base text-white/70 leading-relaxed">{c.text}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-5 flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between gap-3 mb-2">
              <h2 className="text-xl font-semibold">Extracted Entities</h2>
              {Object.values(engine.entities).some(Boolean) && (
                <button
                  type="button"
                  onClick={engine.lockAllExtracted}
                  className="min-h-[44px] px-4 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#000000] text-base font-semibold whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
                >
                  Verify All
                </button>
              )}
            </div>

            {ENTITY_SCHEMA.map((field) => {
              const value = engine.entities[field.key];
              const isLocked = Boolean(engine.locked[field.key]);
              const isPrimary = field.applicableModes.includes(engine.mode);

              return (
                <div
                  key={field.key}
                  className={`rounded-2xl p-4 flex items-center justify-between gap-4 transition-colors duration-150 ${
                    isLocked ? "bg-[#063a2b]" : "bg-[#111317]"
                  }`}
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-sm text-white/60">{field.label}</span>
                    <span className="text-base font-medium text-white break-words">
                      {value || (isPrimary ? "Waiting for voice signal" : "Standby")}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!value}
                    onClick={() => engine.toggleLockField(field.key)}
                    className={`min-h-[44px] px-4 rounded-xl text-base font-medium whitespace-nowrap shrink-0 transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                      !value
                        ? "bg-[#191d24] text-white/65 opacity-65 cursor-not-allowed"
                        : isLocked
                          ? "bg-[#10b981] text-[#000000] font-semibold cursor-pointer"
                          : "bg-[#222731] hover:bg-[#2c323f] text-white cursor-pointer"
                    }`}
                  >
                    {isLocked ? "Locked" : "Verify"}
                  </button>
                </div>
              );
            })}
          </section>
        </div>
      </div>

      {drawerOpen && (
        <aside
          aria-label="Compliance telemetry and JSON export"
          className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-[#111318] p-6 pb-24 z-50 flex flex-col gap-5 overflow-y-auto voice-audit-drawer-enter"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{engine.modeConfig.standard} Envelope</h2>
            <button
              type="button"
              aria-label="Close inspector"
              onClick={() => setDrawerOpen(false)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-transparent text-white/80 hover:text-white transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col gap-2 text-sm text-white/75 tabular-nums">
            <span>Node: On-Prem EU Node ({engine.modeConfig.nodeRegion})</span>
            <span>Retention: Zero Audio Retention: Active</span>
            <span>Chunk Cadence: ~{engine.cadenceMs}ms</span>
            <span>Digest: {engine.digest}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={engine.handleCopyJson}
              className="min-h-[44px] px-4 rounded-xl bg-[#10b981] text-[#000000] text-base font-semibold whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 cursor-pointer"
            >
              {engine.copiedJson ? "Copied" : "Copy JSON"}
            </button>
            <button
              type="button"
              onClick={engine.handleDownloadJson}
              className="min-h-[44px] px-4 rounded-xl bg-[#1d222b] text-white text-base font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            >
              Export JSON
            </button>
          </div>

          <pre className="rounded-xl bg-[#000000] text-white/85 p-4 text-sm font-mono overflow-x-auto leading-relaxed">
            {engine.complianceJson}
          </pre>
        </aside>
      )}
    </div>
  );
}
