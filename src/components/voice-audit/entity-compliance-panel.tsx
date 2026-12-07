"use client";

import * as React from "react";
import { Check, Copy, Download, Lock } from "lucide-react";
import { AuditMode, ENTITY_SCHEMA, EntityKey } from "@/lib/voice-audit-data";

interface EntityCompliancePanelProps {
  mode: AuditMode;
  standard: "FHIR R4" | "ISO 20022";
  entities: Partial<Record<EntityKey, string>>;
  locked: Partial<Record<EntityKey, string>>;
  digest: string;
  complianceJson: string;
  copiedJson: boolean;
  onToggleLock: (key: EntityKey) => void;
  onLockAll: () => void;
  onCopyJson: () => void;
  onDownloadJson: () => void;
}

export function EntityCompliancePanel({
  mode,
  standard,
  entities,
  locked,
  digest,
  complianceJson,
  copiedJson,
  onToggleLock,
  onLockAll,
  onCopyJson,
  onDownloadJson,
}: EntityCompliancePanelProps) {
  const extractedCount = Object.values(entities).filter(Boolean).length;
  const lockedCount = Object.values(locked).filter(Boolean).length;

  return (
    <section className="lg:col-span-6 flex flex-col gap-4 rounded-xl bg-[#111720] border border-slate-800 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <h2 className="text-lg font-semibold text-white">Verifiable Entity Canvas</h2>
          <span className="text-xs text-slate-400">
            {lockedCount} of {extractedCount} extracted fields locked ({standard})
          </span>
        </div>
        {extractedCount > 0 && (
          <button
            type="button"
            onClick={onLockAll}
            className="min-h-[44px] px-3.5 rounded-lg bg-[#0a0e13] border border-emerald-500/50 hover:border-emerald-400 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Verify and Lock All</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        {ENTITY_SCHEMA.map((field) => {
          const value = entities[field.key];
          const isLocked = Boolean(locked[field.key]);
          const isPrimary = field.applicableModes.includes(mode);

          return (
            <div
              key={field.key}
              className={`rounded-lg border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isLocked
                  ? "bg-emerald-950/20 border-emerald-500/50"
                  : value
                    ? "bg-[#0a0e13] border-slate-700"
                    : "bg-[#0a0e13]/60 border-slate-800/80"
              }`}
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{field.label}</span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {isLocked ? "Locked" : value ? "Extracted" : isPrimary ? "Awaiting" : "Standby"}
                  </span>
                </div>
                <p className="text-sm text-slate-200 break-words">
                  {value || (isPrimary ? "Waiting for call segment..." : "Not requested in this domain")}
                </p>
                <span className="text-[11px] font-mono text-slate-400">{field.schemaPath[mode]}</span>
              </div>

              <button
                type="button"
                disabled={!value}
                onClick={() => onToggleLock(field.key)}
                className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 border transition-colors ${
                  !value
                    ? "bg-slate-900/50 border-slate-800 text-slate-500 cursor-not-allowed"
                    : isLocked
                      ? "bg-emerald-600 border-emerald-500 text-white cursor-pointer"
                      : "bg-[#161f2b] border-slate-600 hover:border-emerald-400 text-slate-100 cursor-pointer"
                }`}
              >
                {isLocked ? <Check className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{isLocked ? "Locked" : "Verify and Lock"}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg bg-[#0a0e13] border border-slate-800 p-3 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-white">
              Exportable {standard} Compliance JSON
            </span>
            <span className="text-[11px] font-mono text-slate-400">SHA-256: {digest}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCopyJson}
              className="min-h-[44px] px-3 rounded-lg bg-[#111720] border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedJson ? "Copied" : "Copy JSON"}</span>
            </button>
            <button
              type="button"
              onClick={onDownloadJson}
              className="min-h-[44px] px-3 rounded-lg bg-[#111720] border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>
        <pre className="text-xs font-mono text-slate-300 overflow-x-auto max-h-56 leading-relaxed">
          {complianceJson}
        </pre>
      </div>
    </section>
  );
}
