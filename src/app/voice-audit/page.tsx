import type { Metadata } from "next";
import { VoiceAuditCanvas } from "@/components/voice-audit/voice-audit-canvas";

export const metadata: Metadata = {
  title: "Sovereign Call Audit Canvas | Alim Khalelov",
  description:
    "Interactive Ring 1 prototype for sovereign on-prem EU healthcare and BFSI voice auditing with zero audio retention and verifiable FHIR R4 and ISO 20022 entity locking.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function VoiceAuditPage() {
  return <VoiceAuditCanvas />;
}
