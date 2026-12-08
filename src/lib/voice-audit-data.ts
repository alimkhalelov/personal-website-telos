export type AuditMode = "hospital" | "sepa";
export type DialogueLanguage = "de" | "en";

export type EntityKey = "consent" | "medication" | "iban" | "amount" | "bookingSlot";

export interface TranscriptChunk {
  id: string;
  atMs: number;
  timestamp: string;
  speaker: string;
  lang: string;
  text: string;
  updates: Partial<Record<EntityKey, string>>;
  scrubbedBytes: number;
  audioUrl?: string;
  durationMs?: number;
}

export interface EntityFieldMeta {
  key: EntityKey;
  label: string;
  applicableModes: AuditMode[];
  schemaPath: Record<AuditMode, string>;
}

export interface AuditModeConfig {
  id: AuditMode;
  tabLabel: string;
  title: string;
  standard: "FHIR R4" | "ISO 20022";
  nodeRegion: string;
  chunks: TranscriptChunk[];
  chunksByLang: Record<DialogueLanguage, TranscriptChunk[]>;
}

export const ENTITY_SCHEMA: EntityFieldMeta[] = [
  {
    key: "consent",
    label: "Consent",
    applicableModes: ["hospital", "sepa"],
    schemaPath: {
      hospital: "Consent.status + policyRule (GDPR Art. 9)",
      sepa: "SplmtryData.Envlp.VoiceConsent (PSD2 SCA)",
    },
  },
  {
    key: "medication",
    label: "Medication and Dosage",
    applicableModes: ["hospital"],
    schemaPath: {
      hospital: "MedicationStatement.dosage[0].text",
      sepa: "N/A (Clinical domain only)",
    },
  },
  {
    key: "iban",
    label: "IBAN",
    applicableModes: ["sepa"],
    schemaPath: {
      hospital: "N/A (Treasury domain only)",
      sepa: "CdtTrfTxInf.CdtrAcct.Id.IBAN",
    },
  },
  {
    key: "amount",
    label: "Amount",
    applicableModes: ["sepa"],
    schemaPath: {
      hospital: "N/A (Treasury domain only)",
      sepa: "CdtTrfTxInf.Amt.InstdAmt",
    },
  },
  {
    key: "bookingSlot",
    label: "Booking Slot",
    applicableModes: ["hospital", "sepa"],
    schemaPath: {
      hospital: "Appointment.start (CET)",
      sepa: "PmtInf.ReqdExctnDt (T+0 Window)",
    },
  },
];

const HOSPITAL_DE_CHUNKS: TranscriptChunk[] = [
  {
    id: "h-de-1",
    atMs: 450,
    timestamp: "00:01.2",
    speaker: "Intake Agent",
    lang: "DE",
    text: "Guten Tag, Klinikaufnahme. Darf ich Ihre Angaben direkt als strukturiertes Protokoll erfassen? Audio wird nicht gespeichert.",
    updates: {},
    scrubbedBytes: 18432,
    audioUrl: "/projects/voice-audit/audio/de/h-1.mp3",
    durationMs: 8557,
  },
  {
    id: "h-de-2",
    atMs: 1450,
    timestamp: "00:04.8",
    speaker: "Patient",
    lang: "DE",
    text: "Ja, einverstanden. Ich stimme der strukturierten Aufnahme ausdrücklich zu.",
    updates: {
      consent: "Mündliche Einwilligung nach DSGVO Art. 9",
    },
    scrubbedBytes: 22144,
    audioUrl: "/projects/voice-audit/audio/de/h-2.mp3",
    durationMs: 5038,
  },
  {
    id: "h-de-3",
    atMs: 2550,
    timestamp: "00:08.5",
    speaker: "Patient",
    lang: "DE",
    text: "Ich nehme täglich Metformin 500mg zweimal pro Tag und Lisinopril 10mg am Morgen.",
    updates: {
      medication: "Metformin 500mg BID, Lisinopril 10mg QD",
    },
    scrubbedBytes: 26880,
    audioUrl: "/projects/voice-audit/audio/de/h-3.mp3",
    durationMs: 7024,
  },
  {
    id: "h-de-4",
    atMs: 3650,
    timestamp: "00:12.3",
    speaker: "Intake Agent",
    lang: "DE",
    text: "Bestätigt. Aufnahme Kardiologie Station B für 2026-12-09 um 09:30 Uhr gebucht. Audiodaten gelöscht.",
    updates: {
      bookingSlot: "2026-12-09 09:30 CET (Kardiologie Station B)",
    },
    scrubbedBytes: 24576,
    audioUrl: "/projects/voice-audit/audio/de/h-4.mp3",
    durationMs: 8711,
  },
];

