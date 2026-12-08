import subprocess
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

SCRATCH = Path(r"C:\Users\alimz\.gemini\antigravity\brain\710436e6-403a-4842-ae26-cc30c87e1b53\scratch")
SCRATCH.mkdir(parents=True, exist_ok=True)


def wait_for_server(url: str) -> None:
    for _ in range(40):
        try:
            if urllib.request.urlopen(url, timeout=2).status == 200:
                return
        except Exception:
            time.sleep(0.4)
    raise RuntimeError(f"Timed out waiting for {url}")


def main() -> None:
    srv = subprocess.Popen(
        ["node", "node_modules/next/dist/bin/next", "start", "-p", "3097"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
    )
    try:
        wait_for_server("http://127.0.0.1:3097/prototypes/voice-audit")
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
            page = ctx.new_page()
            errors: list[str] = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on(
                "response",
                lambda r: errors.append(f"{r.status} {r.url}")
                if r.status >= 400 and "_vercel/insights" not in r.url
                else None,
            )

            for idx, name in enumerate(["clinical_paper", "sovereign_strip", "split_gate"], start=1):
                page.goto(f"http://127.0.0.1:3097/prototypes/voice-audit?v={idx}", wait_until="networkidle")
                page.wait_for_timeout(200)
                page.get_by_role("button", name="Simulate Stream").click()
                if idx == 2:
                    # Verify spectrogram sits strictly ABOVE the spawning transcript block
                    page.wait_for_timeout(1600)
                    canvas_box = page.locator("canvas").first.bounding_box()
                    transcript_box = page.get_by_text("Guten Tag", exact=False).first.bounding_box()
                    assert canvas_box and transcript_box, "Expected spectrogram canvas and spawned German transcript"
                    assert canvas_box["y"] + canvas_box["height"] <= transcript_box["y"] + 4, (
                        f"Spectrogram ({canvas_box}) must sit ABOVE spawned transcript ({transcript_box})"
                    )
                    # Wait into chunk 2 (DE -> EN transition) so Verify All unlocks cleanly
                    page.wait_for_timeout(11200)
                    page.get_by_role("button", name="Verify All").click()
                    page.wait_for_timeout(250)
                    page.screenshot(path=str(SCRATCH / f"proto_{idx}_{name}.png"))
                    # Check FHIR R4 drawer opens & closes cleanly
                    page.get_by_role("button", name="FHIR R4").click()
                    page.wait_for_timeout(220)
                    assert page.get_by_role("heading", name="FHIR R4 Envelope").is_visible()
                    page.get_by_role("button", name="Close inspector").click()
                    page.wait_for_timeout(150)
                else:
                    page.wait_for_timeout(1400)
                    page.screenshot(path=str(SCRATCH / f"proto_{idx}_{name}.png"))

                # Test SEPA mode switch & Reset
                page.get_by_role("tab", name="SEPA Wire Check (BFSI)").click()
                page.wait_for_timeout(150)
                page.get_by_role("button", name="Reset").click()
                page.wait_for_timeout(150)

            # Verify keyboard switching (1 -> 2 -> 3) & Replay (R)
            page.keyboard.press("2")
            page.wait_for_timeout(150)
            assert "v=2" in page.url, f"Expected v=2, got {page.url}"
            page.keyboard.press("ArrowRight")
            page.wait_for_timeout(150)
            assert "v=3" in page.url, f"Expected v=3, got {page.url}"
            page.keyboard.press("r")
            page.wait_for_timeout(150)

            # Mobile overflow checks across all 3 variants
            mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            mpage = mctx.new_page()
            for idx in (1, 2, 3):
                mpage.goto(f"http://127.0.0.1:3097/prototypes/voice-audit?v={idx}", wait_until="networkidle")
                mpage.wait_for_timeout(250)
                overflow = mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
                assert not overflow, f"Mobile horizontal overflow on variant {idx}"
                if idx == 2:
                    mpage.get_by_role("button", name="Simulate Stream").click()
                    mpage.wait_for_timeout(1600)
                    mpage.screenshot(path=str(SCRATCH / "proto_mobile_v2.png"))

            assert len(errors) == 0, f"Console/page errors: {errors}"
            print("ALL 3 PROTOTYPE VARIANTS VERIFIED CLEANLY")
            browser.close()
    finally:
        srv.terminate()
        srv.wait(timeout=5)


if __name__ == "__main__":
    main()
