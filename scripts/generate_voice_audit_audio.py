import json
import subprocess
from pathlib import Path
from gtts import gTTS

OUT_DIR = Path("public/projects/voice-audit/audio")
TMP_DIR = Path("public/projects/voice-audit/audio/_tmp")
FFMPEG = "ffmpeg"
FFPROBE = "ffprobe"

CLIPS = [
    {
        "id": "h-1",
        "segments": [
            {
                "lang": "DE",
                "tts_lang": "de",
                "tld": "de",
                "pitch": 1.0,
                "tempo": 1.08,
                "spoken": "Guten Tag, Klinikaufnahme. Darf ich Ihre Angaben direkt als strukturiertes Protokoll erfassen? Audio wird nicht gespeichert.",
            }
        ],
    },
    {
        "id": "h-2",
        "segments": [
            {
                "lang": "DE",
                "tts_lang": "de",
                "tld": "de",
                "pitch": 0.87,
                "tempo": 1.24,
                "spoken": "Ja, einverstanden.",
            },
            {
                "lang": "EN",
                "tts_lang": "en",
                "tld": "com",
                "pitch": 0.87,
                "tempo": 1.24,
                "spoken": "Verbal consent confirmed for structured clinical intake.",
            },
        ],
    },
    {
        "id": "h-3",
        "segments": [
            {
                "lang": "DE",
                "tts_lang": "de",
                "tld": "de",
                "pitch": 0.87,
                "tempo": 1.24,
                "spoken": "Ich nehme taeglich Metformin 500 Milligramm zweimal pro Tag und Lisinopril 10 Milligramm am Morgen.",
            }
        ],
    },
    {
        "id": "h-4",
        "segments": [
            {
                "lang": "EN",
                "tts_lang": "en",
                "tld": "co.uk",
                "pitch": 1.0,
                "tempo": 1.08,
                "spoken": "Confirmed. Cardiology Ward B intake booked for December 9th at 09:30 CET. Raw PCM buffer purged.",
            }
        ],
    },
    {
        "id": "s-1",
        "segments": [
            {
                "lang": "DE",
                "tts_lang": "de",
                "tld": "de",
                "pitch": 1.0,
                "tempo": 1.08,
                "spoken": "Frankfurt Wire Desk. Bitte bestaetigen Sie die Freigabe fuer diese SEPA Ueberweisung. Sprachdaten werden sofort geloescht.",
            }
        ],
    },
    {
        "id": "s-2",
        "segments": [
            {
                "lang": "EN",
                "tts_lang": "en",
                "tld": "com",
                "pitch": 0.87,
                "tempo": 1.24,
                "spoken": "Confirmed. I authorize this SEPA wire transfer under PSD2 strong customer authentication.",
            }
        ],
    },
    {
        "id": "s-3",
        "segments": [
            {
                "lang": "DE",
                "tts_lang": "de",
                "tld": "de",
                "pitch": 0.87,
                "tempo": 1.24,
                "spoken": "Empfaenger IBAN ist D E 89, 3704, 0044, 0532, 0130, 00.",
            },
            {
                "lang": "EN",
                "tts_lang": "en",
                "tld": "com",
                "pitch": 0.87,
                "tempo": 1.24,
                "spoken": "Amount is forty-eight thousand five hundred euros.",
            },
        ],
    },
    {
        "id": "s-4",
        "segments": [
            {
                "lang": "EN",
                "tts_lang": "en",
                "tld": "co.uk",
                "pitch": 1.0,
                "tempo": 1.08,
                "spoken": "Settlement window locked for December 7th at 14:15 CET, T plus zero clearing batch. Raw audio frame discarded.",
            }
        ],
    },
]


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


def synth_segment(seg: dict, raw_mp3: Path, clean_wav: Path) -> int:
    tts = gTTS(text=seg["spoken"], lang=seg["tts_lang"], tld=seg["tld"], slow=False)
    tts.save(str(raw_mp3))
    pitch = seg["pitch"]
    tempo = seg["tempo"]
    # Trim edges, normalize rate to 24kHz mono, shift timbre cleanly for speaker contrast
    af_parts = [
        "aresample=24000",
        f"asetrate=24000*{pitch:.3f}",
        "aresample=24000",
        f"atempo={tempo:.3f}",
        "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB",
        "areverse",
        "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB",
        "areverse",
        "loudnorm=I=-16:TP=-1.5:LRA=9",
    ]
    subprocess.run(
        [
            FFMPEG,
            "-y",
            "-i",
            str(raw_mp3),
            "-ar",
            "24000",
            "-ac",
            "1",
            "-af",
            ",".join(af_parts),
            str(clean_wav),
        ],
        capture_output=True,
        check=True,
    )
    return probe_duration_ms(clean_wav)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)

    leftover = Path("public/projects/voice-audit/_test_gtts.mp3")
    if leftover.exists():
        leftover.unlink()

    manifest = {}

    for clip in CLIPS:
        cid = clip["id"]
        seg_files = []
        timeline = []
        cursor_ms = 0

        for idx, seg in enumerate(clip["segments"]):
            raw_mp3 = TMP_DIR / f"{cid}-{idx}.mp3"
            clean_wav = TMP_DIR / f"{cid}-{idx}.wav"
            dur_ms = synth_segment(seg, raw_mp3, clean_wav)
            if idx > 0:
                gap_wav = TMP_DIR / f"{cid}-gap-{idx}.wav"
                subprocess.run(
                    [
                        FFMPEG,
                        "-y",
                        "-f",
                        "lavfi",
                        "-i",
                        "anullsrc=r=24000:cl=mono",
                        "-t",
                        "0.14",
                        str(gap_wav),
                    ],
                    capture_output=True,
                    check=True,
                )
                seg_files.append(gap_wav)
                cursor_ms += 140
            timeline.append({"lang": seg["lang"], "startMs": cursor_ms, "endMs": cursor_ms + dur_ms})
            seg_files.append(clean_wav)
            cursor_ms += dur_ms

        out_mp3 = OUT_DIR / f"{cid}.mp3"
        if len(seg_files) == 1:
            subprocess.run(
                [FFMPEG, "-y", "-i", str(seg_files[0]), "-b:a", "48k", str(out_mp3)],
                capture_output=True,
                check=True,
            )
        else:
            concat_txt = TMP_DIR / f"{cid}-concat.txt"
            concat_txt.write_text(
                "\n".join(f"file '{p.resolve().as_posix()}'" for p in seg_files),
                encoding="utf-8",
            )
            subprocess.run(
                [FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt), "-b:a", "48k", str(out_mp3)],
                capture_output=True,
                check=True,
            )

        total_ms = probe_duration_ms(out_mp3)
        timeline[-1]["endMs"] = total_ms
        manifest[cid] = {
            "audioUrl": f"/projects/voice-audit/audio/{cid}.mp3",
            "durationMs": total_ms,
            "langTimeline": timeline,
        }

    for p in TMP_DIR.glob("*"):
        p.unlink()
    TMP_DIR.rmdir()

    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
