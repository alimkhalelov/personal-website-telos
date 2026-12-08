"use client";

import * as React from "react";
import {
  AUDIT_MODES,
  AuditLang,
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

function resolveLangAtTime(chunk: TranscriptChunk, elapsedMs: number): AuditLang {
  if (chunk.langTimeline && chunk.langTimeline.length > 0) {
    for (const seg of chunk.langTimeline) {
      if (elapsedMs >= seg.startMs && elapsedMs <= seg.endMs) {
        return seg.lang;
      }
    }
    return chunk.langTimeline[chunk.langTimeline.length - 1].lang;
  }
  return chunk.lang.startsWith("DE") ? "DE" : "EN";
}

function scrubAudioBuffer(buffer: AudioBuffer | null) {
  if (!buffer) return;
  try {
    for (let ch = 0; ch < buffer.numberOfChannels; ch += 1) {
      buffer.getChannelData(ch).fill(0);
    }
  } catch {}
}

export function useVoiceAuditEngine() {
  const [mode, setMode] = React.useState<AuditMode>("hospital");
  const [streamState, setStreamState] = React.useState<"idle" | "streaming" | "paused" | "complete">("idle");
  const [micActive, setMicActive] = React.useState(false);
  const [micLang, setMicLang] = React.useState<AuditLang>("DE");
  const [micError, setMicError] = React.useState<string | null>(null);
  const [muted, setMuted] = React.useState(false);
  const [chunks, setChunks] = React.useState<TranscriptChunk[]>([]);
  const [interimText, setInterimText] = React.useState("");
  const [activeLang, setActiveLang] = React.useState<AuditLang | null>(null);
  const [activeChunkProgress, setActiveChunkProgress] = React.useState(1);
  const [entities, setEntities] = React.useState<Partial<Record<EntityKey, string>>>({});
  const [locked, setLocked] = React.useState<Partial<Record<EntityKey, string>>>({});
  const [purgedBytes, setPurgedBytes] = React.useState(0);
  const [cadenceMs, setCadenceMs] = React.useState(39);
  const [digest, setDigest] = React.useState("0x000000000000");
  const [copiedJson, setCopiedJson] = React.useState(false);

  const timersRef = React.useRef<number[]>([]);
  const tickIntervalRef = React.useRef<number | null>(null);
  const runIdRef = React.useRef(0);
  const recognitionRef = React.useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  const seenMicIndicesRef = React.useRef<Set<number>>(new Set());

  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const analyserNodeRef = React.useRef<AnalyserNode | null>(null);
  const gainNodeRef = React.useRef<GainNode | null>(null);
  const activeSourceRef = React.useRef<AudioBufferSourceNode | null>(null);
  const activeBufferRef = React.useRef<AudioBuffer | null>(null);
  const micStreamRef = React.useRef<MediaStream | null>(null);
  const micSourceRef = React.useRef<MediaStreamAudioSourceNode | null>(null);

  const pausedChunkIdxRef = React.useRef(0);
  const pausedOffsetMsRef = React.useRef(0);
  const currentChunkIdxRef = React.useRef(0);
  const currentElapsedMsRef = React.useRef(0);
  const modeRef = React.useRef<AuditMode>(mode);
  const mutedRef = React.useRef(muted);
  modeRef.current = mode;
  mutedRef.current = muted;

  const clearTimers = React.useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (tickIntervalRef.current !== null) {
      window.clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
  }, []);

  const ensureAudioGraph = React.useCallback((): {
    ctx: AudioContext;
    analyser: AnalyserNode;
    gain: GainNode;
  } | null => {
    if (typeof window === "undefined") return null;
    const AudioCtxCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxCtor) return null;

    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      const ctx = new AudioCtxCtor();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.72;
      const gain = ctx.createGain();
      gain.gain.value = mutedRef.current ? 0 : 1;
      analyser.connect(gain);
      gain.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserNodeRef.current = analyser;
      gainNodeRef.current = gain;
    }

    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = mutedRef.current ? 0 : 1;
    }

    return {
      ctx: audioCtxRef.current,
      analyser: analyserNodeRef.current!,
      gain: gainNodeRef.current!,
    };
  }, []);

  const stopActivePlayback = React.useCallback(() => {
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.onended = null;
        activeSourceRef.current.stop();
        activeSourceRef.current.disconnect();
      } catch {}
      activeSourceRef.current = null;
    }
    scrubAudioBuffer(activeBufferRef.current);
    activeBufferRef.current = null;
  }, []);

  const stopMic = React.useCallback(() => {
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {}
    }
    if (micSourceRef.current) {
      try {
        micSourceRef.current.disconnect();
      } catch {}
      micSourceRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (gainNodeRef.current && analyserNodeRef.current && audioCtxRef.current) {
      try {
        analyserNodeRef.current.connect(gainNodeRef.current);
      } catch {}
    }
    seenMicIndicesRef.current.clear();
    setMicActive(false);
    setInterimText("");
    setActiveLang(null);
  }, []);

  const resetAll = React.useCallback(
    (nextMode?: AuditMode) => {
      runIdRef.current += 1;
      clearTimers();
      stopActivePlayback();
      stopMic();
      const targetMode = nextMode || modeRef.current;
      if (nextMode) {
        setMode(nextMode);
        setMicLang(nextMode === "hospital" ? "DE" : "EN");
      }
      pausedChunkIdxRef.current = 0;
      pausedOffsetMsRef.current = 0;
      currentChunkIdxRef.current = 0;
      currentElapsedMsRef.current = 0;
      setStreamState("idle");
      setMicError(null);
      setChunks([]);
      setEntities({});
      setLocked({});
      setPurgedBytes(0);
      setCadenceMs(39);
      setCopiedJson(false);
      setActiveLang(null);
      setActiveChunkProgress(1);
      if (targetMode && !nextMode) {
        setMicLang(targetMode === "hospital" ? "DE" : "EN");
      }
    },
    [clearTimers, stopActivePlayback, stopMic]
  );

  React.useEffect(
    () => () => {
      runIdRef.current += 1;
      clearTimers();
      stopActivePlayback();
      stopMic();
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    },
    [clearTimers, stopActivePlayback, stopMic]
  );

  const toggleMute = React.useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      if (gainNodeRef.current) {
        gainNodeRef.current.gain.value = next ? 0 : 1;
      }
      return next;
    });
  }, []);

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

  const runChunkAt = React.useCallback(
    async (chunkIdx: number, offsetMs: number, runToken: number) => {
      if (runToken !== runIdRef.current) return;
      const preset = AUDIT_MODES[modeRef.current].chunks;
      const chunk = preset[chunkIdx];
      if (!chunk) {
        setStreamState("complete");
        setActiveLang(null);
        setActiveChunkProgress(1);
        return;
      }

      currentChunkIdxRef.current = chunkIdx;
      currentElapsedMsRef.current = offsetMs;

      if (offsetMs === 0) {
        setChunks((prev) => [...prev, chunk]);
        setActiveChunkProgress(0);
      }

      setActiveLang(resolveLangAtTime(chunk, offsetMs));

      const graph = ensureAudioGraph();
      let decodedBuffer: AudioBuffer | null = null;

      if (chunk.audioUrl && graph) {
        try {
          const resp = await fetch(chunk.audioUrl);
          if (resp.ok) {
            const rawArr = await resp.arrayBuffer();
            decodedBuffer = await graph.ctx.decodeAudioData(rawArr);
          }
        } catch {
          decodedBuffer = null;
        }
      }

      if (runToken !== runIdRef.current) {
        scrubAudioBuffer(decodedBuffer);
        return;
      }

      const durationMs = Math.max(
        500,
        chunk.durationMs || (decodedBuffer ? Math.round(decodedBuffer.duration * 1000) : 3200)
      );
      const remainingMs = Math.max(80, durationMs - offsetMs);
      const startedPerf = performance.now();
      let committedEntities = offsetMs >= durationMs * 0.58;
      let finishedChunk = false;

      const completeChunk = () => {
        if (finishedChunk || runToken !== runIdRef.current) return;
        finishedChunk = true;
        if (tickIntervalRef.current !== null) {
          window.clearInterval(tickIntervalRef.current);
          tickIntervalRef.current = null;
        }
        stopActivePlayback();
        scrubAudioBuffer(decodedBuffer);
        setActiveChunkProgress(1);
        const alreadyCommitted = committedEntities;
        if (!alreadyCommitted) {
          committedEntities = true;
          setEntities((prev) => ({ ...prev, ...chunk.updates }));
        }
        setPurgedBytes((prev) =>
          prev + (offsetMs === 0 || !alreadyCommitted ? chunk.scrubbedBytes : Math.round(chunk.scrubbedBytes * 0.45))
        );

        if (chunkIdx + 1 < preset.length) {
          setActiveLang(null);
          const nextTimer = window.setTimeout(() => {
            runChunkAt(chunkIdx + 1, 0, runToken);
          }, 260);
          timersRef.current.push(nextTimer);
        } else {
          setActiveLang(null);
          setStreamState("complete");
        }
      };

      if (decodedBuffer && graph) {
        try {
          if (graph.ctx.state === "suspended") {
            await graph.ctx.resume().catch(() => {});
          }
          // Ensure playback routes through destination when streaming MP3s
          try {
            graph.analyser.connect(graph.gain);
          } catch {}
          const source = graph.ctx.createBufferSource();
          source.buffer = decodedBuffer;
          source.connect(graph.analyser);
          activeBufferRef.current = decodedBuffer;
          activeSourceRef.current = source;
          source.onended = () => {
            completeChunk();
          };
          source.start(0, Math.max(0, offsetMs / 1000));
        } catch {
          scrubAudioBuffer(decodedBuffer);
          decodedBuffer = null;
        }
      }

      tickIntervalRef.current = window.setInterval(() => {
        if (runToken !== runIdRef.current) return;
        const elapsed = offsetMs + (performance.now() - startedPerf);
        currentElapsedMsRef.current = elapsed;
        const progress = Math.min(1, elapsed / durationMs);
        setActiveChunkProgress(progress);
        setActiveLang(resolveLangAtTime(chunk, elapsed));

        if (!committedEntities && elapsed >= durationMs * 0.58) {
          committedEntities = true;
          setEntities((prev) => ({ ...prev, ...chunk.updates }));
        }
      }, 39);

      const fallbackEndTimer = window.setTimeout(() => {
        completeChunk();
      }, remainingMs + 180);
      timersRef.current.push(fallbackEndTimer);
    },
    [ensureAudioGraph, stopActivePlayback]
  );

  const startSimulatedStream = React.useCallback(() => {
    stopMic();
    setMicError(null);
    clearTimers();
    stopActivePlayback();
    ensureAudioGraph();

    const token = ++runIdRef.current;
    const isResuming = streamState === "paused" && chunks.length > 0;
    const startIdx = isResuming ? pausedChunkIdxRef.current : 0;
    const startOffset = isResuming ? pausedOffsetMsRef.current : 0;

    if (!isResuming) {
      pausedChunkIdxRef.current = 0;
      pausedOffsetMsRef.current = 0;
      setChunks([]);
      setEntities({});
      setLocked({});
      setPurgedBytes(0);
    }

    setStreamState("streaming");
    runChunkAt(startIdx, startOffset, token);
  }, [chunks.length, clearTimers, ensureAudioGraph, runChunkAt, stopActivePlayback, stopMic, streamState]);

  const toggleStream = React.useCallback(() => {
    if (streamState === "streaming") {
      runIdRef.current += 1;
      pausedChunkIdxRef.current = currentChunkIdxRef.current;
      pausedOffsetMsRef.current = currentElapsedMsRef.current;
      clearTimers();
      stopActivePlayback();
      setActiveLang(null);
      setStreamState("paused");
      return;
    }
    startSimulatedStream();
  }, [clearTimers, startSimulatedStream, stopActivePlayback, streamState]);

  const startLiveMicSession = React.useCallback(
    async (targetLang: AuditLang) => {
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
        const graph = ensureAudioGraph();
        if (navigator.mediaDevices?.getUserMedia && graph) {
          const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          micStreamRef.current = mediaStream;
          // Disconnect gain from analyser so microphone does not echo back to speakers
          try {
            graph.analyser.disconnect(graph.gain);
          } catch {}
          const micSource = graph.ctx.createMediaStreamSource(mediaStream);
          micSource.connect(graph.analyser);
          micSourceRef.current = micSource;
        }
      } catch {
        // Proceed with Web Speech if audio device permission differs
      }

      try {
        const rec = new SpeechRec();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = targetLang === "DE" ? "de-DE" : "en-US";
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
                  lang: targetLang,
                  text,
                  updates: extracted,
                  scrubbedBytes,
                },
              ]);
              setActiveChunkProgress(1);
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
          setActiveLang(null);
        };
        seenMicIndicesRef.current.clear();
        recognitionRef.current = rec;
        rec.start();
        setMicActive(true);
        setActiveLang(targetLang);
      } catch {
        setMicError("Could not open microphone, use Simulate Stream");
        stopMic();
      }
    },
    [ensureAudioGraph, stopMic]
  );

  const toggleLiveMic = React.useCallback(() => {
    if (micActive) {
      stopMic();
      return;
    }
    runIdRef.current += 1;
    clearTimers();
    stopActivePlayback();
    setStreamState("idle");
    setMicError(null);
    startLiveMicSession(micLang);
  }, [clearTimers, micActive, micLang, startLiveMicSession, stopActivePlayback, stopMic]);

  const switchMicLang = React.useCallback(
    (nextLang: AuditLang) => {
      setMicLang(nextLang);
      if (micActive) {
        stopMic();
        window.setTimeout(() => {
          startLiveMicSession(nextLang);
        }, 60);
      }
    },
    [micActive, startLiveMicSession, stopMic]
  );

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
    micLang,
    micError,
    muted,
    chunks,
    interimText,
    activeLang,
    activeChunkProgress,
    analyserNodeRef,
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
    switchMicLang,
    toggleMute,
    toggleLockField,
    lockAllExtracted,
    handleCopyJson,
    handleDownloadJson,
  };
}
