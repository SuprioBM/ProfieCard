"""Run against a local production server. See README for setup."""

import itertools
import os
import sys
import time
import traceback
from pathlib import Path

from playwright.sync_api import Error, expect, sync_playwright

BASE = os.getenv("QA_URL", "http://127.0.0.1:3000/")
SITE = "https://supriobiswas.me/"
TILES = "article section button[aria-expanded]"
LINKS = [
    "https://saaj.men/",
    "https://jatrabiroti.vercel.app/",
    "https://github.com/SuprioBM",
    "https://www.linkedin.com/in/supriobiswas",
]


def check_layout(t):
    assert t.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert t.evaluate("""()=>[...document.querySelectorAll('article nav a, .reveal, [aria-label="Profile actions"] > :is(a,button)')]
        .every(e=>{const r=e.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth+1 && e.scrollWidth<=e.clientWidth+1})""")


def layout(t, touch, reduced):
    click = lambda e: e.tap() if touch else e.click()
    tiles = t.locator(TILES)
    card = t.locator("article")
    panel = t.locator("#details")
    arrow = t.locator(".reveal")
    small = t.viewport_size["width"] <= 896
    check_layout(t)
    original = card.bounding_box()
    boxes = [e.bounding_box() for e in tiles.all()]
    assert len(boxes) == 3 and all(
        a["x"] + a["width"] < b["x"] for a, b in itertools.pairwise(boxes)
    )
    assert (
        max(b["y"] + b["height"] / 2 for b in boxes)
        - min(b["y"] + b["height"] / 2 for b in boxes)
        < 1
    )
    for i in range(3):
        tile = tiles.nth(i)
        if touch:
            tile.tap()
        elif reduced:
            tile.press("Enter")
        else:
            tile.hover()
        expect(tile).to_have_attribute("aria-expanded", "true")
        t.wait_for_timeout(50 if reduced else 1050)
        ranks = tiles.evaluate_all("es=>es.map(e=>+getComputedStyle(e).zIndex)")
        assert sorted(range(3), key=lambda j: -ranks[j]) == [i] + [
            j for j in range(3) if j != i
        ], ranks
        assert tile.bounding_box()["width"] > boxes[i]["width"] * 2
        assert tile.evaluate(
            "e=>e.lastElementChild.scrollWidth<=e.lastElementChild.clientWidth+1"
        )
        assert card.bounding_box()["height"] == original["height"]
        check_layout(t)
        if reduced:
            assert not t.evaluate("document.getAnimations().length")
        if touch:
            click(t.locator('[aria-label="Close skill"]'))
        elif reduced:
            tile.press("Escape")
        else:
            t.mouse.move(1, 1)
        expect(tile).to_have_attribute("aria-expanded", "false")
        t.wait_for_timeout(50 if reduced else 850)
        assert abs(tile.bounding_box()["width"] - boxes[i]["width"]) < 1
    if touch:
        tiles.first.tap()
        t.locator('[aria-label="Show Database"]').tap()
        expect(tiles.last).to_have_attribute("aria-expanded", "true")
        t.touchscreen.tap(4, 4)
        expect(tiles.last).to_have_attribute("aria-expanded", "false")
        t.wait_for_timeout(60 if reduced else 850)
    tiles.first.press("Space")
    for key in ["ArrowRight", "ArrowRight", "Home", "End", "ArrowLeft"]:
        t.keyboard.press(key)
    expect(tiles.nth(1)).to_be_focused()
    expect(tiles.nth(1)).to_have_attribute("aria-expanded", "true")
    t.keyboard.press("Escape")
    expect(tiles.nth(1)).to_be_focused()
    print("skills OK", flush=True)
    click(arrow)
    expect(t.locator(".dismiss")).to_be_focused()
    t.wait_for_timeout(60 if reduced else 520)
    check_layout(t)
    rect = panel.bounding_box()
    assert rect["x"] >= 0 and rect["x"] + rect["width"] <= t.viewport_size["width"] + 1
    assert panel.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    assert [e.get_attribute("href") for e in panel.locator("a").all()] == LINKS
    assert t.locator(".primary").get_attribute("href") == SITE
    assert t.locator(".project").evaluate_all("es=>es[0].offsetTop===es[1].offsetTop")
    previews = t.locator(".project img").all()
    assert len(previews) == 2
    for preview in previews:
        box = preview.bounding_box()
        assert abs(box["height"] - box["width"] * 780 / 1280) < 1
    assert t.evaluate("[...document.images].every(e=>e.naturalWidth>0)")
    if reduced:
        assert not t.evaluate("document.getAnimations().length")
    if small:
        assert card.bounding_box()["x"] == original["x"]
        t.keyboard.press("Shift+Tab")
        expect(panel.locator("a").last).to_be_focused()
        t.keyboard.press("Tab")
        expect(t.locator(".dismiss")).to_be_focused()
    else:
        assert rect["x"] > card.bounding_box()["x"] + 300
    t.keyboard.press("Escape")
    expect(arrow).to_be_focused()
    expect(panel).to_be_hidden()
    arrow.press("Enter")
    expect(panel).to_be_visible()
    t.wait_for_timeout(500)
    if touch:
        t.touchscreen.tap(4, 4)
    else:
        t.mouse.click(4, 4)
    expect(panel).to_be_hidden()
    arrow.press("Space")
    t.locator(".dismiss").click()
    expect(panel).to_be_hidden()
    print("panel OK", flush=True)


