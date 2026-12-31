#!/usr/bin/env python3
"""Automatische Prüfungen für RoomPilot (Sprachen, Editor, Layout, Alarme, Dialoge, Entitäten-Auswahl).

Aufruf:  python tools/test.py        (Playwright nötig: pip install playwright && playwright install chromium)
Beendet sich mit Fehlercode 1, wenn eine Prüfung fehlschlägt. Läuft in tools/harness.html (Mock-Home-Assistant).
"""
import json
import re
import subprocess
import sys
from pathlib import Path
from source import read_source
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / "tools" / "harness.html").as_uri()
LANGS = ("en", "de", "es", "it")
fails = []


def check(name, ok, detail=""):
    print(("  ok    " if ok else "  FEHLER ") + name + (f"  -> {detail}" if (detail and not ok) else ""))
    if not ok:
        fails.append(name)


def section(t):
    print(f"\n{t}")


# ---------------------------------------------------------------- Dateien und Sprachen
def test_files():
    section("Build und Sprachdateien")
    built = (ROOT / "roompilot-card.js").read_text(encoding="utf-8")
    tmp = ROOT / "tools" / ".build-check.js"
    # Build in eine Kopie schreiben und vergleichen
    src = read_source(ROOT)
    L = {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in sorted((ROOT / "translations").glob("*.json"))}
    expected = src.replace("/*__I18N__*/ {}", json.dumps(L, ensure_ascii=False, separators=(",", ":")))
    check("roompilot-card.js ist der aktuelle Build aus src/ + translations/", built == expected)
    en = set(L["en"])
    for l in LANGS[1:]:
        check(f"{l}.json hat dieselben Schlüssel wie en.json", set(L[l]) == en, f"fehlt {sorted(en - set(L[l]))[:5]} extra {sorted(set(L[l]) - en)[:5]}")
        check(f"{l}.json ohne leere Werte", all(L[l][k].strip() for k in L[l]))
        bad = [k for k in en if sorted(re.findall(r"\{(\w+)\}", L["en"][k])) != sorted(re.findall(r"\{(\w+)\}", L[l][k]))]
        check(f"{l}.json: Platzhalter wie im Englischen", not bad, str(bad[:4]))
    used = set(re.findall(r'\bt\(\s*"([a-z0-9_.]+)"', src)) | set(re.findall(r'"([a-z]+\.[a-z0-9_.]+)"', src))
    miss = sorted(k for k in re.findall(r'\bt\(\s*"([a-z0-9_.]+)"', src) if k not in en)
    check("jeder im Code benutzte Sprachschlüssel existiert", not miss, str(miss))
    check("keine festen deutschen Texte im Code außerhalb von Kommentaren", not [
        l for l in src.splitlines() if re.search(r'"[^"]*[äöüß][^"]*"', l.split("//")[0]) and not l.strip().startswith(("*", "/*", "//"))])
    del tmp, used


# ---------------------------------------------------------------- Browser-Tests
EDITOR_JS = """()=>{
 const ed=document.createElement('roompilot-card-editor'); document.body.appendChild(ed); ed.hass=window.__hass;
 ed.setConfig({type:'custom:roompilot-card',area:'living',media_nowplaying:true,light_display:'icon_text',temp_display:'icon_text',temp_text_mode:'entity',humidity_display:'icon_text',humidity_text_mode:'manual',
   openings_display:'icon_text',openings_text_mode:'count_of',buttons:[{icon:'mdi:robot-vacuum',entity:'vacuum.roborock',display:'icon_text',text_mode:'entity'}],
   alarms:[{entity:'sensor.hum',trigger:'outside',show:'card_text_icon'},{entity:'sensor.co2',trigger:'below',show:'icon'}]});
 const out=[]; const walk=(items,f)=>items.forEach(it=>{ if(it.name){out.push([it.name,f.computeLabel({name:it.name})]); const so=it.selector&&it.selector.select; if(so) so.options.forEach(o=>out.push(['opt:'+it.name+'='+o.value,o.label]));} if(it.schema) walk(it.schema,f); });
 [...ed.querySelectorAll('ha-form')].forEach(f=>walk(f.schema,f)); return out;}"""

LAYOUT_JS = """async()=>{const c=window.__cards[0],h=window.__hass,o={};
 document.getElementById('stage').style.setProperty('--stage-w','720px'); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const set=(cfg)=>{c.setConfig({type:'custom:roompilot-card',area:'living',...cfg});c.hass={...h};};
 const pos=(id)=>{const e=c._els[id].el;return {row:e.style.gridRow,col:e.style.gridColumn,hidden:e.classList.contains('hidden')};};
 set({}); o.def={icon:pos('icon'),name:pos('name'),power:pos('power'),light:pos('light')};
 const colStart=(id)=>parseFloat(c._els[id].el.style.marginInlineStart);
 const hide={openings_visibility:'hidden',locks_visibility:'hidden',switches_visibility:'hidden',covers_visibility:'hidden',batteries_visibility:'hidden',offline_visibility:'hidden',presence_visibility:'hidden',media_visibility:'hidden',light_visibility:'hidden',co2_visibility:'hidden'};
 const al={};
 for(const a of ['left','center','right']){ set({...hide,header_align:a,layout_rows:{temp:1,humidity:1},temp_display:'icon',humidity_display:'icon'}); al[a]=colStart('temp'); }
 o.align=al; o.cols=c._cols;
 set({media_nowplaying:true,layout_rows:{nowplaying:1}}); o.npRow=pos('nowplaying').row;
 return o;}"""

ENTITY_JS = """()=>{const c=window.__cards[0],h=window.__hass,o={};
 const set=(cfg)=>{c.setConfig({type:'custom:roompilot-card',area:'living',...cfg});c.hass={...h};};
 set({}); o.auto=c._list('openings');
 set({openings_exclude:['binary_sensor.window_street'],openings_include:['switch.router']}); o.incExc=c._list('openings');
 set({openings_source:'manual',openings_entities:['binary_sensor.door_terrace']}); o.manual=c._list('openings');
 set({openings_entities:['binary_sensor.window_terrace']}); o.legacy=c._list('openings');
 set({openings_source:'auto',openings_entities:['binary_sensor.window_terrace']}); o.autoIgnoresOwn=c._list('openings');
 set({temp_exclude:['sensor.temp']}); o.tempExcl=c._ent('temp');
 set({temp_source:'manual',temp_entity:'sensor.outside'}); o.tempManual=c._ent('temp');
 set({offline_exclude:['sensor.hall_temp']}); o.offlineExcl=c._collect('offline').items.length;
 set({}); o.offlineAuto=c._collect('offline').items.length;
 set({batteries_exclude:['sensor.batt_door']}); o.battExcl=c._list('batteries');
 return o;}"""

ALARM_JS = """()=>{const c=window.__cards[0],h=window.__hass,o={};
 const tap=(el)=>{el.dispatchEvent(new Event('pointerdown',{bubbles:true}));el.dispatchEvent(new Event('pointerup',{bubbles:true}));};
 c.setConfig({type:'custom:roompilot-card',area:'living',alarms:[
   {entity:'sensor.hum',trigger:'below',value:50,show:'card_text_icon',icon:'mdi:water-alert',text:'Humidity {sensor.hum}, limit {limit}%'},
   {entity:'sensor.co2',trigger:'above',value:700,show:'icon_big'},
   {entity:'sensor.temp',trigger:'outside',from:18,to:21,show:'card'},
   {entity:'binary_sensor.window_terrace',trigger:'true',show:'icon'},
   {entity:'binary_sensor.window_street',trigger:'false',show:'icon'}]});
 c.hass={...h};
 o.hits=[1,2,3,4,5].map(i=>c._alarmHit(i)); o.text=c._alarmText(1);
 o.textRowVisible=!c._els.alarmtext.el.classList.contains('hidden'); o.textRowIcon=c._els.alarmtext.ic.style.display!=='none'; o.textRowIconName=c._els.alarmtext.ic.icon;
 o.bigClass=c._els.alarm2.el.classList.contains('big'); o.cardOverlay=c._alarmCard.classList.contains('on');
 // Attribut: Lautstärke in %
 c.setConfig({type:'custom:roompilot-card',area:'living',alarms:[{entity:'media_player.apple_tv',attribute:'volume_level',trigger:'above',value:30}]}); c.hass={...h}; o.attrHit=c._alarmHit(1);
 return o;}"""

MEDIA_JS = """()=>{const c=window.__cards[0],h=window.__hass,o={};
 const st=(over)=>({...h,states:{...h.states,'media_player.apple_tv':{...h.states['media_player.apple_tv'],...over}}});
 c.setConfig({type:'custom:roompilot-card',area:'living',media_nowplaying:true});
 c.hass={...h}; o.playing=c._els.nowplaying.mq.textContent; o.playingIcon=c._els.nowplaying.ic.icon;
 c.hass=st({attributes:{friendly_name:'Apple TV',app_name:'Netflix'}}); o.netflix=c._els.nowplaying.mq.textContent;
 c.hass=st({state:'paused'}); o.paused=c._els.nowplaying.mq.textContent; o.pausedIcon=c._els.nowplaying.ic.icon;
 c.hass=st({state:'off'}); o.offHidden=c._els.nowplaying.el.classList.contains('hidden');
 return o;}"""

DIALOG_JS = """async()=>{const c=window.__cards[0],h=window.__hass,o={};
 const tap=(el)=>{el.dispatchEvent(new Event('pointerdown',{bubbles:true}));el.dispatchEvent(new Event('pointerup',{bubbles:true}));};
 c.setConfig({type:'custom:roompilot-card',area:'living',power_confirm:true,dialog_timeout:1,power_entities:['light.living_room','switch.tv_socket','switch.router'],power_display:'icon_text',power_text_mode:'count_of'});
 c.hass={...h};
 c._openDlg('openings'); document.querySelector('.rsc-ov').click(); o.survivesImmediateClick=!!document.querySelector('.rsc-ov');
 await new Promise(r=>setTimeout(r,1300)); o.autoClosed=!document.querySelector('.rsc-ov');
 tap(c._els.power.el.querySelector('.t')); o.textOpensList=c._dlg&&c._dlg.kind; o.listRows=document.querySelectorAll('.rsc-r').length; c._closeDlg();
 tap(c._els.power.el.querySelector('.pbtn')); o.buttonConfirms=c._dlg&&c._dlg.kind; c._closeDlg();
 // Anzeige-Stile
 const styles={};
 for(const d of ['icon','icon_text','text','text_plain','icon_text_plain']){ c.setConfig({type:'custom:roompilot-card',area:'living',temp_display:d}); c.hass={...h}; const e=c._els.temp; styles[d]={plain:e.el.classList.contains('plain'),textonly:e.el.classList.contains('textonly'),text:e.t.textContent}; }
 o.styles=styles; return o;}"""

PERF_JS = """()=>{const c=window.__cards[0],h=window.__hass,S=h.states,o={};
 c.setConfig({type:'custom:roompilot-card',area:'living'}); c.hass={...h};
 let calls=0; const orig=c._update.bind(c); c._update=(...args)=>{calls++;orig(...args);};
 S['sensor.outside']={...S['sensor.outside'],state:'9'}; // andere Entität, nicht Teil der Karte
 S['switch.not_in_area']={entity_id:'switch.not_in_area',state:'on',attributes:{}};
 c.hass={...h}; o.callsIrrelevant=calls;
 S['light.living_room']={...S['light.living_room'],attributes:{...S['light.living_room'].attributes,brightness:90}}; c.hass={...h}; o.callsRelevant=calls;
 return o;}"""


