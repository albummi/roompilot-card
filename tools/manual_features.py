#!/usr/bin/env python3
"""Generate focused screenshots from the same configs shown in the manual."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
examples = json.loads((ROOT / "docs/feature-examples.json").read_text())
URL = (ROOT / "tools/harness.html").as_uri()
OUT = ROOT / "docs/screenshots"
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width":640,"height":850},device_scale_factor=2)
    for entry in examples:
        if not entry["focus"]:
            continue
        page.goto(URL+"?scene=hero&theme=dark&lang=en")
        page.wait_for_function("window.__ready === true")
        page.evaluate("""({cfg,focus})=>{
            const card=window.__cards[0];
            const ids=["power","light","temp","humidity","co2","openings","locks","switches","covers","batteries","offline","media","presence","vacuum"];
            const keep=new Set([focus,"icon","name"]);
            if(focus==="nowplaying")keep.add("media");
            const display={...cfg};
            for(const id of ids)if(!keep.has(id))display[id+"_visibility"]="hidden";
            const S=states();
            if(S["vacuum.roborock"]){
                S["vacuum.roborock"].attributes.battery_level=78;
                S["vacuum.roborock"].attributes.fan_speed="balanced";
            }
            if(focus==="locks")S["lock.side_door"].state="unlocked";
            const hass=makeHass(S);
            card.setConfig(display);card.hass=hass;
            if(!card._els[focus]||card._els[focus].el.classList.contains("hidden"))throw Error("Expected element not visible: "+focus);
        }""", {"cfg":entry["cfg"],"focus":entry["focus"]})
        page.wait_for_timeout(500)
        page.locator("roompilot-card").first.screenshot(path=str(OUT/("feature-"+entry["id"]+".png")))
        print("ok",entry["id"])
    browser.close()