def run(browser, name, fn, w=1280, h=900, touch=False, reduced=False):
    print(name, w, h, flush=True)
    t = browser.new_page(
        viewport={"width": w, "height": h},
        has_touch=touch,
        reduced_motion="reduce" if reduced else "no-preference",
        color_scheme="light",
    )
    t.set_default_timeout(7000)
    errors = []
    t.on("pageerror", lambda e: errors.append(str(e)))

    def log(message):
        if message.type != "error":
            return
        # Chrome logs the two deliberate download failures even when handled.
        if (
            name == "fallback"
            and "404" in message.text
            and message.location["url"]
            in [BASE + "Suprio_Resume.pdf", BASE + "contact.vcf"]
        ):
            return
        errors.append(message.text[:180])

    t.on("console", log)
    try:
        t.goto(BASE, wait_until="networkidle")
        fn(t, touch, reduced)
        assert not errors, errors
        print("PASS", name, w, flush=True)
    except (Error, AssertionError):
        failures.append((name, w))
        traceback.print_exc()
        print(errors, flush=True)
    finally:
        t.close()


def utilities(t, touch, reduced):
    for label in ["Save Contact", "Download Résumé"]:
        with t.expect_download() as info:
            t.get_by_role("link", name=label).click()
        dl = info.value
        data = dl.path().read_bytes()
        print(dl.suggested_filename, len(data), flush=True)
        if label == "Save Contact":
            assert dl.suggested_filename.endswith(".vcf")
            assert data.endswith(b"END:VCARD\r\n") and data.startswith(
                b"BEGIN:VCARD\r\nVERSION:4.0"
            )
            assert all(len(line) <= 75 for line in data.split(b"\r\n"))
            card = data.replace(b"\r\n ", b"").decode()
            for field in [
                *LINKS,
                SITE,
                "BRAC University",
                "FN:Suprio Biswas Mugdha",
                "TEL;",
                "EMAIL;",
                "TITLE:Full-Stack",
            ]:
                assert field in card
        else:
            assert data == Path(
                "public/Suprio_Resume.pdf"
            ).read_bytes() and data.startswith(b"%PDF-")
    share = t.get_by_role("button", name="Share Profile")
    status = t.locator('[role="status"]')
    t.evaluate(
        """()=>{Object.defineProperty(navigator,'share',{configurable:true,value:undefined})}"""
    )
    t.context.grant_permissions(["clipboard-read", "clipboard-write"])
    share.click()
    expect(status).to_have_text("Profile link copied.")
    assert t.evaluate("navigator.clipboard.readText()") == SITE
    t.evaluate(
        """()=>{Object.defineProperty(navigator,'share',{configurable:true,value:async d=>window.sent=d})}"""
    )
    share.click()
    expect(status).to_contain_text("share menu")
    assert t.evaluate("window.sent.url") == SITE
    t.evaluate("""()=>{Object.defineProperty(navigator,'clipboard',{value:undefined});
      Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new DOMException('','AbortError')}})}""")
    share.click()
    expect(status).to_contain_text("cancelled")
    t.evaluate("Object.defineProperty(navigator,'share',{value:undefined})")
    share.click()
    expect(t.locator("input")).to_be_focused()
    expect(t.locator("input")).to_have_value(SITE)
    t.keyboard.press("Escape")
    expect(t.locator("input")).to_have_count(0)
    expect(share).to_be_focused()
    for url, label in [
        ("Suprio_Resume.pdf", "Download Résumé"),
        ("contact.vcf", "Save Contact"),
    ]:
        t.route(
            "**/" + url, lambda r: r.fulfill(status=200, body="<html>missing</html>")
        )
        t.get_by_role("link", name=label).click()
        expect(status).to_contain_text("unavailable")


