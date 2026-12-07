import type { Metadata } from "next";
import { VoiceAuditPrototypeHarness } from "@/components/prototypes/voice-audit/prototype-harness";

export const metadata: Metadata = {
  title: "Voice Audit Prototypes | Alim Khalelov",
  description: "Interactive prototype exploration for Sovereign Call Audit Canvas",
  robots: {
    index: false,
    follow: false,
  },
};

export default function VoiceAuditPrototypesPage() {
  return <VoiceAuditPrototypeHarness />;
}
