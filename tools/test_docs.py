"""Check generated manual navigation, example copying and local screenshot references."""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((ROOT / "docs/index.html").as_uri())
    assert page.locator("#manual-nav").is_visible()
    assert page.locator("main pre code.language-yaml").count() >= 30
    assert page.locator("main pre .copy-code").count() == page.locator("main pre").count()
    assert page.locator("#manual-nav a").evaluate_all("els=>els.every(e=>!!document.getElementById(decodeURIComponent(e.hash.slice(1))))")
    assert page.locator("main img").evaluate_all("els=>els.every(e=>e.complete && e.naturalWidth>0)")
    page.set_viewport_size({"width":390,"height":844})
    assert not page.locator("#manual-nav").is_visible()
    page.locator(".menu-toggle").click()
    assert page.locator("#manual-nav").is_visible()
    page.locator("#nav-search").fill("vacuum")
    link = page.locator("#manual-nav a").filter(has_text="Vacuum summary and controls")
    assert link.is_visible()
    link.click()
    assert not page.locator("#manual-nav").is_visible()
    assert page.url.endswith("#vacuum-summary-and-controls")
    assert not errors, errors
    browser.close()
print("Manual: desktop, mobile menu, search, anchors, YAML and images passed")
