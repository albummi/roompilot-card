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
        page.evaluate("""({cfg,focus,fixture,expect})=>{
            const card=window.__cards[0];
            const ids=["power","light","temp","humidity","co2","openings","locks","switches","covers","batteries","offline","media","presence","vacuum"];
            const keep=new Set([focus,"icon","name"]);
            if(focus==="nowplaying")keep.add("media");
            const display={...cfg};
            for(const id of ids)if(!keep.has(id))display[id+"_visibility"]="hidden";
            const S=states();
            if(fixture==="lights"||fixture==="native-light")Object.assign(S,groupStates);
            if(fixture==="native-light")S["light.room_group"]=ST("light.room_group","on",{friendly_name:"Native room group",brightness:204,rgb_color:[255,180,90],entity_id:["light.living_room","light.reading"]});
            if(fixture==="sensors")Object.assign(S,{
                "sensor.second_temp":ST("sensor.second_temp","19.5",{friendly_name:"Desk temperature",unit_of_measurement:"°C",device_class:"temperature"}),
                "sensor.bad_temp":ST("sensor.bad_temp","unavailable",{friendly_name:"Unavailable temperature",unit_of_measurement:"°C",device_class:"temperature"}),
                "sensor.second_hum":ST("sensor.second_hum","54",{friendly_name:"Desk humidity",unit_of_measurement:"%",device_class:"humidity"}),
                "sensor.second_co2":ST("sensor.second_co2","1580",{friendly_name:"Desk CO2",unit_of_measurement:"ppm",device_class:"carbon_dioxide"})
            });
            if(fixture==="vacuums"){
                S["vacuum.upstairs"]=ST("vacuum.upstairs","docked",{friendly_name:"Upstairs vacuum",battery_level:92,fan_speed:"quiet",fan_speed_list:["quiet","balanced","strong"],supported_features:8764});
                S["vacuum.roborock"].attributes.fan_speed_list=["quiet","balanced","strong"];
                S["vacuum.roborock"].attributes.supported_features=8764;
            }
            if(fixture==="scenes"){
                S["input_select.room_scene"]=ST("input_select.room_scene","Movie",{friendly_name:"Room scene"});
                S["light.desk"]=ST("light.desk","off",{friendly_name:"Desk lamp"});
            }
            if(S["vacuum.roborock"]){
                S["vacuum.roborock"].attributes.battery_level=78;
                S["vacuum.roborock"].attributes.fan_speed="balanced";
            }
            if(focus==="locks")S["lock.side_door"].state="unlocked";
            const hass=makeHass(S);
            if(fixture==="sensors")hass.entities["sensor.second_temp"].area_id="kitchen";
            window.__docEvents=[];
            card.addEventListener("hass-more-info",e=>window.__docEvents.push({kind:"more-info",target:e.detail.entityId}));
            hass.callService=(domain,service,data,target)=>window.__docEvents.push({kind:"service",target:domain+"."+service,data,targetEntity:target});
            card.setConfig(display);card.hass=hass;
            if(!card._els[focus]||card._els[focus].el.classList.contains("hidden"))throw Error("Expected element not visible: "+focus);
            if(expect&&!card._els[focus].el.textContent.includes(expect))throw Error("Expected "+expect+" in "+card._els[focus].el.textContent);
        }""", {"cfg":entry["cfg"],"focus":entry["focus"],"fixture":entry.get("fixture"),"expect":entry.get("expect")})
        page.wait_for_timeout(500)
        page.locator("roompilot-card").first.screenshot(path=str(OUT/("feature-"+entry["id"]+".png")))
        interaction=entry.get("dialog") or entry.get("submenu") or entry.get("target") or entry.get("service")
        if interaction:
            page.evaluate("""({focus,submenu})=>{
                const card=window.__cards[0], el=card._els[focus].el;
                if(submenu){el.querySelector(".rsc-sub-arrow").click();return;}
                el.dispatchEvent(new Event("pointerdown",{bubbles:true}));
                el.dispatchEvent(new Event("pointerup",{bubbles:true}));
            }""",{"focus":entry["focus"],"submenu":entry.get("submenu")})
            path=OUT/("feature-"+entry["id"]+"-interaction.png")
            if entry.get("submenu"):
                page.locator(".rsc-inline-menu").wait_for(state="visible")
                assert page.locator(".rsc-ov").count()==0
                page.wait_for_timeout(250)
                page.locator("roompilot-card").first.screenshot(path=str(path))
            elif entry.get("dialog"):
                page.locator(".rsc-p").wait_for(state="visible")
                page.wait_for_timeout(250)
                page.locator(".rsc-p").screenshot(path=str(path))
            else:
                target=entry.get("target") or entry.get("service")
                page.wait_for_function("target=>window.__docEvents.some(e=>e.target===target)",arg=target)
                page.evaluate("""target=>{
                    const panel=document.createElement("div");
                    panel.style.cssText="padding:14px;margin-top:12px;border:1px solid #8794a9;border-radius:10px;color:#e8edf5;background:#202733;font:14px system-ui";
                    panel.textContent="Mock action event: "+window.__docEvents.find(e=>e.target===target).kind+" → "+target;
                    document.querySelector("#stage").append(panel);
                }""",target)
                page.locator("#stage").screenshot(path=str(path))
        print("ok",entry["id"])
    browser.close()