const HOSPITAL_EN_CHUNKS: TranscriptChunk[] = [
  {
    id: "h-en-1",
    atMs: 450,
    timestamp: "00:01.2",
    speaker: "Intake Agent",
    lang: "EN",
    text: "Good morning, clinical intake desk. May I capture your intake as a structured record with zero audio stored?",
    updates: {},
    scrubbedBytes: 18432,
    audioUrl: "/projects/voice-audit/audio/en/h-1.mp3",
    durationMs: 7557,
  },
  {
    id: "h-en-2",
    atMs: 1450,
    timestamp: "00:04.8",
    speaker: "Patient",
    lang: "EN",
    text: "Yes, agreed. Verbal consent confirmed for structured clinical intake.",
    updates: {
      consent: "Verbal GDPR Art. 9 Consent Recorded",
    },
    scrubbedBytes: 22144,
    audioUrl: "/projects/voice-audit/audio/en/h-2.mp3",
    durationMs: 5346,
  },
  {
    id: "h-en-3",
    atMs: 2550,
    timestamp: "00:08.5",
    speaker: "Patient",
    lang: "EN",
    text: "I take Metformin 500mg twice daily and Lisinopril 10mg every morning.",
    updates: {
      medication: "Metformin 500mg BID, Lisinopril 10mg QD",
    },
    scrubbedBytes: 26880,
    audioUrl: "/projects/voice-audit/audio/en/h-3.mp3",
    durationMs: 6026,
  },
  {
    id: "h-en-4",
    atMs: 3650,
    timestamp: "00:12.3",
    speaker: "Intake Agent",
    lang: "EN",
    text: "Confirmed. Cardiology Ward B intake booked for 2026-12-09 at 09:30 CET. Raw audio purged.",
    updates: {
      bookingSlot: "2026-12-09 09:30 CET (Cardiology Ward B)",
    },
    scrubbedBytes: 24576,
    audioUrl: "/projects/voice-audit/audio/en/h-4.mp3",
    durationMs: 8559,
  },
];

const SEPA_DE_CHUNKS: TranscriptChunk[] = [
  {
    id: "s-de-1",
    atMs: 450,
    timestamp: "00:01.1",
    speaker: "Treasury Desk",
    lang: "DE",
    text: "Frankfurt Wire Desk. Bitte bestätigen Sie die Freigabe für diese SEPA-Überweisung. Sprachdaten werden sofort gelöscht.",
    updates: {},
    scrubbedBytes: 17920,
    audioUrl: "/projects/voice-audit/audio/de/s-1.mp3",
    durationMs: 7665,
  },
  {
    id: "s-de-2",
    atMs: 1450,
    timestamp: "00:04.5",
    speaker: "Client",
    lang: "DE",
    text: "Bestätigt. Ich gebe diese SEPA-Überweisung nach PSD2-Authentifizierung frei.",
    updates: {
      consent: "PSD2-Sprachfreigabe bestätigt",
    },
    scrubbedBytes: 21504,
    audioUrl: "/projects/voice-audit/audio/de/s-2.mp3",
    durationMs: 5921,
  },
  {
    id: "s-de-3",
    atMs: 2550,
    timestamp: "00:08.2",
    speaker: "Client",
    lang: "DE",
    text: "Empfänger-IBAN ist DE89 3704 0044 0532 0130 00 über EUR 48,500.00.",
    updates: {
      iban: "DE89 3704 0044 0532 0130 00",
      amount: "EUR 48,500.00",
    },
    scrubbedBytes: 25600,
    audioUrl: "/projects/voice-audit/audio/de/s-3.mp3",
    durationMs: 14038,
  },
  {
    id: "s-de-4",
    atMs: 3650,
    timestamp: "00:11.9",
    speaker: "Treasury Desk",
    lang: "DE",
    text: "Abwicklung für 2026-12-07 14:15 CET Clearing-Fenster gesperrt. Rohaudio verworfen.",
    updates: {
      bookingSlot: "2026-12-07 14:15 CET (SEPA T+0 Clearing)",
    },
    scrubbedBytes: 23040,
    audioUrl: "/projects/voice-audit/audio/de/s-4.mp3",
    durationMs: 7351,
  },
];

