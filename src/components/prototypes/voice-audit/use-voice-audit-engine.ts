"use client";

import * as React from "react";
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

export function useVoiceAuditEngine() {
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
  const [digest, setDigest] = React.useState("0x000000000000");
  const [copiedJson, setCopiedJson] = React.useState(false);

  const timersRef = React.useRef<number[]>([]);
  const recognitionRef = React.useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  const seenMicIndicesRef = React.useRef<Set<number>>(new Set());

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
      setCopiedJson(false);
    },
    [clearTimers, stopMic]
  );

  React.useEffect(() => () => {
    clearTimers();
    stopMic();
  }, [clearTimers, stopMic]);

  const isLive = streamState === "streaming" || micActive;

  React.useEffect(() => {
    if (!isLive) return;
    let lastTick = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.round(now - lastTick);
      lastTick = now;
      if (delta >= 28 && delta <= 55) setCadenceMs(delta);
    }, 39);
    return () => window.clearInterval(id);
  }, [isLive]);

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
      setMicError("Web Speech API unavailable here, switch to Simulate Stream");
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
        setMicError(`Microphone blocked (${ev.error}), use Simulate Stream`);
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
      setMicError("Could not open microphone, use Simulate Stream");
      stopMic();
    }
  }, [clearTimers, micActive, mode, stopMic]);

  const toggleLockField = React.useCallback(
    (key: EntityKey) => {
      if (!entities[key]) return;
      setLocked((prev) => ({ ...prev, [key]: prev[key] ? undefined : new Date().toISOString() }));
    },
    [entities]
  );

  const lockAllExtracted = React.useCallback(() => {
    const now = new Date().toISOString();
    setLocked((prev) => {
      const next = { ...prev };
      (Object.keys(entities) as EntityKey[]).forEach((k) => {
        if (entities[k]) next[k] = next[k] || now;
      });
      return next;
    });
  }, [entities]);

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

  const handleCopyJson = React.useCallback(async () => {
    await copyTextWithFallback(complianceJson);
    setCopiedJson(true);
    window.setTimeout(() => setCopiedJson(false), 1800);
  }, [complianceJson]);

  const handleDownloadJson = React.useCallback(() => {
    downloadJsonFile(`sovereign-audit-${mode}.json`, complianceJson);
  }, [complianceJson, mode]);

  return {
    mode,
    modeConfig: AUDIT_MODES[mode],
    streamState,
    isLive,
    micActive,
    micError,
    chunks,
    interimText,
    entities,
    locked,
    purgedBytes,
    cadenceMs,
    digest,
    complianceJson,
    copiedJson,
    resetAll,
    startSimulatedStream,
    toggleStream,
    toggleLiveMic,
    toggleLockField,
    lockAllExtracted,
    handleCopyJson,
    handleDownloadJson,
  };
}