def themes(t, touch, reduced):
    toggle = t.get_by_role("button", name="Dark mode")

    def check(value):
        expect(t.locator("html")).to_have_attribute("data-theme", value)
        expect(toggle).to_have_attribute("aria-pressed", str(value == "dark").lower())

    check("light")
    t.emulate_media(color_scheme="dark")
    check("dark")
    t.reload(wait_until="networkidle")
    check("dark")
    toggle.press("Space")
    check("light")
    t.reload(wait_until="networkidle")
    check("light")
    t.emulate_media(color_scheme="light")
    toggle.click()
    t.reload(wait_until="networkidle")
    check("dark")
    t.add_init_script(
        "Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})"
    )
    t.reload(wait_until="networkidle")
    check("light")
    toggle.click()
    check("dark")


def hover(t, touch, reduced):
    tiles = t.locator(TILES)
    for tile in tiles.all():
        face = tile.locator(":scope > span").first
        box = face.bounding_box()
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        t.mouse.move(x, box["y"] - 5)
        expect(tile).to_have_attribute("aria-expanded", "false")
        t.mouse.move(x, y)
        expect(tile).to_have_attribute("aria-expanded", "true")
        t.wait_for_timeout(270)
        t.mouse.move(x + 1, y)
        expect(tile).to_have_attribute("aria-expanded", "true")
        t.wait_for_timeout(800)
        info = tile.locator(":scope > span").last.bounding_box()
        t.mouse.move(info["x"] + 40, info["y"] + 20)
        expect(tile).to_have_attribute("aria-expanded", "true")
        t.mouse.move(info["x"] + 40, info["y"] + info["height"] + 4)
        expect(tile).to_have_attribute("aria-expanded", "false")
        t.wait_for_timeout(870)
    tiles.first.press("Space")
    t.wait_for_timeout(1050)
    for name in ["Backend", "Database", "Frontend", "Backend"]:
        t.locator('[aria-label="Show ' + name + '"]').hover()
    expect(tiles.nth(1)).to_be_focused()
    expect(tiles.nth(1)).to_have_attribute("aria-expanded", "true")
    t.keyboard.press("Escape")
    expect(tiles.nth(1)).to_be_focused()


def fallback(t, touch, reduced):
    # Intercept only the external destination for fault injection.
    t.route(
        SITE, lambda r: r.fulfill(content_type="text/plain", body="navigation received")
    )
    for case in ["reduced", "no canvas", "missing image", "Escape", "no media query"]:
        t.emulate_media(
            reduced_motion="reduce" if case == "reduced" else "no-preference"
        )
        if case == "no media query":
            t.add_init_script("window.matchMedia=undefined")
        t.goto(BASE, wait_until="networkidle")
        if case == "no canvas":
            t.evaluate("HTMLCanvasElement.prototype.getContext=()=>null")
        if case == "missing image":
            t.route("**/portrait-mono.jpg", lambda r: r.fulfill(body="invalid image"))
        if case == "no media query":
            t.locator('[aria-label="Dark mode"]').click()
            expect(t.locator("html")).to_have_attribute("data-theme", "dark")
        t.locator(".primary").press("Enter")
        if case == "Escape":
            expect(t.locator(".portfolio-reveal")).to_have_count(1)
            t.keyboard.press("Escape")
        t.wait_for_url(SITE, wait_until="commit", timeout=3000)
        print("direct", case, flush=True)
        t.unroute("**/portrait-mono.jpg")
    t.goto(BASE, wait_until="networkidle")
    for url, label in [
        ("Suprio_Resume.pdf", "Download Résumé"),
        ("contact.vcf", "Save Contact"),
    ]:
        t.route("**/" + url, lambda r: r.fulfill(status=404))
        t.get_by_role("link", name=label).click()
        expect(t.locator('[role="status"]')).to_contain_text("unavailable")
    t.unroute_all()
    t.evaluate("URL.createObjectURL=undefined")
    with t.expect_download() as info:
        t.get_by_role("link", name="Save Contact").click()
    assert info.value.path().read_bytes().startswith(b"BEGIN:VCARD")


