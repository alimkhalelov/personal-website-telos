"use client";

import * as React from "react";
import { Mic, MicOff, Pause, Play, RotateCcw } from "lucide-react";
import {
  AUDIT_MODES,
  AuditMode,
  buildComplianceEnvelope,
  computeSha256Hex,
  copyTextWithFallback,
  downloadJsonFile,
  EntityKey,
  extractEntitiesFromSpeech,
  TranscriptChunk,
} from "@/lib/voice-audit-data";
import { AuditHeader } from "@/components/voice-audit/audit-header";
import { StreamBufferPanel } from "@/components/voice-audit/stream-buffer-panel";
import { EntityCompliancePanel } from "@/components/voice-audit/entity-compliance-panel";

type SpeechRecognitionCtor = new () => {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { resultIndex?: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

const IDLE_BARS = Array.from({ length: 32 }, (_, idx) => (idx % 3 === 0 ? 18 : 12));

export function VoiceAuditCanvas() {
  const [mode, setMode] = React.useState<AuditMode>("hospital");
  const [streamState, setStreamState] = React.useState<"idle" | "streaming" | "paused" | "complete">("idle");
  const [micActive, setMicActive] = React.useState(false);
  const [micError, setMicError] = React.useState<string | null>(null);
  const [chunks, setChunks] = React.useState<TranscriptChunk[]>([]);
  const [interimText, setInterimText] = React.useState("");
  const [entities, setEntities] = React.useState<Partial<Record<EntityKey, string>>>({});
  const [locked, setLocked] = React.useState<Partial<Record<EntityKey, string>>>({});
  const [purgedBytes, setPurgedBytes] = React.useState(0);
  const [cadenceMs, setCadenceMs] = React.useState(39);
  const [bars, setBars] = React.useState<number[]>(IDLE_BARS);
  const [digest, setDigest] = React.useState("0x000000000000");
  const [copiedJson, setCopiedJson] = React.useState(false);

  const timersRef = React.useRef<number[]>([]);
  const recognitionRef = React.useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  const seenMicIndicesRef = React.useRef<Set<number>>(new Set());
  const modeConfig = AUDIT_MODES[mode];

  const clearTimers = React.useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const stopMic = React.useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    seenMicIndicesRef.current.clear();
    setMicActive(false);
    setInterimText("");
  }, []);

  const resetAll = React.useCallback(
    (nextMode?: AuditMode) => {
      clearTimers();
      stopMic();
      if (nextMode) setMode(nextMode);
      setStreamState("idle");
      setMicError(null);
      setChunks([]);
      setEntities({});
      setLocked({});
      setPurgedBytes(0);
      setCadenceMs(39);
      setBars(IDLE_BARS);
      setCopiedJson(false);
    },
    [clearTimers, stopMic]
  );

  React.useEffect(() => () => {
    clearTimers();
    stopMic();
  }, [clearTimers, stopMic]);

  React.useEffect(() => {
    if (streamState !== "streaming" && !micActive) {
      setBars(IDLE_BARS);
      return;
    }
    let lastTick = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.round(now - lastTick);
      lastTick = now;
      if (delta >= 28 && delta <= 55) setCadenceMs(delta);
      setBars((prev) =>
        prev.map((_, idx) => {
          const wave = Math.sin(now * 0.014 + idx * 0.65) * 0.5 + 0.5;
          const jitter = ((idx * 17 + Math.floor(now / 39)) % 19) / 19;
          return Math.round(14 + wave * 54 + jitter * 22);
        })
      );
    }, 39);
    return () => window.clearInterval(intervalId);
  }, [streamState, micActive]);

  const startSimulatedStream = React.useCallback(() => {
    stopMic();
    setMicError(null);
    clearTimers();
    const startIndex = streamState === "paused" ? chunks.length : 0;
    if (startIndex === 0) {
      setChunks([]);
      setEntities({});
      setLocked({});
      setPurgedBytes(0);
    }
    setStreamState("streaming");
    const preset = AUDIT_MODES[mode].chunks;
    const baseDelay = startIndex > 0 ? preset[startIndex - 1].atMs : 0;

    preset.slice(startIndex).forEach((chunk, idx) => {
      const delay = Math.max(250, chunk.atMs - baseDelay);
      const id = window.setTimeout(() => {
        setChunks((prev) => [...prev, chunk]);
        setPurgedBytes((prev) => prev + chunk.scrubbedBytes);
        setEntities((prev) => ({ ...prev, ...chunk.updates }));
        if (startIndex + idx === preset.length - 1) setStreamState("complete");
      }, delay);
      timersRef.current.push(id);
    });
  }, [clearTimers, chunks.length, mode, stopMic, streamState]);

  const toggleStream = React.useCallback(() => {
    if (streamState === "streaming") {
      clearTimers();
      setStreamState("paused");
      return;
    }
    startSimulatedStream();
  }, [clearTimers, startSimulatedStream, streamState]);

  const toggleLiveMic = React.useCallback(() => {
    if (micActive) {
      stopMic();
      return;
    }
    clearTimers();
    setStreamState("idle");
    setMicError(null);
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicError("Web Speech API is unavailable in this browser. Use Simulate Call Stream to test.");
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = mode === "hospital" ? "de-DE" : "en-US";
      rec.onresult = (event) => {
        let interim = "";
        const startIdx = typeof event.resultIndex === "number" ? event.resultIndex : 0;
        for (let i = startIdx; i < event.results.length; i += 1) {
          const item = event.results[i];
          const text = item[0]?.transcript?.trim() || "";
          if (!text) continue;
          if (item.isFinal) {
            if (seenMicIndicesRef.current.has(i)) continue;
            seenMicIndicesRef.current.add(i);
            const extracted = extractEntitiesFromSpeech(text);
            const scrubbedBytes = text.length * 512;
            setChunks((prev) => [
              ...prev,
              {
                id: `mic-${Date.now()}-${i}`,
                atMs: Date.now(),
                timestamp: new Date().toISOString().slice(11, 19),
                speaker: "Live Mic",
                lang: mode === "hospital" ? "DE/EN" : "EN",
                text,
                updates: extracted,
                scrubbedBytes,
              },
            ]);
            setPurgedBytes((prev) => prev + scrubbedBytes);
            setEntities((prev) => ({ ...prev, ...extracted }));
          } else {
            interim += `${text} `;
          }
        }
        setInterimText(interim.trim());
      };
      rec.onerror = (ev) => {
        setMicError(`Microphone capture failed (${ev.error}). Switch to Simulate Call Stream anytime.`);
        stopMic();
      };
      rec.onend = () => {
        seenMicIndicesRef.current.clear();
        setMicActive(false);
        setInterimText("");
      };
      seenMicIndicesRef.current.clear();
      recognitionRef.current = rec;
      rec.start();
      setMicActive(true);
    } catch {
      setMicError("Unable to start live microphone recognition. Use Simulate Call Stream instead.");
      stopMic();
    }
  }, [clearTimers, micActive, mode, stopMic]);

  const toggleLockField = (key: EntityKey) => {
    if (!entities[key]) return;
    setLocked((prev) => ({ ...prev, [key]: prev[key] ? undefined : new Date().toISOString() }));
  };

  const lockAllExtracted = () => {
    const now = new Date().toISOString();
    setLocked((prev) => {
      const next = { ...prev };
      (Object.keys(entities) as EntityKey[]).forEach((k) => {
        if (entities[k]) next[k] = next[k] || now;
      });
      return next;
    });
  };

  const complianceJson = React.useMemo(
    () => JSON.stringify(buildComplianceEnvelope({ mode, entities, locked, purgedBytes, digest }), null, 2),
    [mode, entities, locked, purgedBytes, digest]
  );

  React.useEffect(() => {
    let active = true;
    computeSha256Hex(JSON.stringify({ mode, entities, locked, purgedBytes }))
      .then((hex) => {
        if (active && hex) setDigest(hex);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [mode, entities, locked, purgedBytes]);

  const handleCopyJson = async () => {
    await copyTextWithFallback(complianceJson);
    setCopiedJson(true);
    window.setTimeout(() => setCopiedJson(false), 1800);
  };

  const handleDownloadJson = () => {
    downloadJsonFile(`sovereign-audit-${mode}.json`, complianceJson);
  };

  const isLive = streamState === "streaming" || micActive;

  return (
    <div className="min-h-screen bg-[#0a0e13] text-slate-100 px-4 py-6 sm:px-8 sm:py-10">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        <AuditHeader mode={mode} cadenceMs={cadenceMs} onSelectMode={resetAll} />

        <section className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={toggleStream}
            className="min-h-[44px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            {streamState === "streaming" ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>
              {streamState === "streaming"
                ? "Pause Stream"
                : streamState === "paused"
                  ? "Resume Stream"
                  : streamState === "complete"
                    ? "Replay Call Stream"
                    : "Simulate Call Stream"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleLiveMic}
            className={`min-h-[44px] px-4 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              micActive
                ? "bg-sky-500/20 border-sky-400 text-sky-200"
                : "bg-[#111720] border-slate-700 text-slate-200 hover:border-slate-500"
            }`}
          >
            {micActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{micActive ? "Stop Live Mic" : "Live Mic (Web Speech)"}</span>
          </button>

          <button
            type="button"
            onClick={() => resetAll()}
            className="min-h-[44px] px-4 rounded-lg bg-[#111720] border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        </section>

        {micError && (
          <div role="alert" className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-4 py-3 text-sm text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>{micError}</span>
            <button
              type="button"
              onClick={startSimulatedStream}
              className="min-h-[36px] px-3 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-100 text-xs font-medium cursor-pointer"
            >
              Run Simulated Stream
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <StreamBufferPanel
            isLive={isLive}
            streamState={streamState}
            modeLabel={modeConfig.tabLabel}
            bars={bars}
            purgedBytes={purgedBytes}
            chunks={chunks}
            interimText={interimText}
          />
          <EntityCompliancePanel
            mode={mode}
            standard={modeConfig.standard}
            entities={entities}
            locked={locked}
            digest={digest}
            complianceJson={complianceJson}
            copiedJson={copiedJson}
            onToggleLock={toggleLockField}
            onLockAll={lockAllExtracted}
            onCopyJson={handleCopyJson}
            onDownloadJson={handleDownloadJson}
          />
        </div>
      </div>
    </div>
  );
}
