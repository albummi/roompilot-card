"""Same-runner mock-editor timings; no network or services."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
URL=(Path(__file__).resolve().parent/"harness.html").as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(viewport={"width":800,"height":1200})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(URL+"?scene=flow&theme=dark&lang=en")
    page.wait_for_function("window.__ready === true")
    print(json.dumps(page.evaluate("""async()=>{const h=window.__hass,frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),runs=[];
      for(let j=0;j<5;j++){
        const ed=document.createElement('roompilot-card-editor');ed.hass=h;
        let t=performance.now();ed.setConfig({type:'custom:roompilot-card',area:'living',buttons:[{entity:'sensor.temp'}]});document.body.appendChild(ed);await frame();const build=performance.now()-t;
        const f=ed._elementPanels.temp.body.querySelector('ha-form'),times=[];
        for(let i=0;i<30;i++){t=performance.now();f.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...f.data,temp_visibility:i%2?'always':'hidden'}}}));times.push(performance.now()-t);}
        await frame();runs.push({build_ms:build,edit_median_ms:times.sort((a,b)=>a-b)[15],edit_p95_ms:times[28]});ed.remove();
      }return runs;}""")),flush=True)
    assert not errors,errors
    browser.close()
