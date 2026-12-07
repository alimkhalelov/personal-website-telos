"use client";

import * as React from "react";
import "./picker.css";
import { VariantClinicalPaper } from "@/components/prototypes/voice-audit/variant-clinical-paper";
import { VariantSovereignStrip } from "@/components/prototypes/voice-audit/variant-sovereign-strip";
import { VariantSplitGate } from "@/components/prototypes/voice-audit/variant-split-gate";

const VARIANTS = [
  { id: "clinical-paper", name: "Clinical Paper", Component: VariantClinicalPaper },
  { id: "sovereign-strip", name: "Sovereign Strip", Component: VariantSovereignStrip },
  { id: "split-gate", name: "Split Gate", Component: VariantSplitGate },
];

export function VoiceAuditPrototypeHarness() {
  const [current, setCurrent] = React.useState(0);
  const [mountKey, setMountKey] = React.useState(0);
  const [ready, setReady] = React.useState(false);

  const pickerRef = React.useRef<HTMLElement>(null);
  const highlightRef = React.useRef<HTMLSpanElement>(null);
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const moveHighlight = React.useCallback((index: number) => {
    const el = itemRefs.current[index];
    const highlight = highlightRef.current;
    if (!el || !highlight) return;
    highlight.style.width = `${el.offsetWidth}px`;
    highlight.style.transform = `translateX(${el.offsetLeft}px)`;
  }, []);

  const selectVariant = React.useCallback(
    (index: number) => {
      if (index < 0 || index >= VARIANTS.length) return;
      setCurrent(index);
      setMountKey((k) => k + 1);
      const url = new URL(window.location.href);
      url.searchParams.set("v", String(index + 1));
      window.history.replaceState(null, "", url);
    },
    []
  );

  const replayVariant = React.useCallback(() => {
    setMountKey((k) => k + 1);
  }, []);

  React.useEffect(() => {
    const param = parseInt(new URLSearchParams(window.location.search).get("v") || "1", 10);
    const initial = Number.isFinite(param) && param >= 1 && param <= VARIANTS.length ? param - 1 : 0;
    setCurrent(initial);
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      moveHighlight(initial);
      raf2 = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [moveHighlight]);

  React.useLayoutEffect(() => {
    moveHighlight(current);
  }, [current, moveHighlight]);

  React.useEffect(() => {
    const onResize = () => moveHighlight(current);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [current, moveHighlight]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= VARIANTS.length) selectVariant(num - 1);
      else if (e.key === "ArrowRight") selectVariant((current + 1) % VARIANTS.length);
      else if (e.key === "ArrowLeft") selectVariant((current - 1 + VARIANTS.length) % VARIANTS.length);
      else if (e.key === "r" || e.key === "R") replayVariant();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [current, selectVariant, replayVariant]);

  const ActiveComponent = VARIANTS[current].Component;

  return (
    <>
      <div key={`${current}-${mountKey}`}>
        <ActiveComponent />
      </div>

      <nav
        ref={pickerRef}
        className="proto-picker"
        aria-label="Prototype variants"
        data-ready={ready ? "" : undefined}
      >
        <span ref={highlightRef} className="proto-picker-highlight" aria-hidden="true" />
        {VARIANTS.map((variant, idx) => (
          <button
            key={variant.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            className="proto-picker-item"
            data-active={current === idx ? "" : undefined}
            aria-current={current === idx ? "true" : undefined}
            onClick={() => selectVariant(idx)}
          >
            {variant.name}
          </button>
        ))}
        <span className="proto-picker-divider" aria-hidden="true" />
        <button
          type="button"
          className="proto-picker-item proto-picker-replay"
          aria-label="Replay animation (R)"
          onClick={replayVariant}
        >
          ↻
        </button>
      </nav>
    </>
  );
}