def navigation(t, touch, reduced):
    stats = []
    t.on(
        "console",
        lambda m: stats.append(m.text) if m.text.startswith("frames ") else None,
    )
    t.evaluate("""()=>{
      const gaps=[];
      let last;
      function measure(now){
        if(document.querySelector('.portfolio-reveal')){
          if(last) gaps.push(now-last);
          last=now;
        }
        requestAnimationFrame(measure);
      }
      requestAnimationFrame(measure);
      addEventListener('beforeunload',()=>{
        gaps.sort((a,b)=>a-b);
        console.log('frames '+gaps.length+' median/p95/max ms '+
          [.5,.95,1].map(q=>gaps[Math.floor((gaps.length-1)*q)]?.toFixed(1)).join('/'));
      });
    }""")
    link = t.locator(".primary")
    if touch:
        link.tap()
    else:
        link.click()
    link.evaluate("a=>a.click()")
    expect(t.locator(".portfolio-reveal canvas")).to_have_count(1)
    t.wait_for_url(SITE, wait_until="commit", timeout=19000)
    assert stats, "no animation timing recorded"
    print(stats, flush=True)
    t.go_back(wait_until="domcontentloaded")
    expect(t.locator(".portfolio-reveal")).to_have_count(0)
    expect(t.locator(".primary")).not_to_have_attribute("aria-busy", "true")


def handoff(t, touch, reduced):
    """Hold the destination beyond the old 6.5 second cleanup timer."""
    samples = []
    t.on(
        "console",
        lambda m: samples.append(m.text) if m.text.startswith("handoff:") else None,
    )

    def delay(route):
        if route.request.is_navigation_request():
            time.sleep(7.6)
        route.continue_()

    t.route(SITE, delay)
    # Inspect inside the outgoing document while Playwright awaits navigation.
    t.evaluate(
        """cancel => {
      addEventListener('beforeunload', () => setTimeout(() => {
        const layer = document.querySelector('.portfolio-reveal');
        const canvas = layer?.querySelector('canvas');
        const covered = canvas && getComputedStyle(layer).backgroundColor === 'rgb(12, 14, 20)' &&
          document.elementFromPoint(100,100) === layer &&
          canvas.getContext('2d').getImageData(0,0,1,1).data[3] === 255;
        console.log('handoff:' + covered);
        if (cancel) document.querySelector('.cancel-visit')?.click();
      },6900),{once:true});
    }""",
        touch,
    )
    if touch:
        t.locator(".primary").tap()
        t.wait_for_timeout(13500)
        expect(t.locator(".primary")).to_be_focused()
        expect(t.locator(".portfolio-reveal")).to_have_count(0)
    else:
        t.locator(".primary").click()
        t.wait_for_url(SITE, wait_until="commit", timeout=19000)
        t.go_back(wait_until="domcontentloaded")
        expect(t.locator(".portfolio-reveal")).to_have_count(0)

    assert samples == ["handoff:true"], samples


def main(browser, group):
    if group in ("all", "handoff"):
        run(browser, "handoff", handoff, 390, 844, True)
        run(browser, "handoff", handoff)
    if group in ("all", "navigation"):
        for w, h in [(390, 844), (820, 1180), (1440, 900)]:
            run(browser, "navigation", navigation, w, h, w < 1024)
    if group in ("all", "fallback"):
        run(browser, "fallback", fallback)
    if group in ("all", "hover"):
        run(browser, "hover", hover)
    if group in ("all", "actions"):
        run(browser, "theme", themes)
        run(browser, "utilities", utilities, 390, 844, True)
    if group in ("all", "layout"):
        for config in [
            (320, 568, True, False),
            (390, 844, True, True),
            (768, 1024, True, False),
            (844, 390, True, True),
            (1024, 768, False, True),
            (1440, 900, False, False),
        ]:
            run(browser, "layout", layout, *config)


failures = []
if __name__ == "__main__":
    with sync_playwright() as p:
        engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
        browser = (
            p.chromium.launch(channel="chrome")
            if engine == "chrome"
            else getattr(p, engine).launch()
        )
        main(browser, sys.argv[2] if len(sys.argv) > 2 else "all")
        browser.close()
    if failures:
        sys.exit(str(failures))