const SEPA_EN_CHUNKS: TranscriptChunk[] = [
  {
    id: "s-en-1",
    atMs: 450,
    timestamp: "00:01.1",
    speaker: "Treasury Desk",
    lang: "EN",
    text: "Frankfurt Wire Desk. Please state authorization for high-value SEPA settlement. Zero voice audio is retained.",
    updates: {},
    scrubbedBytes: 17920,
    audioUrl: "/projects/voice-audit/audio/en/s-1.mp3",
    durationMs: 8368,
  },
  {
    id: "s-en-2",
    atMs: 1450,
    timestamp: "00:04.5",
    speaker: "Client",
    lang: "EN",
    text: "Confirmed. I authorize this SEPA wire transfer under PSD2 strong customer authentication.",
    updates: {
      consent: "PSD2 SCA Voice Authorization Confirmed",
    },
    scrubbedBytes: 21504,
    audioUrl: "/projects/voice-audit/audio/en/s-2.mp3",
    durationMs: 7059,
  },
  {
    id: "s-en-3",
    atMs: 2550,
    timestamp: "00:08.2",
    speaker: "Client",
    lang: "EN",
    text: "Beneficiary IBAN is DE89 3704 0044 0532 0130 00 for EUR 48,500.00.",
    updates: {
      iban: "DE89 3704 0044 0532 0130 00",
      amount: "EUR 48,500.00",
    },
    scrubbedBytes: 25600,
    audioUrl: "/projects/voice-audit/audio/en/s-3.mp3",
    durationMs: 13993,
  },
  {
    id: "s-en-4",
    atMs: 3650,
    timestamp: "00:11.9",
    speaker: "Treasury Desk",
    lang: "EN",
    text: "Settlement window locked for 2026-12-07 14:15 CET T+0 clearing batch. Raw audio frame discarded.",
    updates: {
      bookingSlot: "2026-12-07 14:15 CET (SEPA T+0 Batch)",
    },
    scrubbedBytes: 23040,
    audioUrl: "/projects/voice-audit/audio/en/s-4.mp3",
    durationMs: 9654,
  },
];

export const AUDIT_MODES: Record<AuditMode, AuditModeConfig> = {
  hospital: {
    id: "hospital",
    tabLabel: "Hospital Intake",
    title: "EU Clinical Intake and Medication Audit",
    standard: "FHIR R4",
    nodeRegion: "eu-central-frankfurt-onprem",
    chunks: HOSPITAL_EN_CHUNKS,
    chunksByLang: {
      de: HOSPITAL_DE_CHUNKS,
      en: HOSPITAL_EN_CHUNKS,
    },
  },
  sepa: {
    id: "sepa",
    tabLabel: "SEPA Wire Check (BFSI)",
    title: "PSD2 Voice Verification and SEPA Clearance",
    standard: "ISO 20022",
    nodeRegion: "eu-central-frankfurt-onprem",
    chunks: SEPA_EN_CHUNKS,
    chunksByLang: {
      de: SEPA_DE_CHUNKS,
      en: SEPA_EN_CHUNKS,
    },
  },
};

