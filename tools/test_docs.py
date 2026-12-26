"""Validate each feature page and example, and the navigation on desktop/mobile."""
import json, re
from pathlib import Path
import yaml
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
examples=json.loads((ROOT/"docs/feature-examples.json").read_text())
manual=(ROOT/"docs/manual.md").read_text()
source=(ROOT/"src/roompilot-card.src.js").read_text()
for start,end in [("function mainSchema","const mainSig"),("function designSchema","function schemaKeys"),("function buttonSchema","const buttonSig"),("function alarmSchema","const alarmSig")]:
    body=source.split(start,1)[1].split(end,1)[0]
    for key in re.findall(r'name:\s*"([a-z][a-z0-9_]*)"',body):
        assert key in manual, "Undocumented editor field: "+key
for key in ["_source","_include","_exclude","_entity","_entities","_visibility","_display","_text_mode","_text_entity","_text","_span","_sort","_tap_action","_double_tap_action","_hold_action","_submenu","active_state","navigation_replace","service_data"]:
    assert key in manual, "Undocumented dynamic or action field: "+key
for block in re.findall(r"```yaml\n(.*?)\n```",manual,re.S):
    config=yaml.safe_load(block)
    assert isinstance(config,dict) and config.get("type")=="custom:roompilot-card", block
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(viewport={"width":1280,"height":800})
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto((ROOT/"docs/index.html").as_uri())
    assert page.locator("#manual-nav").is_visible()
    assert page.locator(".chapter:visible").count()==1
    assert page.locator("#manual-nav a").evaluate_all("els=>els.every(e=>!!document.getElementById(decodeURIComponent(e.hash.slice(1))))")
    for e in examples:
        page.evaluate("id=>location.hash=id",e["id"])
        section=page.locator(".chapter[data-chapter='"+e["id"]+"']")
        section.wait_for(state="visible")
        assert section.locator("pre code.language-yaml").count()>0,e["id"]
        assert yaml.safe_load(section.locator("pre code.language-yaml").first.inner_text())==e["cfg"],e["id"]
        assert section.locator(".copy-code").count()>0,e["id"]
        assert section.locator("img").count()>0,e["id"]
        assert section.locator("img").evaluate_all("els=>els.every(e=>e.complete && e.naturalWidth>0)"),e["id"]
        assert page.locator(".chapter:visible").count()==1,e["id"]
    page.evaluate("location.hash='performance'")
    perf=page.locator(".chapter[data-chapter='performance']")
    perf.wait_for(state="visible")
    assert perf.locator("table tbody tr").count()==15
    assert "1.0.1 Low Performance" in perf.inner_text()
    assert page.locator("#manual-nav a[href='#performance']").count()>0
    assert page.locator('details[data-parent="onoff-button"] a[href^="#power-confirmation-"]').count()==5
    page.set_viewport_size({"width":390,"height":844})
    page.locator("#manual-nav").wait_for(state="hidden")
    page.locator(".menu-toggle").click()
    page.locator("#nav-search").fill("temperature")
    page.locator(".search-results a").filter(has_text="Temperature").first.click()
    page.locator("#manual-nav").wait_for(state="hidden")
    assert page.url.endswith("#temperature")
    page.locator("#temperature").wait_for(state="visible")
    assert not errors,errors
    browser.close()
print(f"Manual: {len(examples)} documented feature pages, valid YAML, screenshots, links and mobile navigation passed")
