"use client";

import Link from "next/link";
import { AUDIT_MODES, AuditMode } from "@/lib/voice-audit-data";

interface AuditHeaderProps {
  mode: AuditMode;
  cadenceMs: number;
  onSelectMode: (mode: AuditMode) => void;
}

export function AuditHeader({ mode, cadenceMs, onSelectMode }: AuditHeaderProps) {
  const modeConfig = AUDIT_MODES[mode];

  return (
    <header className="flex flex-col gap-4 pr-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <Link href="/" className="text-slate-300 hover:text-white underline-offset-4 hover:underline">
            Portfolio
          </Link>
          <span className="text-slate-600">/</span>
          <Link href="/projects/voice-audit" className="text-slate-300 hover:text-white underline-offset-4 hover:underline">
            Architecture Specs
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300">
          <span className="px-2.5 py-1 rounded-md bg-[#111720] border border-slate-800">On-Prem EU Node</span>
          <span className="px-2.5 py-1 rounded-md bg-[#111720] border border-slate-800 text-emerald-300">
            Zero Audio Retention: Active
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#111720] border border-slate-800">
            Chunk Cadence: ~{cadenceMs}ms
          </span>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Sovereign Call Audit Canvas
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            {modeConfig.title}. Real-time entity extraction with immediate raw audio buffer wipe and verifiable {modeConfig.standard} output.
          </p>
        </div>

        <div role="tablist" aria-label="Audit Domain Mode" className="flex flex-wrap gap-2">
          {(["hospital", "sepa"] as AuditMode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => onSelectMode(m)}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-medium border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                mode === m
                  ? "bg-emerald-500/15 border-emerald-500 text-emerald-200"
                  : "bg-[#111720] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
              }`}
            >
              {AUDIT_MODES[m].tabLabel}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
