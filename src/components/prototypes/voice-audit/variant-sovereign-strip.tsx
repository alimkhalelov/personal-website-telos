"use client";

import * as React from "react";
import { Pause, PhoneCall } from "lucide-react";
import { DialogueLanguage, ENTITY_SCHEMA, EntityKey } from "@/lib/voice-audit-data";
import { useVoiceAuditEngine } from "@/components/prototypes/voice-audit/use-voice-audit-engine";
import { PixelAuditFactory } from "@/components/prototypes/voice-audit/pixel-audit-factory";

const HOSPITAL_FIELDS = ENTITY_SCHEMA.filter((f) => f.applicableModes.includes("hospital"));

function WaveformCircleIcon({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center bg-white text-[#111317] transition-all duration-200 ${
        active ? "ring-[3px] ring-[#38bdf8]" : "opacity-80"
      }`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="4" y="10" width="2.2" height="4" rx="1.1" fill="currentColor" />
        <rect x="8" y="7" width="2.2" height="10" rx="1.1" fill="currentColor" />
        <rect x="12" y="4" width="2.2" height="16" rx="1.1" fill="currentColor" />
        <rect x="16" y="8" width="2.2" height="8" rx="1.1" fill="currentColor" />
        <rect x="20" y="10.5" width="2.2" height="3" rx="1.1" fill="currentColor" />
      </svg>
    </span>
  );
}

export function VariantSovereignStrip() {
  const engine = useVoiceAuditEngine();
  const [delivered, setDelivered] = React.useState<Partial<Record<EntityKey, string>>>({});
  const [resetTick, setResetTick] = React.useState(0);

  const callAriaLabel =
    engine.streamState === "streaming"
      ? "Pause Call"
      : engine.streamState === "paused"
        ? "Resume Call"
        : engine.streamState === "complete"
          ? "Replay Call"
          : "Start Call";

  const handleLanguageChange = React.useCallback(
    (nextLang: DialogueLanguage) => {
      if (nextLang === engine.language) return;
      setDelivered({});
      setResetTick((n) => n + 1);
      engine.switchLanguage(nextLang);
    },
    [engine]
  );

  const handleCallToggle = React.useCallback(() => {
    if (engine.streamState === "idle" || engine.streamState === "complete") {
      setDelivered({});
      setResetTick((n) => n + 1);
    }
    engine.toggleStream();
  }, [engine]);

  const handleDeliverEntity = React.useCallback((key: EntityKey, value: string) => {
    setDelivered((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Ensure all extracted entities show when simulation completes even under reduced motion
  React.useEffect(() => {
    if (engine.streamState === "complete") {
      setDelivered((prev) => ({ ...engine.entities, ...prev }));
    }
  }, [engine.entities, engine.streamState]);

  const recentBubbles = engine.chunks.slice(-2);
  const activeChunk = recentBubbles[recentBubbles.length - 1];

  const getBubbleText = (text: string, isLast: boolean) => {
    if (!isLast || engine.streamState !== "streaming" || engine.activeChunkProgress >= 0.98) {
      return text;
    }
    const words = text.split(/\s+/);
    const count = Math.max(1, Math.ceil(words.length * Math.min(1, engine.activeChunkProgress * 1.08)));
    return words.slice(0, count).join(" ");
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#ffffff] flex justify-center px-4 pt-5 pb-28">
      <div className="w-full max-w-[440px] flex flex-col gap-5">
        {/* Vertical Header: Call Icon Trigger + Top-Right EN/DE Switch */}
        <header className="flex items-center justify-between gap-3 pr-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={callAriaLabel}
              onClick={handleCallToggle}
              className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-full flex items-center justify-center transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                engine.streamState === "streaming"
                  ? "bg-[#38bdf8] text-[#000000]"
                  : "bg-[#10b981] hover:bg-[#059669] text-[#000000]"
              }`}
            >
              {engine.streamState === "streaming" ? (
                <Pause className="w-5 h-5" />
              ) : (
                <PhoneCall className="w-5 h-5" />
              )}
            </button>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              Sovereign Call Audit
            </h1>
          </div>

          <div role="tablist" aria-label="Language" className="flex items-center gap-1">
            {(["en", "de"] as DialogueLanguage[]).map((code) => (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={engine.language === code}
                onClick={() => handleLanguageChange(code)}
                className={`min-w-[44px] min-h-[44px] px-3 rounded-full text-sm font-semibold transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                  engine.language === code
                    ? "bg-white text-[#000000]"
                    : "bg-transparent text-white/65 hover:text-white"
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
        </header>

        {/* Elbic-style Chat Text Bubbles */}
        <section aria-label="Call transcript bubbles" className="flex flex-col gap-3 min-h-[118px] justify-end">
          {recentBubbles.length === 0 ? (
            <div className="flex items-center gap-3">
              <WaveformCircleIcon active={false} />
              <div className="rounded-[22px] bg-white/85 text-[#111317] px-4 py-2.5 text-[15px] font-medium leading-snug max-w-[82%]">
                {engine.language === "de"
                  ? "Tippe auf das Telefon-Symbol"
                  : "Tap the call button to start"}
              </div>
            </div>
          ) : (
            recentBubbles.map((chunk, idx) => {
              const isLast = idx === recentBubbles.length - 1;
              const isActive = isLast && chunk.id === activeChunk?.id;
              const shown = getBubbleText(chunk.text, isLast);

              return (
                <div key={chunk.id} className="flex items-center gap-3">
                  <WaveformCircleIcon active={isActive} />
                  <div
                    className={`rounded-[22px] px-4 py-2.5 text-[15px] font-medium leading-snug max-w-[82%] transition-colors duration-200 ${
                      isActive ? "bg-white text-[#0f172a]" : "bg-[#d4d6dc] text-[#1e2430]"
                    }`}
                  >
                    <span>{shown}</span>
                    {isActive && engine.streamState === "streaming" && (
                      <span aria-hidden="true" className="inline-block w-[1.5px] h-4 bg-[#0f172a]/70 align-middle ml-1" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* 2D 8-Bit Pixel Voice Factory: Archway -> Spectrogram & Words -> Twin Blades / Piston -> Conveyor Belt */}
        <section aria-label="Pixel audio processing pipeline" className="w-full">
          <PixelAuditFactory
            isLive={engine.isLive}
            chunks={engine.chunks}
            activeChunkProgress={engine.activeChunkProgress}
            analyserRef={engine.analyserNodeRef}
            onDeliverEntity={handleDeliverEntity}
            resetSignal={resetTick}
          />
        </section>

        {/* Target Structured Filling Windows below Conveyor Belt */}
        <section aria-label="Extracted compliance windows" className="flex flex-col gap-2.5">
          {HOSPITAL_FIELDS.map((field) => {
            const val = delivered[field.key];
            const isLocked = Boolean(engine.locked[field.key]);

            return (
              <div
                key={field.key}
                className={`rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 transition-colors duration-200 ${
                  isLocked
                    ? "bg-[#063a2b]"
                    : val
                      ? "bg-[#0e2620]"
                      : "bg-[#111318]"
                }`}
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm text-white/60">{field.label}</span>
                  <span className="text-base font-medium text-white break-words">
                    {val || "Waiting for conveyor drop"}
                  </span>
                </div>
                {val && (
                  <button
                    type="button"
                    onClick={() => engine.toggleLockField(field.key)}
                    className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-transform duration-100 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                      isLocked
                        ? "bg-[#10b981] text-[#000000]"
                        : "bg-[#1f2937] hover:bg-[#374151] text-white"
                    }`}
                  >
                    {isLocked ? "Locked" : "Verify"}
                  </button>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
