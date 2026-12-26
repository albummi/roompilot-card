"""Non-modal submenu performance with 6x CPU throttling; synthetic HA."""
from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright
URL=(Path(__file__).resolve().parent/"harness.html").as_uri()
JS="""async ({width,LOW})=>{
  const stage=document.getElementById('stage');
  stage.replaceChildren();
  stage.style.setProperty('--stage-w',(width+36)+'px');
  const base=window.__hass, S={...base.states}, cards=[];
  const h={...base,states:S};
  for(let i=0;i<6;i++){
    const c=document.createElement('roompilot-card');
    c.setConfig({type:'custom:roompilot-card',area:'living',name:'Room '+i,low_performance_mode:LOW,
      humidity_submenu:[{entity:'sensor.hum'},{entity:'sensor.temp'},{entity:'sensor.co2'},{entity:'light.living_room'},{entity:'vacuum.roborock'}]});
    stage.append(c);c.hass=h;cards.push(c);
  }
  const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const c=cards[0], arrow=c.shadowRoot.querySelector('[data-submenu="humidity"]');
  await frame();
  const closed=c.getBoundingClientRect().height;
  const ops=[], sync=[];
  for(let i=0;i<40;i++){
    const start=performance.now();arrow.click();sync.push(performance.now()-start);
    await frame();ops.push(performance.now()-start);
    const menu=c.shadowRoot.querySelector('.rsc-inline-menu');
    if(i%2===0){
      if(!menu||c.getBoundingClientRect().height<=closed||document.querySelector('.rsc-ov'))throw Error('Menu failed to expand');
      const b=menu.getBoundingClientRect(),r=c.getBoundingClientRect();
      if(b.left<r.left-1||b.right>r.right+1)throw Error('Menu overflow');
    }else if(menu)throw Error('Menu failed to close');
  }
  arrow.click();await frame();
  const frames=[], updates=[], begin=performance.now();
  let last=begin, running=true, id;
  const loop=t=>{if(!running)return;frames.push(t-last);last=t;id=requestAnimationFrame(loop);};
  id=requestAnimationFrame(loop);
  for(let k=0;k<30;k++){
    const t=performance.now();
    S['sensor.hum']={...S['sensor.hum'],state:String(40+k)};
    const h2={...h,states:S};
    for(const card of cards)card.hass=h2;
    updates.push(performance.now()-t);
    await new Promise(r=>setTimeout(r,100));
  }
  running=false;cancelAnimationFrame(id);
  const text=c.shadowRoot.querySelector('.rsc-sub-value').textContent;
  if(!text.includes('69'))throw Error('Live value did not update: '+text);
  arrow.click();await frame();
  if(c.shadowRoot.querySelector('.rsc-inline-menu'))throw Error('Stale submenu');
  const pct=(a,p)=>[...a].sort((a,b)=>a-b)[Math.min(a.length-1,Math.floor(a.length*p))];
  return {width,cards:6,toggles:40,sync_median_ms:pct(sync,.5),sync_p95_ms:pct(sync,.95),
    two_frame_p95_ms:pct(ops,.95),live_update_p95_ms:pct(updates,.95),
    raf_p95_ms:pct(frames,.95),raf_over_33ms:frames.filter(x=>x>33.4).length,
    raf_samples:frames.length,elapsed_ms:performance.now()-begin,remaining_menu:!!c.shadowRoot.querySelector('.rsc-inline-menu')};
}"""
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for width in (320,580):
        pg=browser.new_page(viewport={"width":800,"height":1200})
        errors=[]
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.goto(URL+"?scene=flow&theme=dark&lang=en")
        pg.wait_for_function("window.__ready === true")
        cdp=pg.context.new_cdp_session(pg)
        cdp.send("Emulation.setCPUThrottlingRate",{"rate":6})
        print(json.dumps(pg.evaluate(JS,{"width":width,"LOW":os.environ.get("ROOMPILOT_LOW")=="1"})),flush=True)
        assert not errors,errors
        pg.close()
    browser.close()
