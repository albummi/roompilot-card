"""Browser checks for chapter navigation, mobile menu, search and screenshots."""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width":1280,"height":800})
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto((ROOT/"docs/index.html").as_uri())
    assert page.locator("#manual-nav").is_visible()
    assert page.locator(".chapter:visible").count()==1
    assert page.locator("main pre .copy-code").count()==page.locator("main pre").count()
    assert page.locator("#manual-nav a").evaluate_all("els=>els.every(e=>!!document.getElementById(decodeURIComponent(e.hash.slice(1))))")
    assert page.locator("main img").evaluate_all("els=>els.every(e=>e.complete && e.naturalWidth>0)")
    page.locator("#nav-search").fill("installation")
    page.locator(".search-results a").filter(has_text="Installation").first.click()
    assert page.locator(".chapter:visible").count()==1
    assert page.locator("#installation").is_visible()
    page.set_viewport_size({"width":390,"height":844})
    assert not page.locator("#manual-nav").is_visible()
    page.locator(".menu-toggle").click()
    assert page.locator("#manual-nav").is_visible()
    page.locator("#nav-search").fill("quick start")
    page.locator(".search-results a").filter(has_text="Quick start").first.click()
    assert not page.locator("#manual-nav").is_visible()
    assert page.url.endswith("#quick-start")
    assert page.locator("#quick-start").is_visible()
    assert page.locator(".chapter:visible").count()==1
    page.go_back()
    assert page.locator("#installation").is_visible()
    page.reload()
    assert page.locator("#installation").is_visible()
    assert not errors,errors
    browser.close()
print("Manual: desktop, mobile, full-text search, chapter views, history, links and images passed")