def run_browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pages = {}

        def page(lang):
            pg = b.new_page(viewport={"width": 700, "height": 900})
            pg.on("pageerror", lambda e: fails.append(f"Seitenfehler: {e}") or print("  FEHLER Seitenfehler:", e))
            pg.goto(f"{URL}?scene=flow&theme=dark&lang={lang}")
            pg.wait_for_function("window.__ready === true")
            return pg

        section("Editor: Beschriftungen in allen Sprachen")
        labels = {}
        for l in LANGS:
            pg = page(l)
            labels[l] = dict(pg.evaluate(EDITOR_JS))
            pg.close()
        for l in LANGS:
            raw = [k for k, v in labels[l].items() if v == k and not k.startswith("opt:")]
            check(f"{l}: alle {len(labels[l])} Felder haben eine Beschriftung (kein Rohname)", not raw, str(raw[:5]))
        for l in LANGS[1:]:
            # Dynamic entity names are user data, not translated interface strings.
            same = [k for k in labels["en"] if labels[l].get(k) == labels["en"][k] and len(labels["en"][k]) > 6 and not (k.startswith("opt:") and "_value_entity=" in k and "." in k.split("=", 1)[-1])]
            check(f"{l}: keine Beschriftung identisch zum Englischen", not same, str(same[:5]))

        pg = page("en")
        section("Layout")
        r = pg.evaluate(LAYOUT_JS)
        check("Zeile 1: Raum-Icon, Name, Ein/Aus", all(r["def"][k]["row"].startswith("1") for k in ("icon", "name", "power")), str(r["def"]))
        check("Licht startet standardmäßig ab Zeile 2", int(r["def"]["light"]["row"].split()[0]) >= 2, r["def"]["light"]["row"])
        a = r["align"]
        check("Ausrichtung der Icons in Zeile 1: links < Mitte < rechts", a["left"] < a["center"] < a["right"], str(a))
        check("Now Playing lässt sich in Zeile 1 verschieben", r["npRow"].startswith("1"), r["npRow"])

        section("0.9.0 custom buttons and name width")
        r = pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass;
          const set=(cfg)=>{c.setConfig({type:'custom:roompilot-card',area:'living',...cfg});c.hass={...h};};
          const seen=[]; c.addEventListener('hass-more-info',e=>seen.push(e.detail.entityId));
          const tap=(el)=>{el.dispatchEvent(new Event('pointerdown',{bubbles:true}));el.dispatchEvent(new Event('pointerup',{bubbles:true}));};
          set({buttons:[{icon:'mdi:lightbulb',entity:'light.living_room'}]});tap(c._els.btn1.el);
          const btn=seen[0]==='light.living_room';
          const rows={temp:1,humidity:1,co2:1}, name='A very long room name';
          document.getElementById('stage').style.setProperty('--stage-w','320px');
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          set({name,layout_rows:rows});const auto=parseFloat(c._els.name.el.style.width);
          const overflow=['temp','humidity','co2'].some(id=>parseInt(c._els[id].el.style.gridRow)>1);
          set({name,name_span:1,layout_rows:rows});const fixed=parseFloat(c._els.name.el.style.width);
          return {btn,auto,fixed,overflow};}""")
        check("Custom button default tap resolves its entity", r["btn"], str(r))
        check("Automatic name width reserves columns and moves icons", r["auto"] > r["fixed"] and r["overflow"], str(r))
        check("Legacy name_span is fixed", r["fixed"]==44, str(r))

        section("Entitäten-Auswahl")
        e = pg.evaluate(ENTITY_JS)
        check("Automatisch: Fenster/Türen aus dem Bereich", set(e["auto"]) >= {"binary_sensor.window_terrace", "binary_sensor.door_terrace"}, str(e["auto"]))
        check("Exclude entfernt, Include ergänzt", "binary_sensor.window_street" not in e["incExc"] and "switch.router" in e["incExc"], str(e["incExc"]))
        check("Manuell: nur die gewählte Entität", e["manual"] == ["binary_sensor.door_terrace"], str(e["manual"]))
        check("Alte Konfiguration (Liste ohne Modus) gilt als Manuell", e["legacy"] == ["binary_sensor.window_terrace"], str(e["legacy"]))
        check("Automatisch ignoriert die manuelle Liste", "binary_sensor.door_terrace" in e["autoIgnoresOwn"], str(e["autoIgnoresOwn"]))
        check("Einzelelement: Exclude wählt den nächsten Kandidaten", e["tempExcl"] not in (None, "sensor.temp"), str(e["tempExcl"]))
        check("Einzelelement manuell", e["tempManual"] == "sensor.outside", str(e["tempManual"]))
        check("Offline: Exclude nimmt das Gerät heraus", e["offlineAuto"] >= 1 and e["offlineExcl"] < e["offlineAuto"], f"{e['offlineAuto']} -> {e['offlineExcl']}")
        check("Batterien: Exclude", "sensor.batt_door" not in e["battExcl"], str(e["battExcl"]))

        section("Custom button action regression")
        a = pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass,calls=[],events=[];
          c.addEventListener('hass-more-info',e=>events.push(['more',e.detail.entityId]));
          c.addEventListener('ll-custom',e=>events.push(['custom',e.detail.action]));
          const set=(opts)=>{c.setConfig({type:'custom:roompilot-card',area:'living',buttons:[{icon:'mdi:lightbulb',...opts}]});c.hass={...h,callService:(...a)=>calls.push(a)};return c._els.btn1.el;};
          const ev=(el,type)=>el.dispatchEvent(new Event(type,{bubbles:true}));
          const tap=el=>{ev(el,'pointerdown');ev(el,'pointerup');};
          const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const entity='light.living_room',toggle={action:'toggle'},more={action:'more-info'};
          tap(set({entity,tap_action:toggle}));
          let el=set({entity,double_tap_action:toggle});tap(el);tap(el);await sleep(280);
          el=set({entity,hold_action:toggle});ev(el,'pointerdown');await sleep(550);ev(el,'pointerup');
          el=set({entity,double_tap_action:more});tap(el);tap(el);await sleep(280);
          el=set({entity,hold_action:more});ev(el,'pointerdown');await sleep(550);ev(el,'pointerup');
          tap(set({entity,tap_action:{action:'perform-action',perform_action:'light.turn_on',data:{brightness_pct:42},target:{entity_id:entity}}}));
          const open=window.open,push=history.pushState;
          try {
            window.open=(url)=>events.push(['url',url]);history.pushState=(...args)=>events.push(['navigate',args[2]]);
            tap(set({tap_action:{action:'url',url_path:'https://example.com'}}));
            tap(set({tap_action:{action:'navigate',navigation_path:'/dashboard'}}));
            tap(set({tap_action:{action:'fire-dom-event'}}));tap(set({}));
          } finally {window.open=open;history.pushState=push;}
          return {calls,events};}""")
        check("Toggle works on tap, double tap and hold", len(a["calls"]) == 4 and all(x[0:2] == ["homeassistant", "toggle"] and x[2]["entity_id"] == "light.living_room" for x in a["calls"][:3]), str(a))
        check("More-info works on double tap and hold", a["events"][:2] == [["more","light.living_room"]]*2, str(a))
        check("Perform-action, navigate, URL, fire-dom-event and empty button", a["calls"][3][0:2] == ["light","turn_on"] and a["calls"][3][2]["brightness_pct"] == 42 and a["events"][2:] == [["url","https://example.com"],["navigate","/dashboard"],["custom","fire-dom-event"]], str(a))

        section("Light groups and sensor averages")
        g = pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass;
          const S={...h.states,'light.second':{entity_id:'light.second',state:'on',attributes:{friendly_name:'Second light',brightness:255,rgb_color:[0,100,200],supported_color_modes:['brightness']}},
          'light.relay':{entity_id:'light.relay',state:'off',attributes:{friendly_name:'Relay',supported_color_modes:['onoff']}},
          'sensor.second_temp':{entity_id:'sensor.second_temp',state:'19.5',attributes:{unit_of_measurement:'°C',friendly_name:'Second temperature'}}};
          const calls=[],hh={...h,states:S,callService:(...a)=>calls.push(a)};
          const set=(cfg)=>{c.setConfig({type:'custom:roompilot-card',area:'living',...cfg});c.hass=hh;};
          set({light_entities:['light.living_room','light.second','light.relay'],temp_entities:['sensor.temp','sensor.second_temp']});
          const avg=c._lightInfo(),temp=c._els.temp.t.textContent;
          const watched=c._watch.includes('light.second')&&c._watch.includes('sensor.second_temp');
          c._run(c._actionFor('light','tap'),'light');
          const rows=document.querySelectorAll('.rsc-light-row').length, sliders=document.querySelectorAll('[data-light-level]').length;
          const slider=document.querySelector('[data-light-level=""]'); slider.value=75;slider.dispatchEvent(new Event('change',{bubbles:true}));
          c._closeDlg();c._run(c._actionFor('light','double_tap'),'light');
          c._run(c._actionFor('temp','tap'),'temp');const sensorRows=document.querySelectorAll('.rsc-r').length;c._closeDlg();
          set({light_entity:'light.living_room'});const legacy=c._list('light');
          set({light_include:['light.second']});const included=c._list('light');const power=c._powerIds();
          set({light_exclude:['light.living_room']});const hidden=c._els.light.el.classList.contains('hidden');
          return {avg,temp,watched,rows,sliders,calls,sensorRows,legacy,included,power,hidden};}""")
        check("Light group average and valid sensor average", g["avg"]["brightness"] == 80 and g["temp"] == "20.5°C", str(g))
        check("All candidates are watched", g["watched"], str(g))
        check("Group dialog includes all lights and dimmable controls only", g["rows"] == 4 and g["sliders"] == 3, str(g))
        check("Group brightness and toggle use correct light service", g["calls"][0][0:2] == ["light", "turn_on"] and g["calls"][0][2]["brightness_pct"] == 75 and len(g["calls"][0][2]["entity_id"]) == 3 and g["calls"][1][0:2] == ["light", "turn_off"], str(g))
        check("Sensor dialog lists both values and old light config works", g["sensorRows"] == 2 and g["legacy"] == ["light.living_room"], str(g))
        check("Automatic include, power and exclude", g["included"] == g["power"] and "light.second" in g["power"] and g["hidden"], str(g))


        section("Sensor display average or selected entity")
        sensor_mode=pg.evaluate("""()=>{const c=window.__cards[0],h=window.__hass;
          const mk=(id,state,unit,dc)=>({entity_id:id,state,attributes:{friendly_name:id,unit_of_measurement:unit,device_class:dc}});
          const S={...h.states,'sensor.t2':mk('sensor.t2','19.5','°C','temperature'),'sensor.h2':mk('sensor.h2','54','%','humidity'),'sensor.c2':mk('sensor.c2','1800','ppm','carbon_dioxide')};
          const cfg={type:'custom:roompilot-card',area:'living',temp_entities:['sensor.temp','sensor.t2'],humidity_entities:['sensor.hum','sensor.h2'],co2_entities:['sensor.co2','sensor.c2']};
          const set=x=>{c.setConfig({...cfg,...x});c.hass={...h,states:S};};
          const vals=()=>['temp','humidity','co2'].map(id=>c._els[id].t.textContent);
          set({});const avg=vals();
          set({temp_text_mode:'value'});const legacy=vals()[0];
          const sel={temp_text_mode:'value',temp_value_entity:'sensor.t2',humidity_text_mode:'value',humidity_value_entity:'sensor.h2',co2_text_mode:'value',co2_value_entity:'sensor.c2'};
          set(sel);const single=vals(),color=c._els.co2.el.style.getPropertyValue('--c');
          const group=c._actionFor('temp','tap').kind;
          S['sensor.t2']={...S['sensor.t2'],state:'unavailable'};c.hass={...h,states:S};const missing=vals()[0];
          set({temp_entities:['sensor.temp']});const one=vals()[0];
          const ed=document.createElement('roompilot-card-editor');ed.hass={...h,states:S};ed.setConfig(cfg);document.body.append(ed);
          const forms=()=>[...ed._elementPanels.temp.body.querySelectorAll('ha-form')];const appearance=forms().find(f=>f.schema[0]?.title==='Appearance'),entities=forms()[0];
          const change=(f,x)=>f.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...f.data,...x}}}));
          const def=appearance.data.temp_text_mode;change(appearance,{temp_text_mode:'value'});
          const field=appearance.schema[0].schema.find(f=>f.name==='temp_value_entity');
          const opts=field.selector.select.options.map(x=>x.value);
          change(appearance,{temp_value_entity:'sensor.t2'});const saved=ed._cfg.temp_value_entity;
          change(entities,{temp_entities:['sensor.temp']});const refreshed=appearance.schema[0].schema.find(f=>f.name==='temp_value_entity').selector.select.options.map(x=>x.value),fallback=ed._cfg.temp_value_entity;
          change(appearance,{temp_text_mode:'average'});const cleared=!ed._cfg.temp_value_entity;
          ed.remove();return {avg,legacy,single,color,group,missing,one,def,opts,saved,refreshed,fallback,cleared};}""")
        check("Average remains default and legacy value mode is compatible",sensor_mode["avg"]==["20.5°C","50%","1310 ppm"] and sensor_mode["legacy"]=="20.5°C" and sensor_mode["one"]=="21.5°C",str(sensor_mode))
        check("Selected sensor uses formatted reading, warning color, missing state and keeps group tap",sensor_mode["single"]==["19.5°C","54%","1800 ppm"] and "error-color" in sensor_mode["color"] and sensor_mode["group"]=="temp" and sensor_mode["missing"]=="–",str(sensor_mode))
        check("Editor offers only selected entities, refreshes after edits and resets average",sensor_mode["def"]=="average" and sensor_mode["opts"]==["sensor.temp","sensor.t2"] and sensor_mode["saved"]=="sensor.t2" and sensor_mode["refreshed"]==["sensor.temp"] and sensor_mode["fallback"]=="sensor.temp" and sensor_mode["cleared"],str(sensor_mode))

        section("Average light, cover, battery, vacuum and custom button")
        extra_avg=pg.evaluate("""()=>{const c=window.__cards[0],h=window.__hass;
          const mk=(id,state,attributes)=>({entity_id:id,state,attributes});
          const S={...h.states,'light.a':mk('light.a','on',{brightness:51,supported_color_modes:['brightness']}),'light.b':mk('light.b','on',{brightness:153,supported_color_modes:['brightness']}),'light.c':mk('light.c','off',{brightness:255,supported_color_modes:['brightness']}),'cover.a':mk('cover.a','open',{current_position:20}),'cover.b':mk('cover.b','open',{current_position:80}),'sensor.b1':mk('sensor.b1','20',{unit_of_measurement:'%'}),'sensor.b2':mk('sensor.b2','80',{unit_of_measurement:'%'}),'binary_sensor.b':mk('binary_sensor.b','on',{}),'sensor.n1':mk('sensor.n1','10',{unit_of_measurement:'W'}),'sensor.n2':mk('sensor.n2','30',{unit_of_measurement:'W'}),'sensor.bad':mk('sensor.bad','999',{unit_of_measurement:'V'}),'vacuum.a':mk('vacuum.a','docked',{battery_level:20}),'vacuum.b':mk('vacuum.b','docked',{battery_level:80})};
          const cfg={type:'custom:roompilot-card',area:'living',light_entities:['light.a','light.b','light.c'],covers_entities:['cover.a','cover.b'],batteries_entities:['sensor.b1','sensor.b2','binary_sensor.b'],vacuum_entities:['vacuum.a','vacuum.b'],covers_visibility:'always',batteries_visibility:'always',vacuum_visibility:'always',covers_display:'icon_text',batteries_display:'icon_text',vacuum_display:'icon_text',covers_text_mode:'average',batteries_text_mode:'average',vacuum_text_mode:'average',buttons:[{icon:'mdi:flash',entity:'switch.tv_socket',display:'icon_text',text_mode:'average',average_entities:['sensor.n1','sensor.n2','sensor.bad']}]};
          const set=x=>{c.setConfig({...cfg,...x});c.hass={...h,states:S};};
          const values=()=>['light','covers','batteries','vacuum','btn1'].map(id=>c._els[id].t.textContent);
          set({});const avg=values();
          S['sensor.n2']={...S['sensor.n2'],state:'50'};c.hass={...h,states:S};const updated=values()[4];
          set({light_text_mode:'value',light_value_entity:'light.a',covers_text_mode:'value',covers_value_entity:'cover.b',batteries_text_mode:'value',batteries_value_entity:'sensor.b1'});const individual=values();
          const ed=document.createElement('roompilot-card-editor');ed.hass={...h,states:S};ed.setConfig(cfg);document.body.append(ed);
          const modes=id=>[...ed._elementPanels[id].body.querySelectorAll('ha-form')].find(f=>f.schema[0]?.title==='Appearance').schema[0].schema.find(f=>f.name===id+'_text_mode')?.selector.select.options.map(o=>o.value)||[];
          const options=['light','covers','batteries','vacuum','openings'].map(modes);
          const custom=[...ed._pBtn.body.querySelectorAll('ha-form')].some(f=>f.schema[0]?.schema?.some(x=>x.name==='average_entities'));
          ed.remove();return {avg,updated,individual,options,custom};}""")
        check("Light mean, cover position, numeric batteries, vacuum battery and compatible button values",extra_avg["avg"]==["40%","50%","50%","50%","20 W"] and extra_avg["updated"]=="30 W",str(extra_avg))
        check("Individual numeric display and average choices exclude binary group",extra_avg["individual"][:3]==["20%","80%","20%"] and all("average" in x for x in extra_avg["options"][:4]) and "average" not in extra_avg["options"][4] and extra_avg["custom"],str(extra_avg))


        section("Surface presets, global-only design, editor spacing and lightweight rendering")
        surfaces=pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass;
          const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const base={type:'custom:roompilot-card',area:'living',temp_display:'icon_text',humidity_display:'icon_text_plain',buttons:[{icon:'mdi:gesture-tap',design_style:'gradient',design_start:'#123456',design_end:'#abcdef'}]};
          const set=async(extra)=>{c.setConfig({...base,...extra});c.hass=h;await frame();};
          await set({});const el=()=>c._els.temp.el,card=()=>c.shadowRoot.querySelector('ha-card'),width=el().getBoundingClientRect().width,orig=getComputedStyle(el()).backgroundColor;
          const plain=getComputedStyle(c._els.humidity.el).backgroundColor;
          const initial=!card().dataset.surfaceStyle&&!el().dataset.surfaceStyle;
          const results=[];
          for(const style of ['glass','shadow','gradient','accent','accent_shadow']){
            await set({card_design_style:style,button_design_style:style,button_design_theme:'ios',button_design_accent:'#33aaff'});
            const css=getComputedStyle(el());results.push({style,card:card().dataset.surfaceStyle,chip:el().dataset.surfaceStyle,width:el().getBoundingClientRect().width,plain:getComputedStyle(c._els.humidity.el).backgroundColor===plain,fill:c._fill.style.transform,icon:getComputedStyle(c._els.temp.ic).width,shadow:css.boxShadow,blur:css.backdropFilter,background:css.backgroundImage,fillColor:css.backgroundColor});
          }
          await set({button_design_style:'accent_shadow',temp_design_style:'default',temp_design_theme:'default',light_design_style:'glass',low_performance_mode:true});
          const low=getComputedStyle(c._els.light.el).backdropFilter==='none',override=el().dataset.surfaceStyle==='accent_shadow',custom=c._els.btn1.el.dataset.surfaceStyle==='accent_shadow';
          const ed=document.createElement('roompilot-card-editor');ed.hass=h;ed.setConfig({...base,gap:8,gap_x:3,gap_y:11});document.body.appendChild(ed);
          const change=(patch)=>ed._design.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...ed._design.data,...patch}}}));
          const legacy=ed._design.data.gap_mode==='separate';change({gap_mode:'uniform'});const uniform=ed._cfg.gap_x==null&&ed._cfg.gap_y==null&&ed._cfg.gap===8;
          change({gap_mode:'separate'});const split=ed._cfg.gap_x===8&&ed._cfg.gap_y===8&&!('gap_mode' in ed._cfg);
          change({gap_x:2,gap_y:9,card_design_style:'glass'});const styled=ed._cfg.card_design_style==='glass'&&ed._cfg.gap_x===2&&ed._cfg.gap_y===9;
          const names=f=>{const out=[];const walk=a=>a.forEach(x=>{if(x.name)out.push(x.name);if(x.schema)walk(x.schema)});walk(f.schema);return out;};
          const conditional=names(ed._design).includes('card_design_blur')&&!names(ed._design).includes('card_design_angle')&&!names(ed._design).includes('gap');
          const globalOnly=[...ed.querySelectorAll("ha-form")].filter(f=>f!==ed._design).every(f=>!names(f).some(k=>/(^|_)design_/.test(k))); const body=ed._pOrder.body,order=body.firstChild;ed._renderOrder();const orderStable=order===body.firstChild;
          ed.remove();return {initial,width,results,low,override,custom,legacy,uniform,split,styled,conditional,orderStable,globalOnly};}""")
        check("All five surface presets retain dimensions, light fill, icon size and transparent modes",surfaces["initial"] and all(x["style"]==x["card"]==x["chip"] and abs(x["width"]-surfaces["width"])<1 and x["plain"] and x["fill"] and x["icon"]=="22px" for x in surfaces["results"]),str(surfaces))
        check("Global style wins over obsolete element keys; low-mode blur fallback",all(surfaces[k] for k in ("low","override","custom","globalOnly")),str(surfaces))
        check("All five non-default styles have distinct computed visual signatures",len({(x["shadow"],x["blur"],x["background"],x["fillColor"]) for x in surfaces["results"]})==5,str(surfaces))
        check("Legacy gap overrides, uniform reset, separate spacing and conditional editor controls",all(surfaces[k] for k in ("legacy","uniform","split","styled","conditional","orderStable")),str(surfaces))



        section("Inherited RoomPilot dialog surfaces")
        dialog_styles=pg.evaluate("""()=>{const c=window.__cards[0],h=window.__hass;
          const base={type:'custom:roompilot-card',area:'living',light_submenu:[{label:'Test',entity:'light.living_room'}]};
          const set=(cfg)=>{c.setConfig({...base,...cfg});c.hass=h;};
          const panel=()=>c._dlgEl.querySelector('.rsc-p');
          const styles=['default','glass','shadow','gradient','accent','accent_shadow'],themes=['default','ios','minimal','neon','dark','warm'];
          const combos=[],signatures=[];for(const style of styles)for(const theme of themes){
            set({card_design_style:style,card_design_theme:theme});c._openDlg('light');
            const p=panel(),plain=style==='default'&&theme==='default';
            combos.push(c._cfg.dialog_inherit_design===true&&(plain?!p.hasAttribute('data-rp-dialog'):p.dataset.surfaceStyle===style&&p.dataset.surfaceTheme===theme));
            if(theme==='default'){const css=getComputedStyle(p);signatures.push([css.backgroundImage,css.boxShadow,css.backdropFilter].join('|'));}
            c._closeDlg();
          }
          const distinct=new Set(signatures).size===6;
          set({card_design_style:'glass'});c._openDlg('light');const first=panel(),blur=getComputedStyle(first).backdropFilter;
          const glass=blur!=='none'&&blur!=='blur(0px)'&&c._dlgEl.hasAttribute('data-rp-dialog-glass');
          c.hass={...h};const stable=panel()===first;
          c.style.setProperty('--primary-text-color','#123456');c.hass={...h,themes:{...h.themes,darkMode:true}};
          const nativeTheme=panel()===first&&c._dlgEl.style.getPropertyValue('--primary-text-color').trim()==='#123456';
          c.style.removeProperty('--primary-text-color');c._closeDlg();
          set({card_design_style:'glass',low_performance_mode:true});c._openDlg('light');const low=getComputedStyle(panel()).backdropFilter==='none'&&panel().hasAttribute('data-rp-dialog-low');c._closeDlg();
          set({card_design_style:'gradient',card_design_start:'#ffffff',card_design_end:'#e6e6e6'});c._openDlg('light');const contrast=getComputedStyle(panel()).color==='rgb(23, 32, 45)';c._closeDlg();
          set({card_design_style:'accent',dialog_inherit_design:false});c._openDlg('light');const disabled=!panel().hasAttribute('data-rp-dialog');c._closeDlg();
          set({card_design_style:'accent',power_confirm_code:'1234'});const confirms=[],devices=[];
          for(const kind of ['light','openings','locks','switches','covers','batteries','offline','media','presence','vacuum','temp','humidity','co2','power']){c._openDlg(kind);devices.push(panel().dataset.surfaceStyle==='accent');c._closeDlg();}
          for(const mode of ['dialog','slide','code']){c._openConfirm('Test',()=>{},mode);confirms.push(panel().dataset.surfaceStyle==='accent');c._closeDlg();}
          c._openSubmenu('light');const submenu=c._subPanel?.dataset.surfaceStyle==='accent';c._closeSubmenu();
          const c2=document.createElement('roompilot-card');document.body.append(c2);c2.setConfig({...base,card_design_style:'gradient'});c2.hass=h;
          c._openDlg('light');c2._openDlg('light');const isolation=panel().dataset.surfaceStyle==='accent'&&c2._dlgEl.querySelector('.rsc-p').dataset.surfaceStyle==='gradient';
          const unrelated=document.createElement('div');unrelated.className='ha-dialog';unrelated.style.backgroundColor='rgb(1, 2, 3)';document.body.append(unrelated);
          const unstyled=getComputedStyle(unrelated).backgroundColor==='rgb(1, 2, 3)'&&!unrelated.hasAttribute('data-rp-dialog');unrelated.remove();
          c._closeDlg();c2._closeDlg();c2.remove();const cleanup=!document.querySelector('.rsc-ov');
          const ed=document.createElement('roompilot-card-editor');ed.hass=h;ed.setConfig({...base,card_design_style:'accent'});document.body.append(ed);
          const preview=ed._preview,shadow=preview.shadowRoot,change=v=>ed._design.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...ed._design.data,dialog_inherit_design:v}}}));
          const editorDefault=ed._design.data.dialog_inherit_design===true&&shadow.querySelector('.rsc-p').dataset.surfaceStyle==='accent';
          change(false);const editorOff=ed._cfg.dialog_inherit_design===false&&!shadow.querySelector('.rsc-p').hasAttribute('data-rp-dialog');
          change(true);const editorReset=!('dialog_inherit_design' in ed._cfg)&&shadow.querySelector('.rsc-p').dataset.surfaceStyle==='accent'&&preview.inert&&preview===ed._preview;
          ed.remove();return {combos:combos.every(Boolean),distinct,glass,stable,nativeTheme,low,contrast,disabled,devices:devices.every(Boolean),confirms:confirms.every(Boolean),submenu,isolation,unstyled,cleanup,editorDefault,editorOff,editorReset};}""")
        check("All 36 combinations, default/opt-out, confirm modes, submenu, isolation, low mode, lifecycle and live preview",all(dialog_styles.values()),str(dialog_styles))

        section("Running alarm frame, grouped editor and inert live preview")
        frame_result=pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass;
          const base={type:'custom:roompilot-card',area:'living',alarms:[{entity:'sensor.temp',trigger:'above',value:0,effect:'frame',show:'card',color:'#ff3333',frame_width:4,frame_duration:2,frame_length:30,frame_glow:true}]};
          const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          c.setConfig(base);c.hass=h;await frame();
          const f=c.shadowRoot.querySelector('.rsc-alarm-frame'),runner=f?.lastElementChild,first=!!f?.classList.contains('on')&&runner.getAttribute('stroke-dasharray')==='30 70'&&!c._alarmCard.classList.contains('on')&&getComputedStyle(runner).animationName==='rsc-frame-run';
          const old=c._grid;c.setConfig({...base});const retained=old===c._grid;
          c.setConfig({...base,low_performance_mode:true});c.hass=h;await frame();const low=getComputedStyle(c._frame.lastElementChild).display==='none'&&getComputedStyle(c._frame.firstElementChild).opacity==='1';
          c.setConfig({...base,alarms:[{...base.alarms[0],value:999}]});c.hass=h;const inactive=!c._frame;
          const ed=document.createElement('roompilot-card-editor');ed.hass=h;ed.setConfig(base);document.body.appendChild(ed);
          const grouped=ed._elementsPanel.body.contains(ed._elementPanels.temp.el)&&ed._elementPanels.temp.el.parentElement===ed._elementPanels.humidity.el.parentElement&&ed._elementPanels.batteries.el.parentElement===ed._elementPanels.offline.el.parentElement;
          const preview=ed._preview,shadow=preview.shadowRoot,card=shadow.querySelector('ha-card');
          ed._design.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...ed._design.data,card_design_style:'gradient'}}}));
          const live=shadow.querySelector('ha-card').dataset.surfaceStyle==='gradient'&&shadow.querySelector('ha-card')!==card&&preview.inert;
          const alarm=[...ed._pAlarm.body.querySelectorAll('ha-form')].some(f=>JSON.stringify(f.schema).includes('frame_width'));
          ed.remove();return {first,retained,low,inactive,grouped,live,alarm};}""")
        check("Animated frame, static low mode, no inactive frame, no-op identical config, grouped editor and preview",all(frame_result.values()),str(frame_result))

        section("Compact chip sizing and submenu arrow spacing")
        compact=pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass;
          const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const base={type:'custom:roompilot-card',area:'living',name:'Kitchen',temp_display:'icon_text',humidity_display:'icon_text',light_display:'icon_text',buttons:[{icon:'mdi:gesture-tap',entity:'sensor.temp',display:'icon_text',text_mode:'manual',text:'Dreamview'}]};
          const set=async(extra,w)=>{document.getElementById('stage').style.setProperty('--stage-w',w+'px');c.setConfig({...base,...extra});c.hass=h;await frame();};
          const result=[];
          for(const w of [320,580]){
            await set({},w);const temp=c._els.temp.el,normal={width:temp.getBoundingClientRect().width,span:temp.style.gridColumn,align:getComputedStyle(temp).justifyContent};
            const rect=el=>el.getBoundingClientRect();
            const btn=c._els.btn1.el;const padding=rect(btn.querySelector('ha-icon')).left-rect(btn).left;
            await set({temp_submenu:[{entity:'sensor.hum'}]},w);
            const el=c._els.temp.el,arrow=el.querySelector('.rsc-sub-arrow'),txt=el.querySelector('.t');
            const pre=rect(el).width,span=el.style.gridColumn,aw=rect(arrow).width,gap=rect(arrow).left-rect(txt).right;
            const cols=c._grid.style.gridTemplateColumns;arrow.click();await frame();
            const stable=cols===c._grid.style.gridTemplateColumns&&Math.abs(rect(el).width-pre)<1;
            const all=Object.entries(c._els).filter(([id,e])=>!e.el.classList.contains("hidden")&&id!=="name"&&id!=="icon"&&id!=="power"&&parseInt(e.el.style.gridRow)>1).map(([id,e])=>({id,r:rect(e.el),row:parseInt(e.el.style.gridRow)}));
            const gaps=[];for(const row of new Set(all.map(x=>x.row))){const cells=all.filter(x=>x.row===row).sort((a,b)=>a.r.left-b.r.left);for(let i=1;i<cells.length;i++)gaps.push(cells[i].r.left-cells[i-1].r.right);}
            const exact=gaps.every(g=>Math.abs(g-6)<1);
            const opened=!!c.shadowRoot.querySelector('.rsc-inline-menu');arrow.click();
            result.push({w,normal,span,aw,gap,padding,stable,opened,pre,exact,gaps});
          }
          return result;}""")
        check("Text chips align left, submenu does not add a grid column or oversized gap",all(r["normal"]["align"] in ("flex-start","start","flow-start") and r["span"]==r["normal"]["span"] and 23<=r["aw"]<=25 and r["gap"]<=5 and r["padding"]<=10 and r["pre"]<=r["normal"]["width"]+35 for r in compact),str(compact))
        check("Opening submenu preserves chip widths; adjacent buttons have precisely configured gaps",all(r["stable"] and r["opened"] and r["exact"] and r["gaps"] for r in compact),str(compact))

        section("Compact default row height and explicit overrides")
        heights=pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass;
          const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const base={type:'custom:roompilot-card',area:'living',temp_display:'icon_text',humidity_display:'icon_text',temp_submenu:[{entity:'sensor.hum'}]};
          const rect=e=>e.getBoundingClientRect();
          const result=[];
          for(const extra of [{},{low_performance_mode:true},{row_height:40},{row_height:36,icon_size:24}]){
            c.setConfig({...base,...extra});c.hass=h;await frame();
            const t=c._els.temp,el=t.el,arrow=el.querySelector('.rsc-sub-arrow'),r=rect(el),i=rect(t.ic),txt=rect(t.t);
            const before=[r.width,r.height];
            arrow.click();await frame();
            const open=!!c.shadowRoot.querySelector('.rsc-inline-menu'),after=[rect(el).width,rect(el).height];
            arrow.click();
            const ed=document.createElement('roompilot-card-editor');ed.hass=h;ed.setConfig({...base,...extra});document.body.append(ed);
            const editor=ed._design.data.row_height;ed.remove();
            const textStyle=getComputedStyle(t.t),nameStyle=getComputedStyle(c._els.name.t);
            const svg=t.ic.shadowRoot?.querySelector("svg"),svgRect=svg?rect(svg):null;
            result.push({height:r.height,icon:i.height,iconWidth:i.width,arrow:rect(arrow).height,text:txt.height,font:textStyle.fontSize,weight:textStyle.fontWeight,nameFont:nameStyle.fontSize,svg:svgRect?[svgRect.width,svgRect.height]:null,top:txt.top-r.top,bottom:r.bottom-txt.bottom,iconTop:i.top-r.top,iconBottom:r.bottom-i.bottom,center:Math.abs((i.top+i.bottom-r.top-r.bottom)/2),open,stable:before.join(',')===after.join(','),editor});
          }
          return result;}""")
        check("Default 32px, low mode identical, explicit 40/36px preserved; editor shows actual height", [x["height"] for x in heights]==[32,32,40,36] and [x["editor"] for x in heights]==[32,32,40,36],str(heights))
        check("Icons retain size, text fits, menu arrow fills row and opening preserves geometry", [x["icon"] for x in heights]==[22,22,22,24] and all(x["text"]>0 and x["text"]<=x["height"] and x["arrow"]==x["height"] and x["center"]<1 and x["open"] and x["stable"] for x in heights),str(heights))

        check("Compact rows preserve old font metrics and actual icon glyph dimensions",all(x["font"]=="12px" and x["weight"]=="500" and x["nameFont"]=="15px" for x in heights) and [x["iconWidth"] for x in heights]==[22,22,22,24] and heights[0]["svg"]==heights[2]["svg"]==[22,22] and heights[0]["text"]==heights[2]["text"],str(heights))
        check("Only vertical empty space is removed: 4px per edge compared with 40px rows",all(abs(heights[2][k]-heights[0][k]-4)<0.51 for k in ("top","bottom","iconTop","iconBottom")),str(heights))

        section("Automatic display sources including delayed HA registry")
        automatic=pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass;
          const outside='sensor.outside',second='sensor.second_auto_temp',S={...h.states,[second]:{entity_id:second,state:'25',attributes:{device_class:'temperature',unit_of_measurement:'°C',friendly_name:'Second room sensor'}}};
          const E={...h.entities,[second]:{area_id:'living'},[outside]:{area_id:'other'}};
          const hh={...h,states:S,entities:E};
          const cfg={type:'custom:roompilot-card',area:'living',temp_source:'auto',temp_text_mode:'value',temp_value_entity:second};
          c.setConfig(cfg);c.hass=hh;const value=c._els.temp.t.textContent,meanGroup=c._list('temp').slice(),watch=c._watch.includes(second);
          const editor=document.createElement('roompilot-card-editor');editor.setConfig(cfg);document.body.append(editor);
          const field=()=>[...editor._elementPanels.temp.body.querySelectorAll('ha-form')].find(f=>f.schema[0]?.title==='Appearance').schema[0].schema.find(f=>f.name==='temp_value_entity');
          const opts=()=>field().selector.select.options.map(o=>o.value);
          editor.hass=hh;const late=opts();editor.remove();
          const ed=document.createElement('roompilot-card-editor');ed.setConfig(cfg);document.body.append(ed);
          let calls=0;
          ed.hass={...hh,entities:{},devices:{},callWS:async msg=>{calls++;return msg.type==='config/entity_registry/list_for_display'?{entities:Object.entries(E).map(([ei,r])=>({ei,ai:r.area_id,di:r.device_id,ec:r.entity_category?1:undefined})),entity_categories:{1:'diagnostic'}}:[];}};
          await new Promise(r=>setTimeout(r,25));
          const f=[...ed._elementPanels.temp.body.querySelectorAll('ha-form')].find(f=>f.schema[0]?.title==='Appearance'),fallback=f.schema[0].schema.find(f=>f.name==='temp_value_entity').selector.select.options.map(o=>o.value);
          ed.remove();return {value,meanGroup,watch,late,fallback,calls,second,outside};}""")
        check("Auto source dropdown shows detected entities; selected reading independent of average group",automatic["value"]=="25°C" and automatic["watch"] and automatic["second"] in automatic["late"] and automatic["outside"] not in automatic["late"] and automatic["second"] not in automatic["meanGroup"],str(automatic))
        check("Editor loads registry when missing and refreshes automatic source choices",automatic["second"] in automatic["fallback"] and automatic["outside"] not in automatic["fallback"] and automatic["calls"]==2,str(automatic))

        section("Optional light color and temperature controls")
        colors=pg.evaluate("""()=>{const c=window.__cards[0],h=window.__hass,calls=[];
          const mk=(id,modes,attrs={},state='on')=>({entity_id:id,state,attributes:{friendly_name:id,supported_color_modes:modes,brightness:128,...attrs}});
          const S={...h.states,'light.rgb':mk('light.rgb',['rgb'],{rgb_color:[12,34,56]}),'light.hs':mk('light.hs',['hs'],{hs_color:[30,90]}),'light.white':mk('light.white',['color_temp'],{min_color_temp_kelvin:2700,max_color_temp_kelvin:5000,color_temp_kelvin:3200}),'light.white2':mk('light.white2',['color_temp'],{min_color_temp_kelvin:3000,max_color_temp_kelvin:6500}),'light.dim':mk('light.dim',['brightness']),'light.offline':mk('light.offline',['rgb'],{},'unavailable')};
          const ids=['light.rgb','light.hs','light.white','light.white2','light.dim','light.offline'];
          const set=(enabled,list=ids)=>{c.setConfig({type:'custom:roompilot-card',area:'living',light_entities:list,light_color_control:enabled});c.hass={...h,states:S,callService:(...a)=>calls.push(a)};c._run(c._actionFor('light','tap'),'light');};
          set(false);const def=!document.querySelector('[data-light-color],[data-light-kelvin]');c._closeDlg();
          set(true);const rgb=[...document.querySelectorAll('[data-light-color]')].map(e=>e.dataset.lightColor),kel=[...document.querySelectorAll('[data-light-kelvin]')].map(e=>e.dataset.lightKelvin);
          const input=document.querySelector('[data-light-color=""]'),sat=document.querySelector('[data-light-saturation=""]');
          const ranges=input.type==='range'&&sat.type==='range'&&!document.querySelector('.rsc-color input[type=color]');
          const gradient=getComputedStyle(input).getPropertyValue('--rsc-track').includes('linear-gradient');
          input.value='120';sat.value='100';input.dispatchEvent(new Event('input',{bubbles:true}));const noInput=calls.length===0;
          const preview=input.nextElementSibling.textContent==='120°'&&sat.nextElementSibling.textContent==='100%';
          input.dispatchEvent(new Event('change',{bubbles:true}));
          const white=document.querySelector('[data-light-kelvin=""]');const bounds=[white.min,white.max];white.value='4200';white.dispatchEvent(new Event('change',{bubbles:true}));
          const single=document.querySelector('[data-light-color="light.rgb"]'),singleSat=document.querySelector('[data-light-saturation="light.rgb"]');single.value='240';singleSat.value='50';singleSat.dispatchEvent(new Event('input',{bubbles:true}));singleSat.dispatchEvent(new Event('change',{bubbles:true}));
          c._closeDlg();set(true,['light.rgb']);const singleDialog=!!document.querySelector('[data-light-color="light.rgb"]');c._closeDlg();
          const ed=document.createElement('roompilot-card-editor');ed.hass=h;ed.setConfig({type:'custom:roompilot-card',area:'living',light_submenu:[{label:'Saved'}]});document.body.append(ed);
          const form=[...ed._elementPanels.light.body.querySelectorAll('ha-form')].find(f=>f.schema[0]?.title==='Dialog controls');
          const defaults=form.data.light_show_brightness===true&&['light_show_color','light_show_saturation','light_show_color_temperature'].every(k=>form.data[k]===false);
          form.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...form.data,light_show_color:true,light_show_brightness:false}}}));
          const enabled=ed._cfg.light_show_color===true&&ed._cfg.light_show_brightness===false&&ed._cfg.light_submenu[0].label==='Saved';
          form.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...form.data,light_show_color:false,light_show_brightness:true}}}));
          const disabled=!ed._cfg.light_show_color&&!('light_show_brightness' in ed._cfg);
          ed.setConfig({type:'custom:roompilot-card',area:'living',light_color_control:true,light_show_saturation:false});
          const migrated=ed._cfg.light_show_color===true&&ed._cfg.light_show_color_temperature===true&&!ed._cfg.light_show_saturation&&!('light_color_control' in ed._cfg);
          ed.remove();
          const keys=['light_show_brightness','light_show_color','light_show_saturation','light_show_color_temperature'];
          const selectors=['[data-light-level=""]','[data-light-color=""]','[data-light-saturation=""]','[data-light-kelvin=""]'];
          const combos=[];
          for(let mask=0;mask<16;mask++){
            c.setConfig({type:'custom:roompilot-card',area:'living',light_entities:ids,...Object.fromEntries(keys.map((k,i)=>[k,!!(mask&(1<<i))]))});
            c.hass={...h,states:S,callService:(...a)=>calls.push(a)};
            c._run(c._actionFor('light','tap'),'light');
            combos.push(selectors.every((sel,i)=>!!document.querySelector(sel)===!!(mask&(1<<i))));
            c._closeDlg();
          }
          const testSolo=(k,sel,value)=>{
            c.setConfig({type:'custom:roompilot-card',area:'living',light_entities:['light.rgb'],light_show_brightness:false,[k]:true});
            c.hass={...h,states:S,callService:(...a)=>calls.push(a)};
            c._run(c._actionFor('light','tap'),'light');
            const input=document.querySelector(sel),before=calls.length;
            input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
            const noCall=calls.length===before;
            input.dispatchEvent(new Event('change',{bubbles:true}));
            const ok=noCall&&calls.length===before+1&&calls.at(-1)[2].entity_id[0]==='light.rgb'&&!('brightness_pct' in calls.at(-1)[2]);
            c._closeDlg();return ok;
          };
          const soloHue=testSolo('light_show_color','[data-light-color="light.rgb"]','60'),soloSat=testSolo('light_show_saturation','[data-light-saturation="light.rgb"]','40');
          return {def,rgb,kel,bounds,noInput,calls,singleDialog,enabled,disabled,ranges,gradient,preview,defaults,migrated,combos,soloHue,soloSat};}""")
        check("Color disabled by default; capability-filtered individual and group controls", colors["def"] and colors["rgb"]==["","light.rgb","light.hs"] and colors["kel"]==["","light.white","light.white2"] and colors["bounds"]==["3000","5000"],str(colors))
        check("Color service only on commit and targets compatible lights",colors["ranges"] and colors["gradient"] and colors["preview"] and colors["noInput"] and colors["calls"][0][2]=={"entity_id":["light.rgb","light.hs"],"rgb_color":[0,255,0]} and colors["calls"][1][2]=={"entity_id":["light.white","light.white2"],"color_temp_kelvin":4200} and colors["calls"][2][2]=={"entity_id":["light.rgb"],"rgb_color":[128,128,255]},str(colors))
        check("Independent light switches, brightness defaults on, legacy migration and submenu preservation",colors["singleDialog"] and colors["enabled"] and colors["disabled"] and colors["defaults"] and colors["migrated"],str(colors))
        check("All 16 light control combinations render independently; standalone hue and saturation commit",all(colors["combos"]) and colors["soloHue"] and colors["soloSat"],str(colors))

        section("Expandable native and legacy entity groups")
        groups=pg.evaluate("""()=>{const c=window.__cards[0],h=window.__hass,calls=[];
          const mk=(id,state,attributes={})=>({entity_id:id,state,attributes:{friendly_name:id,...attributes}});
          const S={...h.states,'light.g':mk('light.g','on',{entity_id:['light.a','light.n'],brightness:153,supported_color_modes:['rgb']}),'light.n':mk('light.n','on',{entity_id:['light.b','light.g'],brightness:102,supported_color_modes:['rgb']}),'light.a':mk('light.a','on',{brightness:128,rgb_color:[255,0,0],supported_color_modes:['rgb']}),'light.b':mk('light.b','off',{supported_color_modes:['brightness']}),'switch.couch':mk('switch.couch','on',{entity_id:['switch.one','switch.two']}),'switch.one':mk('switch.one','on'),'switch.two':mk('switch.two','off'),'sensor.group_temp':mk('sensor.group_temp','20',{entity_id:['sensor.ta','sensor.tb'],device_class:'temperature',unit_of_measurement:'°C'}),'sensor.ta':mk('sensor.ta','18',{unit_of_measurement:'°C',device_class:'temperature'}),'sensor.tb':mk('sensor.tb','22',{unit_of_measurement:'°C',device_class:'temperature'}),'vacuum.g':mk('vacuum.g','docked',{entity_id:['vacuum.a'],supported_features:8192}),'vacuum.a':mk('vacuum.a','idle',{supported_features:8192}),'group.plugs':mk('group.plugs','on',{entity_id:['switch.one','switch.two']})};
          const E={...h.entities,'light.g':{area_id:'living'},'light.a':{area_id:'living'},'light.n':{area_id:'living'}};
          const set=(kind,config)=>{c.setConfig({type:'custom:roompilot-card',area:'living',...config});c.hass={...h,states:S,entities:E,callService:(...a)=>calls.push(a)};c._run(c._actionFor(kind,'tap'),kind);};
          const q=s=>document.querySelector(s),expand=id=>q('[data-group-expand="'+id+'"]').click(),children=()=>document.querySelectorAll('.rsc-group-children').length;
          set('light',{light_entities:['light.g'],light_show_color:true});const closed=children()===0&&!q('[data-light-level="light.a"]')&&!q('.rsc-light-all');
          q('[data-light-toggle="light.g"]').click();expand('light.g');
          const light=!!q('[data-light-level="light.a"]')&&!!q('[data-light-color="light.a"]')&&!q('[data-light-color="light.b"]');
          q('[data-light-level="light.a"]').value='45';q('[data-light-level="light.a"]').dispatchEvent(new Event('change',{bubbles:true}));
          q('[data-light-color="light.a"]').value='120';q('[data-light-color="light.a"]').dispatchEvent(new Event('change',{bubbles:true}));
          expand('light.g>light.n');const nested=!!q('[data-light-level="light.b"]')&&children()===2&&document.querySelectorAll('[data-group-expand]').length===2;
          S['light.b']={...S['light.b'],state:'on',attributes:{...S['light.b'].attributes,brightness:204}};c.hass={...h,states:S,entities:E,callService:(...a)=>calls.push(a)};
          const live=q('[data-light-level="light.b"]').nextElementSibling.textContent==='80%'&&children()===2;
          expand('light.g');const collapsed=children()===0;c._closeDlg();
          set('switches',{switches_entities:['switch.couch'],switches_groups_expanded:true});const swOpen=!!q('[data-toggle="switch.one"]')&&!!q('[data-toggle="switch.two"]');
          q('[data-toggle="switch.couch"]').click();q('[data-toggle="switch.two"]').click();c._closeDlg();
          set('temp',{temp_entities:['sensor.group_temp'],temp_groups_expanded:true});const sensor=!!q('[data-more="sensor.ta"]')&&q('[data-more="sensor.tb"]').parentElement.textContent.includes('22°C');c._closeDlg();
          set('vacuum',{vacuum_entities:['vacuum.g'],vacuum_groups_expanded:true});q('[data-vacuum="vacuum.g"][data-act="start"]').click();q('[data-vacuum="vacuum.a"][data-act="start"]').click();c._closeDlg();
          set('switches',{switches_entities:['group.plugs'],switches_groups_expanded:true});q('[data-legacy-group="group.plugs"]').click();const legacy=!!q('[data-toggle="switch.one"]');c._closeDlg();
          const ed=document.createElement('roompilot-card-editor');ed.hass=h;ed.setConfig({type:'custom:roompilot-card',area:'living'});document.body.append(ed);
          const f=[...ed._elementPanels.light.body.querySelectorAll('ha-form')].find(f=>f.schema[0]?.title==='Appearance'),def=f.data.light_groups_expanded===false;
          f.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...f.data,light_groups_expanded:true}}}));
          const saved=ed._cfg.light_groups_expanded===true;ed.remove();
          return {closed,light,nested,live,collapsed,swOpen,sensor,legacy,def,saved,calls};}""")
        check("Group expansion defaults closed, nested members, live updates, no recursion and independent controls", all(groups[k] for k in ("closed","light","nested","live","collapsed","swOpen","sensor","legacy","def","saved")),str(groups))
        check("Native group commands target group only; member commands target member only",groups["calls"][0][2]["entity_id"]==["light.g"] and groups["calls"][1][2]=={"entity_id":["light.a"],"brightness_pct":45} and groups["calls"][2][2]=={"entity_id":["light.a"],"rgb_color":[0,255,0]} and [x[2]["entity_id"] for x in groups["calls"][3:]]==["switch.couch","switch.two","vacuum.g","vacuum.a","group.plugs"],str(groups))

        section("Auto groups and other entity domains")
        other_groups=pg.evaluate("""()=>{const c=window.__cards[0],h=window.__hass,calls=[];
          const mk=(id,state,attributes={})=>({entity_id:id,state,attributes:{friendly_name:id,...attributes}});
          const S={...h.states,'light.auto_group':mk('light.auto_group','on',{entity_id:['light.hidden_member','light.missing_member'],brightness:153,supported_color_modes:['brightness']}),'light.hidden_member':mk('light.hidden_member','on',{brightness:102,supported_color_modes:['brightness']}),'cover.g':mk('cover.g','open',{entity_id:['cover.a'],current_position:50}),'cover.a':mk('cover.a','open',{current_position:25}),'lock.g':mk('lock.g','locked',{entity_id:['lock.a']}),'lock.a':mk('lock.a','unlocked'),'binary_sensor.door_g':mk('binary_sensor.door_g','on',{entity_id:['binary_sensor.door_a'],device_class:'door'}),'binary_sensor.door_a':mk('binary_sensor.door_a','on',{device_class:'door'}),'sensor.b_g':mk('sensor.b_g','50',{entity_id:['sensor.b_a'],device_class:'battery',unit_of_measurement:'%'}),'sensor.b_a':mk('sensor.b_a','20',{device_class:'battery',unit_of_measurement:'%'}),'binary_sensor.p_g':mk('binary_sensor.p_g','on',{entity_id:['binary_sensor.p_a'],device_class:'presence'}),'binary_sensor.p_a':mk('binary_sensor.p_a','on',{device_class:'presence'}),'media_player.g':mk('media_player.g','playing',{entity_id:['media_player.a']}),'media_player.a':mk('media_player.a','playing'),'switch.g':mk('switch.g','on',{entity_id:['switch.a']}),'switch.a':mk('switch.a','off')};
          const E={...h.entities,'light.auto_group':{area_id:'living'},'light.hidden_member':{area_id:'other',hidden:true}};
          const cfg=(kind,patch)=>{c.setConfig({type:'custom:roompilot-card',area:'living',...patch});c.hass={...h,states:S,entities:E,callService:(...a)=>calls.push(a)};c._run(c._actionFor(kind,'tap'),kind);};
          const q=s=>document.querySelector(s),has=id=>!!q('[data-more="'+id+'"]'),results={};
          cfg('light',{light_source:'auto',light_groups_expanded:true});results.auto=c._list('light')[0]==='light.auto_group'&&has('light.hidden_member')&&has('light.missing_member')&&!q('[data-light-level="light.missing_member"]')&&!q('.rsc-light-all');c._closeDlg();
          cfg('covers',{covers_entities:['cover.g'],covers_groups_expanded:true});results.cover=has('cover.a')&&!!q('[data-cover="cover.a"][data-act="open_cover"]');q('[data-cover="cover.a"][data-act="open_cover"]').click();c._closeDlg();
          cfg('locks',{locks_entities:['lock.g'],locks_groups_expanded:true});results.lock=!!q('[data-lock="lock.a"]');q('[data-lock="lock.a"]').click();c._closeDlg();
          cfg('openings',{openings_entities:['binary_sensor.door_g'],openings_groups_expanded:true});results.door=has('binary_sensor.door_a');c._closeDlg();
          cfg('batteries',{batteries_entities:['sensor.b_g'],batteries_groups_expanded:true,batteries_visibility:'always'});results.battery=has('sensor.b_a')&&q('[data-more="sensor.b_a"]').parentElement.textContent.includes('20 %');c._closeDlg();
          cfg('presence',{presence_entities:['binary_sensor.p_g'],presence_groups_expanded:true});results.presence=has('binary_sensor.p_a');c._closeDlg();
          cfg('nowplaying',{media_entity:'media_player.g',media_groups_expanded:true,media_nowplaying:true});results.media=c._dlg?.kind==='media'&&has('media_player.a');c._closeDlg();
          cfg('btn1',{buttons:[{entity:'switch.g',groups_expanded:true}]});results.custom=!!q('[data-toggle="switch.a"]');q('[data-toggle="switch.a"]').click();c._closeDlg();
          cfg('btn1',{buttons:[{entity:'switch.g',groups_expanded:true,tap_action:{action:'none'}}]});results.explicit=!c._dlg;c._closeDlg();
          return {results,calls};}""")
        check("Automatic light group, missing members, covers, locks, binary sensors, batteries, presence, media and custom buttons",all(other_groups["results"].values()),str(other_groups))
        check("Individual cover, lock and custom switch actions target only the visible member",[x[2]["entity_id"] for x in other_groups["calls"]]==["cover.a","lock.a","switch.a"],str(other_groups))

        section("Alarme")
        a = pg.evaluate(ALARM_JS)
        check("Trigger niedriger / höher / nicht zwischen / wahr / falsch", a["hits"] == [True, True, True, True, True], str(a["hits"]))
        check("Alarmtext mit Platzhaltern", a["text"] == "Humidity 46 %, limit 50%", a["text"])
        check("Karte + Text + Icon: Text-Zeile mit Icon davor", a["textRowVisible"] and a["textRowIcon"] and a["textRowIconName"] == "mdi:water-alert", str(a))
        check("Großes Icon und Karten-Überlagerung", a["bigClass"] and a["cardOverlay"], str(a))
        check("Attribut (volume_level in %) als Wert", a["attrHit"] is True, str(a["attrHit"]))

        section("Mediaplayer und Now Playing")
        m = pg.evaluate(MEDIA_JS)
        check("Zeile 'Now playing: App - Interpret - Titel'", m["playing"].startswith("Now playing: Spotify - Daft Punk - "), m["playing"])
        check("Netflix ohne Titel: nur die App", m["netflix"] == "Now playing: Netflix", m["netflix"])
        check("Pausiert: Pause-Icon und Text", m["pausedIcon"] == "mdi:pause-circle" and m["paused"].startswith("Paused:"), str(m))
        check("Nichts läuft: Zeile verschwindet", m["offHidden"] is True)

        section("Dialoge und Bedienung")
        d = pg.evaluate(DIALOG_JS)
        check("Dialog übersteht den Klick, der ihn öffnet", d["survivesImmediateClick"] is True)
        check("Dialog schließt automatisch nach der eingestellten Zeit", d["autoClosed"] is True)
        check("Tipp auf den Ein/Aus-Text öffnet die Liste", d["textOpensList"] == "power" and d["listRows"] == 3, str(d))
        check("Tipp auf den Ein/Aus-Button fragt nach", d["buttonConfirms"] == "confirm", str(d["buttonConfirms"]))
        s = d["styles"]
        check("Darstellung: Icon / Icon+Text mit Hintergrund", not s["icon"]["plain"] and s["icon_text"]["text"] != "" and not s["icon_text"]["plain"])
        check("Darstellung: Text ohne Hintergrund", s["text_plain"]["plain"] and s["text_plain"]["textonly"])
        check("Darstellung: Icon und Text ohne Hintergrund", s["icon_text_plain"]["plain"] and not s["icon_text_plain"]["textonly"] and s["icon_text_plain"]["text"] != "")

        section("Group migration, native light group and editor")
        g = pg.evaluate("""()=>{const c=window.__cards[0],h=window.__hass;
          const el=document.createElement('roompilot-card-editor');document.body.appendChild(el);el.hass=h;
          el.setConfig({type:'custom:roompilot-card',area:'living',light_entity:'light.living_room',temp_entity:'sensor.temp',name_span:2,power_confirm:true});
          const general=el.querySelector('ha-form'),light=el._elementPanels.light.body.querySelector('ha-form'),temp=el._elementPanels.temp.body.querySelector('ha-form'),power=el._elementPanels.power.body.querySelector('ha-form');
          const keys=f=>{const out={};const visit=a=>a.forEach(k=>{if(k.name)out[k.name]=k;if(k.schema)visit(k.schema);});visit(f.schema);return out;};
          const old={multi:keys(light).light_entities?.selector?.entity?.multiple,light:light.data.light_entities,name:general.data.name_width,mode:power.data.power_confirm_mode};
          let emitted;el.addEventListener('config-changed',e=>emitted=e.detail.config);
          const change=(f,patch)=>f.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...f.data,...patch}}}));
          change(general,{name_width:'auto'});change(light,{});change(temp,{});change(power,{power_confirm_mode:'none'});
          const migrated={...emitted};
          change(power,{power_confirm_mode:'code'});
          const code=!!keys(power).power_confirm_code&&!keys(power).power_confirm_seconds;
          change(power,{power_confirm_mode:'hold'});
          const hold=!!keys(power).power_confirm_seconds&&!keys(power).power_confirm_code&&power.data.power_confirm_seconds===3;
          el.remove();
          const group='light.group';const s={...h.states,[group]:{entity_id:group,state:'on',attributes:{entity_id:['light.living_room'],brightness:153,friendly_name:'Group'}}};
          c.setConfig({type:'custom:roompilot-card',area:'living'});c.hass={...h,states:s,entities:{...h.entities,[group]:{area_id:'living'}}};
          const native=c._list('light'),action=c._actionFor('light','tap');
          return {old,migrated,code,hold,native,action};}""")
        check("Legacy fields are prefilled, multi-entity editor and migration", g["old"] == {"multi":True,"light":["light.living_room"],"name":"fixed","mode":"dialog"} and g["migrated"]["light_entities"] == ["light.living_room"] and all(k not in g["migrated"] for k in ("light_entity","temp_entity","name_span","power_confirm")), str(g))
        check("Only relevant PIN and hold fields appear", g["code"] and g["hold"], str(g))
        check("Native HA light group is preferred and opens configurable RoomPilot light dialog", g["native"] == ["light.group"] and g["action"]["action"] == "__dlg" and g["action"]["kind"] == "light", str(g))

        section("Power confirmation modes")
        pg.evaluate("""()=>{const c=window.__cards[0];window.__calls=[];window.__setConfirm=(mode,extra={})=>{
          c._closeDlg();c.setConfig({type:'custom:roompilot-card',area:'living',power_confirm_mode:mode,...extra});
          c.hass={...window.__hass,callService:(...a)=>window.__calls.push(a)};
        };window.__setConfirm('slide');c._run(c._actionFor('power','tap'),'power');}""")
        grip = pg.locator(".rsc-slide-grip")
        box = grip.bounding_box()
        track = pg.locator(".rsc-slide").bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 30, y, steps=4); pg.mouse.up()
        check("Short slide cancels", pg.evaluate("window.__calls.length") == 0 and grip.count() == 1)
        pg.wait_for_timeout(300)
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(track["x"] + track["width"] - 10, y, steps=10); pg.mouse.up()
        check("Full slide confirms once", pg.evaluate("window.__calls.length") == 1 and grip.count() == 0)
        pg.evaluate("""()=>{window.__setConfirm('code',{power_confirm_code:'0123'});const c=window.__cards[0];c._run(c._actionFor('power','tap'),'power');}""")
        for key in "9999":
            pg.locator('[data-pin="'+key+'"]').click()
        check("Wrong PIN does not switch and shows error", pg.evaluate("window.__calls.length") == 1 and pg.locator(".rsc-pin-error").inner_text() != "")
        pg.keyboard.type("0123")
        check("Keyboard PIN confirms automatically", pg.evaluate("window.__calls.length") == 2 and pg.locator(".rsc-keypad").count() == 0)
        pg.evaluate("window.__setConfirm('hold',{power_confirm_seconds:1})")
        power = pg.locator("roompilot-card").first.locator(".pbtn")
        power.click()
        check("Hold ignores ordinary tap", pg.evaluate("window.__calls.length") == 2)
        box = power.bounding_box()
        pg.mouse.move(box["x"] + box["width"]/2, box["y"] + box["height"]/2)
        pg.mouse.down(); pg.wait_for_timeout(350)
        check("Hold ring appears", power.evaluate("e=>e.classList.contains('rsc-holding')"))
        pg.mouse.up()
        check("Early release cancels", pg.evaluate("window.__calls.length") == 2 and not power.evaluate("e=>e.classList.contains('rsc-holding')"))
        pg.mouse.down(); pg.wait_for_timeout(1200); pg.mouse.up()
        check("Completed hold switches once", pg.evaluate("window.__calls.length") == 3)
        pg.evaluate("""()=>{window.__setConfirm('code');const c=window.__cards[0];c._run(c._actionFor('power','tap'),'power');}""")
        check("Missing PIN falls back to confirmation dialog", pg.locator("[data-ok]").count() == 1)
        pg.evaluate("""()=>{window.__setConfirm('none');const c=window.__cards[0];c._run(c._actionFor('power','tap'),'power');}""")
        check("No confirmation switches immediately", pg.evaluate("window.__calls.length") == 4)

        section("1.0.0 Vacuum and submenus")
        v = pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass,calls=[],events=[];
          c.addEventListener('hass-more-info',e=>events.push(e.detail.entityId));
          const id='vacuum.roborock',second='vacuum.second',sensor='sensor.sub_live';
          const states={...h.states,[id]:{...h.states[id],state:'cleaning',attributes:{friendly_name:'Roborock',supported_features:8192+4+8+16+32+512,battery_level:78,fan_speed:'Normal',fan_speed_list:['Normal','Strong']}},
            [second]:{entity_id:second,state:'error',attributes:{friendly_name:'Second',battery_level:25}},
            [sensor]:{entity_id:sensor,state:'52',attributes:{friendly_name:'Live humidity',unit_of_measurement:'%'}}};
          let hh={...h,states,entities:{...h.entities,[second]:{area_id:'living'}},callService:(...a)=>calls.push(a)};
          const set=(opts)=>{c.setConfig({type:'custom:roompilot-card',area:'living',...opts});c.hass=hh;};
          set({vacuum_text_mode:'battery',vacuum_submenu:[{entity:id,active_state:'cleaning',label:'Clean',action:{action:'more-info'}},{entity:sensor}],buttons:[{icon:'mdi:gesture-tap',submenu:[{entity:sensor,action:{action:'more-info'}}]}]});
          const auto=c._list('vacuum'),battery=c._els.vacuum.t.textContent,err=c._els.vacuum.ic.icon;
          c._run(c._actionFor('vacuum','tap'),'vacuum');
          const ctrl=document.querySelectorAll('[data-vacuum]').length;
          document.querySelector('[data-vacuum][data-act=start]').click();
          const fan=document.querySelector('[data-vac-fan]');fan.value='Strong';fan.dispatchEvent(new Event('change',{bubbles:true}));c._closeDlg();
          const arrow=c._els.vacuum.el.querySelector('.rsc-sub-arrow');arrow.click();
          const active=!!c.shadowRoot.querySelector('.rsc-sub-item.active'),live=c.shadowRoot.querySelectorAll('.rsc-sub-value')[1].textContent;
          hh={...hh,states:{...hh.states,[sensor]:{...states[sensor],state:'61'}}};c.hass=hh;
          const updated=c.shadowRoot.querySelectorAll('.rsc-sub-value')[1].textContent;
          c.shadowRoot.querySelector('[data-sub-entry="1"]').click();
          const closed=!c._subOwner;arrow.click();arrow.click();const toggled=!c._subOwner;
          set({vacuum_source:'manual',vacuum_entities:[id],vacuum_visibility:'active'});const manual=c._list('vacuum');
          hh={...hh,states:{...hh.states,[id]:{...states[id],state:'docked'}}};c.hass=hh;const hidden=c._els.vacuum.el.classList.contains('hidden');
          set({vacuum_exclude:[id],vacuum_include:[second]});const included=c._list('vacuum');
          return {auto,battery,err,ctrl,calls,active,live,updated,closed,toggled,events,manual,hidden,included};}""")
        check("Vacuum selection, error priority, battery text", len(v["auto"]) == 2 and v["err"] == "mdi:alert-circle" and v["battery"] == "78% / 25%",str(v))
        check("Vacuum service controls and fan", v["ctrl"] >= 5 and v["calls"][0][0:2] == ["vacuum","start"] and v["calls"][1][0:2] == ["vacuum","set_fan_speed"] and v["calls"][1][2]["fan_speed"] == "Strong",str(v))
        check("Submenu state highlight, live values, actions and toggle", v["active"] and v["live"] == "52 %" and v["updated"] == "61 %" and v["closed"] and v["toggled"] and v["events"] == ["sensor.sub_live"],str(v))
        check("Vacuum manual selection, active visibility, include/exclude", v["manual"] == ["vacuum.roborock"] and v["hidden"] and v["included"] == ["vacuum.second"],str(v))

        section("Submenu editor and pointer isolation")
        sub = pg.evaluate("""async()=>{const c=window.__cards[0],h=window.__hass;
          const el=document.createElement('roompilot-card-editor');document.body.appendChild(el);el.hass=h;el.setConfig({type:'custom:roompilot-card',area:'living',buttons:[{icon:'mdi:gesture-tap'}]});
          const body=el._submenuBodies.vacuum;
          const light=el._elementPanels.light.body;
          const order=[...light.children].map(n=>n.dataset.submenuEditor||n.schema?.[0]?.title||'entities');
          const inline=order.join(',')==='entities,Dialog controls,Actions,light,Appearance'&&!el._pSub;
          for(let i=0;i<5;i++)body.lastElementChild.click();
          const cap=body.lastElementChild.disabled, count=el._cfg.vacuum_submenu.length;
          const form=body.querySelector('ha-form');form.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...form.data,label:'Clean',entity:'vacuum.roborock',active_state:'cleaning',action:{action:'more-info'}}}}));
          const edited=el._cfg.vacuum_submenu[0].label==='Clean';
          body.querySelector('.rsc-ed-btn.del').click();
          const deleted=el._cfg.vacuum_submenu.length===4;
          const add=Array.from(el._pBtn.body.querySelectorAll('button')).find(b=>b.textContent==='Add entry');add.click();
          const nestedOk=el._cfg.buttons[0].submenu.length===1;
          el.remove();
          let calls=0;c.setConfig({type:'custom:roompilot-card',area:'living',dialog_timeout:1,light_submenu:[{label:'Scene',action:{action:'perform-action',perform_action:'scene.turn_on',target:{entity_id:'scene.test'}}}],light_tap_action:{action:'toggle'},buttons:[{icon:'mdi:gesture-tap'}]});c.hass={...h,callService:()=>calls++};
          const arrow=c._els.light.el.querySelector('.rsc-sub-arrow');
          const pointer=(target,type)=>target.dispatchEvent(new Event(type,{bubbles:true}));
          pointer(arrow,'pointerdown');pointer(arrow,'pointerup');arrow.click();
          await new Promise(r=>setTimeout(r,300));
          const isolated=calls===0&&c._subOwner==='light'&&!document.querySelector('.rsc-ov')&&!c._els.btn1.el.querySelector('.rsc-sub-arrow');
          document.body.dispatchEvent(new Event('click',{bubbles:true,composed:true}));const outside=!c._subOwner;
          arrow.click();await new Promise(r=>setTimeout(r,1150));const timeout=!c._subOwner;
          pointer(c._els.light.el,'pointerdown');pointer(c._els.light.el,'pointerup');await new Promise(r=>setTimeout(r,300));
          return {cap,count,edited,deleted,nestedOk,inline,isolated,outside,timeout,parent:calls===1};}""")
        check("Submenu editor adds five, edits, deletes and supports custom buttons", sub["inline"] and sub["cap"] and sub["count"]==5 and sub["edited"] and sub["deleted"] and sub["nestedOk"],str(sub))
        check("Arrow preserves parent gesture; outside tap and timeout close", sub["isolated"] and sub["outside"] and sub["timeout"] and sub["parent"],str(sub))
        touch = b.new_page(viewport={"width":320,"height":480},has_touch=True,is_mobile=True)
        touch.goto(f"{URL}?scene=flow&theme=dark&lang=en")
        touch.wait_for_function("window.__ready === true")
        touch.evaluate("""()=>{const c=window.__cards[0];document.getElementById('stage').style.setProperty('--stage-w','320px');c.setConfig({type:'custom:roompilot-card',area:'living',humidity_submenu:[{entity:'sensor.hum',label:'Humidity'}]});c.hass=window.__hass;}""")
        a=touch.locator("roompilot-card").first.locator('[data-submenu="humidity"]')
        before=touch.locator("roompilot-card").first.bounding_box()["height"]
        a.tap()
        touch.wait_for_timeout(250)
        check("Touch submenu opens inside card on 320px viewport",touch.locator(".rsc-sub-item").count()==1 and touch.locator(".rsc-ov").count()==0)
        bounds=touch.locator("roompilot-card").first.bounding_box()
        menu=touch.locator(".rsc-inline-menu").bounding_box()
        check("Inline menu expands card and stays within its width",bounds["height"]>before and menu["x"]>=bounds["x"]-1 and menu["x"]+menu["width"]<=bounds["x"]+bounds["width"]+1)
        touch.keyboard.press("Escape")
        check("Escape collapses inline menu",touch.locator(".rsc-inline-menu").count()==0)
        a.tap()
        touch.locator(".rsc-sub-item").tap()
        check("Touch submenu action closes",touch.locator(".rsc-sub-item").count()==0)
        touch.evaluate("""()=>{const c=window.__cards[0];c.setConfig({type:'custom:roompilot-card',area:'living',humidity_submenu:[{entity:'sensor.hum',label:'Long humidity label for narrow displays'}],light_submenu:[{entity:'light.living_room'}]});c.hass=window.__hass;}""")
        touch.locator('[data-submenu="humidity"]').tap()
        touch.locator('[data-submenu="light"]').tap()
        check("Only one submenu per card and new arrow replaces old menu",touch.locator(".rsc-inline-menu").count()==1 and touch.locator("#rsc-inline-light").count()==1)
        touch.set_viewport_size({"width":600,"height":700})
        touch.evaluate("document.getElementById('stage').style.setProperty('--stage-w','580px')")
        touch.wait_for_timeout(300)
        bounds=touch.locator("roompilot-card").first.bounding_box()
        menu=touch.locator(".rsc-inline-menu").bounding_box()
        check("Open menu reflows on a wide card",menu["width"]<=441 and menu["x"]>=bounds["x"]-1 and menu["x"]+menu["width"]<=bounds["x"]+bounds["width"]+1)
        touch.evaluate("""()=>{const c=window.__cards[0];c.setConfig({type:'custom:roompilot-card',area:'living'});c.hass=window.__hass;}""")
        check("Config change removes inline menu",touch.locator(".rsc-inline-menu").count()==0)
        touch.close()

        section("1.0.1 selective rendering and Low Performance Mode")
        q = page("en")
        result = q.evaluate("""async()=>{
          const c=window.__cards[0],h=window.__hass,S={...h.states},calls=[];
          S['sensor.sub_only']={entity_id:'sensor.sub_only',state:'1',attributes:{friendly_name:'Sub only'}};
          const config={type:'custom:roompilot-card',area:'living',media_nowplaying:true,
            temp_entities:['sensor.temp','climate.heating'],humidity_visibility:'hidden',
            co2_display:'icon_text',openings_visibility:'active',switches_display:'icon_text',
            buttons:[{entity:'switch.tv_socket',icon:'mdi:gesture-tap',text_mode:'entity',text_entity:'sensor.hum',display:'icon_text'}],
            alarms:[{entity:'sensor.co2',trigger:'above',value:1000,show:'card_text_icon',text:'CO2 {value}, humidity {sensor.hum}'}],
            temp_submenu:[{entity:'sensor.sub_only',label:'Live value'},{entity:'sensor.temp'}]};
          const hh={...h,states:S,callService:(...a)=>calls.push(a)};
          c.setConfig(config);c.hass=hh;
          const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          await frame();
          const setCalls=[],collectCalls=[];let layouts=0,updates=0;
          const set=c._set.bind(c),collect=c._collect.bind(c),layout=c._layout.bind(c),update=c._update.bind(c);
          c._set=(id,...args)=>{setCalls.push(id);return set(id,...args);};
          c._collect=(id,...args)=>{collectCalls.push(id);return collect(id,...args);};
          c._layout=(...args)=>{layouts++;return layout(...args);};
          c._update=(...args)=>{updates++;return update(...args);};
          const push=(id,state,attributes={})=>{S[id]={...S[id],state,attributes:{...S[id].attributes,...attributes}};c.hass={...hh};};
          push('sensor.temp','23.5');
          const selective=setCalls.join(',')==='temp'&&!collectCalls.length&&layouts===0;
          const closedBefore=updates;push('sensor.sub_only','2');const closedNoUpdate=updates===closedBefore;
          const arrow=c._els.temp.el.querySelector('.rsc-sub-arrow');arrow.click();
          const row=c.shadowRoot.querySelector('[data-sub-entry="0"]');row.focus();
          const openBefore=updates;push('sensor.sub_only','3');
          const stableNode=row===c.shadowRoot.querySelector('[data-sub-entry="0"]')&&row.textContent.includes('3')&&c.shadowRoot.activeElement===row&&updates===openBefore;
          arrow.click();
          push('sensor.hum','63');const cross=c._els.btn1.t.textContent.includes('63');
          push('sensor.co2','1500');const alarm=c._els.alarmtext.mq.textContent.includes('63')&&!c._els.alarmtext.el.classList.contains('hidden');
          push('sensor.hum','71');const placeholder=c._els.alarmtext.mq.textContent.includes('71');
          push('light.living_room','on',{rgb_color:[0,100,200]});
          const accent=c._els.switches.el.style.getPropertyValue('--c').replaceAll(' ','')==='rgb(0,100,200)';
          const snap=()=>Object.fromEntries(Object.entries(c._els).filter(([id,e])=>!e.el.classList.contains('hidden')).map(([id,e])=>[id,[e.ic?.icon,e.t.textContent,e.el.style.getPropertyValue('--c'),e.el.style.gridRow,e.el.style.gridColumn,e.el.style.width,e.el.style.marginInlineStart]]));
          let equal=true;
          for(const [id,state,attrs] of [
            ['binary_sensor.window_terrace','off',{}],['lock.side_door','unlocked',{}],
            ['switch.tv_socket','off',{}],['cover.blind_left','closed',{current_position:0}],
            ['sensor.batt_remote','80',{}],['sensor.hall_temp','22',{}],
            ['vacuum.roborock','docked',{battery_level:91}],['media_player.apple_tv','paused',{media_title:'New title'}],
            ['binary_sensor.presence','off',{}],['climate.heating','heat',{current_temperature:25}],
            ['sensor.co2','700',{}],['light.living_room','off',{}]]){
            push(id,state,attrs);const partial=JSON.stringify(snap());
            update();if(c._layoutDirty)layout();if(partial!==JSON.stringify(snap()))equal=false;
          }
          c.setConfig({...config,low_performance_mode:true});c.hass=hh;
          push('sensor.co2','1500');await frame();
          const css=e=>getComputedStyle(e);
          const staticAlarm=c._alarmCard.classList.contains('on')&&css(c._alarmCard).animationName==='none'&&Number(css(c._alarmCard).opacity)>0;
          const noMarquee=css(c._els.alarmtext.mq).animationName==='none'&&css(c._els.alarmtext.mq).textOverflow==='ellipsis';
          const noLight=css(c._fill).transitionDuration==='0s';
          c._els.temp.el.querySelector('.rsc-sub-arrow').click();
          const noMenu=css(c._subPanel).animationName==='none';c._closeSubmenu();
          c.setConfig({...config,low_performance_mode:true,power_confirm_mode:'code',power_confirm_code:'0123'});
          c.hass=hh;c._run(c._actionFor('power','tap'),'power');
          const pinMode=c._dlgEl.classList.contains('rsc-low');
          for(const key of '9999')c._pinKey(key);const noWrong=calls.length===0;
          for(const key of '0123')c._pinKey(key);const correct=calls.length===1;
          const ed=document.createElement('roompilot-card-editor');document.body.append(ed);ed.hass=hh;ed.setConfig(config);
          const form=Array.from(ed.querySelectorAll('ha-form')).find(f=>JSON.stringify(f.schema).includes('"low_performance_mode"'));
          const before=form.data.low_performance_mode===false;
          form.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...form.data,low_performance_mode:true}}}));
          const enabled=ed._cfg.low_performance_mode===true;
          form.dispatchEvent(new CustomEvent('value-changed',{detail:{value:{...form.data,low_performance_mode:false}}}));
          const disabled=!ed._cfg.low_performance_mode;ed.remove();
          return {selective,closedNoUpdate,stableNode,cross,alarm,placeholder,accent,equal,staticAlarm,noMarquee,noLight,noMenu,pinMode,noWrong,correct,before,enabled,disabled};
        }""")
        for name, keys in [
            ("Temperature update touches only its element, no layout or collection",["selective"]),
            ("Closed submenu does no rendering; open submenu preserves DOM and focus",["closedNoUpdate","stableNode"]),
            ("Cross-entity text, alarm placeholders and accent dependencies",["cross","alarm","placeholder","accent"]),
            ("Selective DOM matches full render for mixed state updates",["equal"]),
            ("Low mode disables decoration but preserves visible alarms",["staticAlarm","noMarquee","noLight","noMenu"]),
            ("Low mode preserves PIN confirmation",["pinMode","noWrong","correct"]),
            ("Editor enables and disables low mode, default off",["before","enabled","disabled"])]:
            check(name,all(result[k] for k in keys),str(result))
        q.close()

        section("Performance-Schutz")
        pf = pg.evaluate(PERF_JS)
        check("Fremde Entität löst kein Update aus", pf["callsIrrelevant"] == 0, str(pf))
        check("Relevante Entität löst genau ein Update aus", pf["callsRelevant"] == 1, str(pf))
        pg.close()
        b.close()


if __name__ == "__main__":
    test_files()
    run_browser()
    print("\n" + ("ALLE PRÜFUNGEN BESTANDEN" if not fails else f"{len(fails)} PRÜFUNG(EN) FEHLGESCHLAGEN: " + "; ".join(fails)))
    sys.exit(1 if fails else 0)
