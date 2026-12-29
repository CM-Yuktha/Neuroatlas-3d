"""End-to-end local smoke test. Requires Python Playwright and Chrome.

Run: python tests/browser_smoke.py http://127.0.0.1:53172
No patient data, external page visits or permanent downloads.
"""
import csv
import io
import math
import random
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


base = sys.argv[1].rstrip("/")
assert urlsplit(base).hostname in ("localhost", "127.0.0.1")


def fixture():
    rng = random.Random(105)
    last = [0.] * 4
    lines = ["lsl_timestamp,0,1,2,3"]
    for i in range(512 * 6):
        last = [.84 * v + rng.gauss(0, 2.5) for v in last]
        if i < 512:
            last[0] = 70 * math.sin(2 * math.pi * 50 * i / 256)
        lines.append(",".join(str(v) for v in [35000 + i / 256, *last]))
    return "\n".join(lines).encode()


def main(pw):
    browser = pw.chromium.launch(channel="chrome", headless=True, args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":1440, "height":900})
    page.set_default_timeout(12000)
    failures, outbound = [], []
    page.on("pageerror", lambda err: failures.append(str(err)))
    page.on("console", lambda msg: failures.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda req: outbound.append(req.method) if
            req.method != "GET" or (req.url.startswith("http") and not req.url.startswith(base + "/")) else None)
    page.goto(base, wait_until="networkidle", timeout=60000)
    loc = page.locator

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def nav(label):
        page.get_by_role("link", name=label, exact=True).click()

    def close():
        page.keyboard.press("Escape")
        loc("dialog").wait_for(state="hidden")

    def mark(index, label):
        loc(".ribbon input").evaluate("""(input, value) => {
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
          input.dispatchEvent(new Event('input',{bubbles:true}));
        }""", index * 2)
        loc(".reviewPanel select").select_option(label)

    def load(content):
        button("Open CSV").click()
        loc("input[type=file]").set_input_files({"name":"local-example.csv","mimeType":"text/csv","buffer":content})
        loc("dialog .verify input").check()
        button("Analyze recording").click()

    loc(".mapOverlay button").first.wait_for()
    assert loc(".mapOverlay button").count() == 5
    loc(".mapOverlay button").nth(1).click()
    assert loc(".traceRow.active").count() == 2
    button("Top").click()
    button("Reset rotation").click()
    button("Referential").click()
    assert loc(".traceRow").count() == 5
    button("Show voltage differences").click()
    assert loc("dialog .threshold").count() == 4
    close()
    button("Bipolar").click()
    button("Play").click()
    button("Pause").click()
    button("Case library").click()
    assert loc(".caseList button").count() == 16
    close()
    loc(".answers button").nth(1).click()
    assert button("Check answer").is_disabled()
    button("Certain").click()
    button("Check answer").click()
    loc(".explain").get_by_text("Correct.",exact=False).wait_for()
    button("Explore a Muse simulation").click()
    loc(".feedback.flag").wait_for()
    assert "eye" in loc(".feedback").inner_text().lower()
    button("Summary").click()
    loc(".summaryRows button", has_text="50 Hz").click()
    assert "50 Hz" in loc(".feedback").inner_text()
    button("Fixed").click()
    button("Personalized").click()
    for i, label in [(0,"Usable"),(1,"Usable"),(2,"Usable"),(4,"Eye movement"),
                     (5,"Eye movement"),(8,"Muscle activity")]:
        mark(i,label)
    assert "fitted to 6" in loc(".reviewBody").inner_text()
    print("PASS: 3D selection, montages, math, playback, quiz, linked demo, summaries, local ML")

    load(b"lsl_timestamp,0,1,2,3\n1,1,2,3,4\n")
    loc("dialog [role=alert]").wait_for()
    close()
    load(fixture())
    button("Clear CSV").wait_for()
    assert "50 Hz" in loc(".feedback").inner_text()
    button("Next block").click()
    button("Model details").click()
    assert "balanced accuracy" in loc("dialog").inner_text()
    close()
    loc(".reviewPanel select").select_option("Uncertain")
    assert "paused" in loc(".feedback").inner_text()
    with page.expect_download() as output:
        button("Export review").click()
    download = output.value
    text = download.path().read_text(encoding="utf-8")
    download.delete()
    rows = list(csv.DictReader(io.StringIO(text)))
    assert len(rows) == 6 and rows[1]["review"] == "Uncertain" and rows[1]["alpha_percent"] == ""
    assert "local-example" not in text and "35000.0000" not in text
    button("Try demo").click()
    assert "6 marked" in loc(".reviewPanel").inner_text()
    button("My CSV").click()
    assert loc(".reviewPanel select").input_value() == "Uncertain"
    load(fixture())
    loc("dialog").wait_for(state="hidden")
    assert "Block 1 " in loc(".reviewPanel").inner_text() and "0 marked" in loc(".reviewPanel").inner_text()
    assert not page.evaluate("JSON.stringify(localStorage).includes('local-example')")
    button("Clear CSV").click()
    button("Clear recording").click()
    assert "Simulated session" in loc(".fileName").inner_text()
    print("PASS: validation, worker CSV import, held feedback, task scores, review-only export, replacement, removal")
    for width in (320,390,768,1024,1280):
        page.set_viewport_size({"width":width, "height":844})
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        assert page.evaluate("document.querySelector('.scrollPage').scrollWidth <= innerWidth"), width
        assert page.evaluate("""() => {
          const feedback = document.querySelector('.feedback').getBoundingClientRect();
          const coverage = document.querySelector('.coverage').getBoundingClientRect();
          return feedback.right <= coverage.left;
        }"""), width
    nav("EEG Tutor")
    button("Next case").click()
    seen = []
    for i in range(7):
        seen.append(loc("main h1").inner_text())
        loc(".answers button").nth(0).click()
        button("Certain").click()
        button("Check answer").click()
        button("Next case" if i < 6 else "Round results").click()
    assert len(set(seen)) == 7 and loc(".stats b").first.inner_text() == "8"
    button("Start another round").click()
    page.reload(wait_until="networkidle")
    button("Progress").click()
    assert loc(".stats b").first.inner_text() == "8"
    button("Reset all progress").click()
    button("Confirm reset").click()
    page.get_by_title("About T7", exact=True).click()
    button("Explore temporal lobe").click()
    button("I understand").click()
    assert "Temporal" in loc("aside h2").last.inner_text()
    search = page.get_by_label("Search anatomy")
    search.fill("hippocampus")
    search.press("Enter")
    assert "Hippocampus" in loc("aside h2").last.inner_text()
    loc("canvas").wait_for()
    button("Toggle viewer background").click()
    button("Toggle structures").click()
    button("Toggle anatomy notes").click()
    print("PASS: responsive layouts, eight cases, progress persistence/reset, atlas, search")
    assert not failures, failures[:3]
    assert not outbound, outbound
    page.close()
    fallback = browser.new_page()
    fallback.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...rest) {
        return type==='webgl2' ? null : original.call(this,type,...rest);
      };""")
    fallback.goto(base + "/#lab")
    fallback.locator(".flatHead .electrode").first.wait_for()
    assert fallback.locator(".flatHead .electrode").count() == 4
    print("PASS: no browser errors, no off-site or non-GET requests, 2D fallback")
    browser.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        main(playwright)