export function extractEntitiesFromSpeech(transcript: string): Partial<Record<EntityKey, string>> {
  const updates: Partial<Record<EntityKey, string>> = {};
  if (/\b(consent|agree|confirm|authorize|einverstanden|ja)\b/i.test(transcript)) {
    updates.consent = "Live Verbal Authorization Captured";
  }
  const medMatch = transcript.match(/\b([A-Za-z]{4,}\s+\d+\s?(?:mg|mcg|ml)(?:\s+(?:BID|QD|daily|twice))?)/i);
  if (medMatch) {
    updates.medication = medMatch[1];
  }
  const ibanMatch = transcript.match(/\b([A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}\s?[A-Z0-9]{0,4})\b/i);
  if (ibanMatch) {
    updates.iban = ibanMatch[1].toUpperCase();
  }
  const amountMatch = transcript.match(/(?:EUR|USD|\u20ac|\$)\s?[\d,]+(?:\.\d{1,2})?|\b[\d,]+\s?(?:euros?|EUR)\b/i);
  if (amountMatch) {
    updates.amount = amountMatch[0].trim();
  }
  const slotMatch = transcript.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2}\s?(?:CET|UTC|AM|PM)?|tomorrow\s+at\s+\d{1,2}(?::\d{2})?)/i);
  if (slotMatch) {
    updates.bookingSlot = slotMatch[0].trim();
  }
  return updates;
}

export function buildComplianceEnvelope(params: {
  mode: AuditMode;
  entities: Partial<Record<EntityKey, string>>;
  locked: Partial<Record<EntityKey, string>>;
  purgedBytes: number;
  digest: string;
}) {
  const { mode, entities, locked, purgedBytes, digest } = params;
  const lockedFields = Object.entries(locked)
    .filter(([, ts]) => Boolean(ts))
    .map(([key, verifiedAt]) => ({ key, verifiedAt }));

  const commonAudit = {
    sovereignNode: AUDIT_MODES[mode].nodeRegion,
    audioRetentionBytes: 0,
    rawAudioPurgedBytes: purgedBytes,
    schemaDigestSha256: digest || "pending-lock",
    verifiedFields: lockedFields,
  };

  if (mode === "hospital") {
    return {
      resourceType: "Bundle",
      type: "document",
      standard: "FHIR R4",
      audit: commonAudit,
      entry: [
        {
          resource: {
            resourceType: "Consent",
            status: entities.consent ? "active" : "proposed",
            category: [{ text: entities.consent || "pending" }],
            verifiedLock: Boolean(locked.consent),
          },
        },
        {
          resource: {
            resourceType: "MedicationStatement",
            status: entities.medication ? "recorded" : "unknown",
            dosage: [{ text: entities.medication || "pending" }],
            verifiedLock: Boolean(locked.medication),
          },
        },
        {
          resource: {
            resourceType: "Appointment",
            status: entities.bookingSlot ? "booked" : "proposed",
            description: entities.bookingSlot || "pending",
            verifiedLock: Boolean(locked.bookingSlot),
          },
        },
      ],
    };
  }

  return {
    schema: "urn:iso:std:iso:20022:tech:xsd:pain.001.001.09",
    standard: "ISO 20022",
    audit: commonAudit,
    CstmrCdtTrfInitn: {
      GrpHdr: {
        MsgId: "EU-SOBA-2026-001",
        NbOfTxs: "1",
        VoiceAuthorization: entities.consent || "pending",
        ConsentVerified: Boolean(locked.consent),
      },
      PmtInf: {
        ReqdExctnDt: entities.bookingSlot || "pending",
        BookingVerified: Boolean(locked.bookingSlot),
        CdtTrfTxInf: {
          CdtrAcct: {
            IBAN: entities.iban || "pending",
            IbanVerified: Boolean(locked.iban),
          },
          Amt: {
            InstdAmt: entities.amount || "pending",
            AmountVerified: Boolean(locked.amount),
          },
        },
      },
    },
  };
}

export async function computeSha256Hex(payload: string): Promise<string | null> {
  if (typeof crypto === "undefined" || !crypto.subtle) return null;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  const hex = Array.from(new Uint8Array(buf))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `0x${hex}`;
}

export async function copyTextWithFallback(text: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {}
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
}

export function downloadJsonFile(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

