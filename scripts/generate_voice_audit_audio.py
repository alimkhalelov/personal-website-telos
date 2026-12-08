import json
import subprocess
from pathlib import Path
from gtts import gTTS

OUT_DIR = Path("public/projects/voice-audit/audio")
TMP_DIR = Path("public/projects/voice-audit/audio/_tmp")
FFMPEG = "ffmpeg"
FFPROBE = "ffprobe"

CLIPS = {
    "de": {
        "h-1": {"lang": "de", "tld": "de", "pitch": 1.02, "tempo": 1.08, "spoken": "Guten Tag, Klinikaufnahme. Darf ich Ihre Angaben direkt als strukturiertes Protokoll erfassen? Audio wird nicht gespeichert."},
        "h-2": {"lang": "de", "tld": "de", "pitch": 0.86, "tempo": 1.24, "spoken": "Ja, einverstanden. Ich stimme der strukturierten Aufnahme ausdrücklich zu."},
        "h-3": {"lang": "de", "tld": "de", "pitch": 0.86, "tempo": 1.24, "spoken": "Ich nehme täglich Metformin 500 Milligramm zweimal pro Tag und Lisinopril 10 Milligramm am Morgen."},
        "h-4": {"lang": "de", "tld": "de", "pitch": 1.02, "tempo": 1.08, "spoken": "Bestätigt. Aufnahme Kardiologie Station B für den 9. Dezember um 09:30 Uhr gebucht. Audiodaten gelöscht."},
        "s-1": {"lang": "de", "tld": "de", "pitch": 1.02, "tempo": 1.08, "spoken": "Frankfurt Wire Desk. Bitte bestätigen Sie die Freigabe für diese SEPA-Überweisung. Sprachdaten werden sofort gelöscht."},
        "s-2": {"lang": "de", "tld": "de", "pitch": 0.86, "tempo": 1.24, "spoken": "Bestätigt. Ich gebe diese SEPA-Überweisung nach PSD2-Authentifizierung frei."},
        "s-3": {"lang": "de", "tld": "de", "pitch": 0.86, "tempo": 1.24, "spoken": "Empfänger-IBAN ist D E 89, 3704, 0044, 0532, 0130, 00 über achtundvierzigtausendfünfhundert Euro."},
        "s-4": {"lang": "de", "tld": "de", "pitch": 1.02, "tempo": 1.08, "spoken": "Abwicklung für 14:15 CET Clearing-Fenster gesperrt. Rohaudio sofort verworfen."},
    },
    "en": {
        "h-1": {"lang": "en", "tld": "co.uk", "pitch": 1.02, "tempo": 1.08, "spoken": "Good morning, clinical intake desk. May I capture your intake as a structured record with zero audio stored?"},
        "h-2": {"lang": "en", "tld": "com", "pitch": 0.86, "tempo": 1.24, "spoken": "Yes, agreed. Verbal consent confirmed for structured clinical intake."},
        "h-3": {"lang": "en", "tld": "com", "pitch": 0.86, "tempo": 1.24, "spoken": "I take Metformin 500 milligrams twice daily and Lisinopril 10 milligrams every morning."},
        "h-4": {"lang": "en", "tld": "co.uk", "pitch": 1.02, "tempo": 1.08, "spoken": "Confirmed. Cardiology Ward B intake booked for December 9th at 09:30 CET. Raw audio purged."},
        "s-1": {"lang": "en", "tld": "co.uk", "pitch": 1.02, "tempo": 1.08, "spoken": "Frankfurt Wire Desk. Please state authorization for high-value SEPA settlement. Zero voice audio is retained."},
        "s-2": {"lang": "en", "tld": "com", "pitch": 0.86, "tempo": 1.24, "spoken": "Confirmed. I authorize this SEPA wire transfer under PSD2 strong customer authentication."},
        "s-3": {"lang": "en", "tld": "com", "pitch": 0.86, "tempo": 1.24, "spoken": "Beneficiary IBAN is D E 89, 3704, 0044, 0532, 0130, 00 for forty-eight thousand five hundred euros."},
        "s-4": {"lang": "en", "tld": "co.uk", "pitch": 1.02, "tempo": 1.08, "spoken": "Settlement window locked for December 7th at 14:15 CET T plus zero clearing batch. Raw audio frame discarded."},
    },
}


def probe_duration_ms(path: Path) -> int:
    res = subprocess.run(
        [
            FFPROBE,
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return max(200, int(round(float(res.stdout.strip()) * 1000)))


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)

    # Remove old mixed root clips so only clean de/ and en/ folders exist
    for old_mp3 in OUT_DIR.glob("*.mp3"):
        old_mp3.unlink()

    manifest = {"de": {}, "en": {}}

    for lang_key, clips in CLIPS.items():
        lang_dir = OUT_DIR / lang_key
        lang_dir.mkdir(parents=True, exist_ok=True)

        for cid, cfg in clips.items():
            raw_mp3 = TMP_DIR / f"{lang_key}_{cid}.mp3"
            out_mp3 = lang_dir / f"{cid}.mp3"

            gTTS(text=cfg["spoken"], lang=cfg["lang"], tld=cfg["tld"], slow=False).save(str(raw_mp3))

            # Telephone call codec chain: pitch shift -> narrowband bandpass 320-3200Hz -> midrange presence -> telecom AGC -> subtle 8kHz phone texture
            af = ",".join([
                "aresample=24000",
                f"asetrate=24000*{cfg['pitch']:.3f}",
                "aresample=16000",
                f"atempo={cfg['tempo']:.3f}",
                "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB",
                "areverse",
                "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB",
                "areverse",
                "highpass=f=320",
                "lowpass=f=3200",
                "equalizer=f=1200:width_type=h:width=650:g=4.5",
                "acompressor=threshold=-20dB:ratio=4.5:attack=4:release=50:makeup=3",
                "loudnorm=I=-16:TP=-1.5:LRA=8",
            ])
            subprocess.run(
                [FFMPEG, "-y", "-i", str(raw_mp3), "-ar", "16000", "-ac", "1", "-b:a", "40k", "-af", af, str(out_mp3)],
                capture_output=True,
                check=True,
            )
            dur_ms = probe_duration_ms(out_mp3)
            manifest[lang_key][cid] = {
                "audioUrl": f"/projects/voice-audit/audio/{lang_key}/{cid}.mp3",
                "durationMs": dur_ms,
            }

    for p in TMP_DIR.glob("*"):
        p.unlink()
    TMP_DIR.rmdir()

    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
