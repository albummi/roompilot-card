/*
 * RoomPilot v1.1.0-dev
 * Raumkarte für Home Assistant: Licht-Balken, Sensoren, Fenster/Türen, Schlösser, Schalter, Rollos,
 * Batterien, Offline-Geräte, Mediaplayer, Personen, Alarme, Ein/Aus-Button und 5 freie Buttons in einem Raster.
 * Komplett über den GUI-Editor konfigurierbar. Eine Datei, keine Abhängigkeiten.
 *
 * Inspiriert von navroom-card (smarthomebutbetter), status-card (xBourner) und button-card (RomRider).
 */
(() => {
  const VERSION = "1.1.0-dev";

  /* ---------- Elemente ---------- */
  const ELS = ["icon", "name", "power", "light", "temp", "humidity", "co2", "openings", "locks", "switches", "covers", "batteries", "offline", "vacuum", "media", "nowplaying", "presence"];
  for (let i = 1; i <= 5; i++) ELS.push(`btn${i}`);
  for (let i = 1; i <= 5; i++) ELS.push(`alarm${i}`);
  ELS.push("alarmtext");
  const IDS = ELS;
  // Standard-Reihenfolge unter der Kopfzeile (Icon, Name, Ein/Aus sind fest in Zeile 1)
  const FLOW = ["nowplaying", "light", "temp", "humidity", "co2", "openings", "locks", "switches", "covers", "batteries", "offline", "vacuum", "media", "presence", "btn1", "btn2", "btn3", "btn4", "btn5", "alarm1", "alarm2", "alarm3", "alarm4", "alarm5"];
  const SENSOR_GROUPS = ["temp","humidity","co2"];
  const AVG_DEFAULT = ["light",...SENSOR_GROUPS];
  const AVG_GROUPS = [...AVG_DEFAULT,"covers","batteries","vacuum"];
  const GROUPABLE = ["light", ...SENSOR_GROUPS];
  const SINGLE = ["media"];
  const ownEntities = (c, id) => arr(SINGLE.includes(id) ? c[`${id}_entity`] : c[`${id}_entities`] ?? (GROUPABLE.includes(id) ? c[`${id}_entity`] : undefined));
  const LISTS = ["openings", "locks", "switches", "covers", "batteries", "offline", "vacuum"];
  const ACTIVE = ["on", "playing", "cleaning", "open", "unlocked", "heat", "cool", "home", "active", "returning"];
  const BAD = ["unavailable", "unknown"];
  // Standardwerte (der Editor zeigt sie vorausgefüllt an und speichert sie nicht)
  const DEFMODE = { vacuum: "value", light: "value", temp: "value", humidity: "value", co2: "value", openings: "value", locks: "value", presence: "value" };
  const DEFVIS = { batteries: "active", offline: "active" };
  const DEFTHR = { co2: { warn: 1000, alarm: 1500 } };
  const WORDS = ["vacuum", "light", "power", "switches", "openings", "locks", "covers", "batteries", "offline", "presence"]; // Wörter für Anzahl-Texte stehen in den Sprachdateien (word.<id>.on / .off)
  const SORT_DEFAULT = { openings: "state", locks: "state", switches: "manual", covers: "manual" };
  const TRUE_V = ["on", "true", "open", "home", "playing", "unlocked", "detected", "active"];
  const FALSE_V = ["off", "false", "closed", "not_home", "locked", "clear", "idle", "inactive"];

  const DIM = "var(--secondary-text-color)";
  const ERR = "var(--error-color,#f44336)";
  const OK = "var(--success-color,#4caf50)";
  const WARN = "var(--warning-color,#ffa600)";
  const INFO = "var(--info-color,#2196f3)";

  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const num = (v, d) => {
    const n = Number(v);
    return v !== undefined && v !== null && v !== "" && Number.isFinite(n) ? n : d;
  };
  const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const domain = (id) => id.split(".")[0];
  const groupMembers = st => [...new Set((Array.isArray(st?.attributes?.entity_id)?st.attributes.entity_id:[]).filter(id=>typeof id==="string"&&/^[a-z0-9_]+\.[a-z0-9_]+$/i.test(id)&&id!==st.entity_id))];
  // Style presets are independent of layout and entity state (FlexButton-inspired).
  const STYLE_PRESETS=["default","glass","shadow","gradient","accent","accent_shadow"];
  const STYLE_THEMES=["default","ios","minimal","neon","dark","warm"];
  const STYLE_PALETTES={ios:["rgba(180,200,230,.16)","rgba(255,255,255,.5)"],minimal:["rgba(128,128,128,.08)","rgba(128,128,128,.25)"],neon:["rgba(82,40,130,.2)","#a779ff"],dark:["#232832","#434b5b"],warm:["rgba(230,160,80,.18)","#e7b77b"]};
  const STYLE_KEYS=["style","theme","blur","shadow","accent","start","end","angle","opacity","border"];
  const styleConfig=(c,p)=>Object.fromEntries(STYLE_KEYS.filter(k=>c[p+k]!=null&&c[p+k]!=="").map(k=>[k,c[p+k]]));
  function applySurface(el,d,low,card=false){
    const style=STYLE_PRESETS.includes(d.style)?d.style:"default",theme=STYLE_THEMES.includes(d.theme)?d.theme:"default";
    if(style==="default"&&theme==="default")return;
    const palette=STYLE_PALETTES[theme]||[];
    const color=(v,f)=>typeof v==="string"&&v.length<=120&&globalThis.CSS?.supports("color",v)?v:f;
    el.dataset.surfaceStyle=style;el.dataset.surfaceTheme=theme;
    const values={fill:palette[0]||(style==="glass"?"color-mix(in srgb,var(--primary-text-color) 20%,transparent)":card?"var(--ha-card-background,var(--card-background-color,#fff))":"color-mix(in srgb,var(--primary-text-color) 8%,transparent)"),accent:color(d.accent,palette[1]||"var(--primary-color,#6a9de8)"),start:color(d.start,"#7851b8"),end:color(d.end,"#2167a9"),angle:clamp(num(d.angle,135),0,360)+"deg",blur:(low?0:clamp(num(d.blur,12),0,30))+"px",shadow:(low?0:clamp(num(d.shadow,12),0,30))+"px",opacity:clamp(num(d.opacity,100),0,100)+"%",border:clamp(num(d.border,2),0,4)+"px"};
    for(const [k,v] of Object.entries(values))el.style.setProperty("--rp-surface-"+k,v);
  }

  // Dialoge übernehmen die Kartenoberfläche, nicht den separaten Button-Stil.
  const inheritDialogDesign=c=>c.dialog_inherit_design!==false;
  function applyDialogSurface(el,c){
    if(!el||!inheritDialogDesign(c))return;
    applySurface(el,styleConfig(c,"card_design_"),c.low_performance_mode===true,true);
    if(!el.dataset.surfaceStyle)return;
    el.setAttribute("data-rp-dialog","");
    el.toggleAttribute("data-rp-dialog-low",c.low_performance_mode===true);
    if(el.dataset.surfaceStyle==="gradient"){
      // Bei hellen benutzerdefinierten Hex-Verläufen dunkle neutrale Texte verwenden.
      const d=styleConfig(c,"card_design_"),luminance=value=>{
        const m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
        if(!m)return null;
        const h=m[1].length===3?[...m[1]].map(x=>x+x).join(""):m[1];
        const channels=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
        return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
      };
      const a=luminance(d.start||"#7851b8"),b=luminance(d.end||"#2167a9");
      if(a!==null&&b!==null&&Math.min(a,b)>.36){
        el.style.setProperty("--rp-dialog-gradient-text","#17202d");
        el.style.setProperty("--rp-dialog-gradient-secondary","#344152");
        el.style.setProperty("--rp-dialog-gradient-divider","#17202d45");
      }
    }
  }
  const DIALOG_NATIVE_VARS=["--card-background-color","--ha-card-background","--primary-text-color","--secondary-text-color","--divider-color","--primary-color","--text-primary-color","--error-color","--ha-card-border-radius","--paper-font-body1_-_font-family"];
  function syncDialogNativeTheme(overlay,owner,c){
    if(!overlay||!inheritDialogDesign(c))return;
    const computed=getComputedStyle(owner);
    for(const key of DIALOG_NATIVE_VARS){
      const value=computed.getPropertyValue(key).trim();
      if(value)overlay.style.setProperty(key,value);else overlay.style.removeProperty(key);
    }
    const design=styleConfig(c,"card_design_");
    overlay.toggleAttribute("data-rp-dialog-glass",design.style==="glass");
    overlay.toggleAttribute("data-rp-dialog-themed",(STYLE_PRESETS.includes(design.style)&&design.style!=="default")||(STYLE_THEMES.includes(design.theme)&&design.theme!=="default"));
  }
  const DIALOG_SURFACE_CSS = `
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog]{
      --rp-dialog-base:var(--ha-card-background,var(--card-background-color,#fff));
      --rp-dialog-tint:color-mix(in srgb,var(--rp-surface-fill) var(--rp-surface-opacity),transparent);
      background:var(--rp-dialog-base);
      background:linear-gradient(var(--rp-dialog-tint),var(--rp-dialog-tint)),var(--rp-dialog-base);
      color:var(--primary-text-color,#222);
      border-color:color-mix(in srgb,var(--rp-surface-accent) 40%,var(--divider-color,#8883));
    }
    .rsc-p[data-rp-dialog][data-surface-style=default]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--rp-surface-accent) 40%,transparent)}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-theme=dark]{
      --rp-dialog-base:#232832;--primary-text-color:#f1f3f8;--secondary-text-color:#c4cbd7;
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog]:not([data-surface-theme=default]){
      --divider-color:color-mix(in srgb,var(--rp-surface-accent) 35%,transparent);
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass]{
      --rp-dialog-tint:color-mix(in srgb,var(--rp-surface-fill) min(30%,var(--rp-surface-opacity)),transparent);
      background:color-mix(in srgb,var(--rp-dialog-base) 82%,transparent);
      background:linear-gradient(145deg,#ffffff22,transparent 70%),linear-gradient(var(--rp-dialog-tint),var(--rp-dialog-tint)),color-mix(in srgb,var(--rp-dialog-base) 65%,transparent);
      -webkit-backdrop-filter:blur(var(--rp-surface-blur));backdrop-filter:blur(var(--rp-surface-blur));
      box-shadow:inset 0 1px 0 #ffffff66,inset 0 0 0 max(1px,var(--rp-surface-border)) color-mix(in srgb,var(--rp-surface-accent) 45%,transparent);
    }
    @supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
      :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass]{
        background:linear-gradient(145deg,#ffffff22,transparent 70%),linear-gradient(var(--rp-dialog-tint),var(--rp-dialog-tint)),color-mix(in srgb,var(--rp-dialog-base) 85%,transparent);
      }
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=shadow]{
      box-shadow:inset 0 1px 2px #ffffff38,0 6px var(--rp-surface-shadow) color-mix(in srgb,var(--primary-text-color,#222) 26%,#0007);
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=gradient]{
      background:linear-gradient(var(--rp-surface-angle),color-mix(in srgb,var(--rp-surface-start) var(--rp-surface-opacity),transparent),color-mix(in srgb,var(--rp-surface-end) var(--rp-surface-opacity),transparent)),var(--rp-dialog-base);
      --primary-text-color:var(--rp-dialog-gradient-text,#fff);--secondary-text-color:var(--rp-dialog-gradient-secondary,#f0f0f0);--divider-color:var(--rp-dialog-gradient-divider,#ffffff45);color:var(--primary-text-color);
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=accent]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent)}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=accent_shadow]{
      box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent),0 0 var(--rp-surface-shadow) color-mix(in srgb,var(--rp-surface-accent) 65%,transparent);
    }
    .rsc-ov[data-rp-dialog-themed]{padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
    .rsc-ov[data-rp-dialog-glass]{background:rgba(0,0,0,.32)}
    .rsc-p[data-rp-dialog] .rsc-light-all{background:inherit}
    .rsc-p[data-rp-dialog] .rsc-vac-fan select{background:var(--rp-dialog-base)}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-rp-dialog-low]{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-rp-dialog-low][data-surface-style=glass]{
      background:linear-gradient(145deg,#ffffff22,transparent 70%),linear-gradient(var(--rp-dialog-tint),var(--rp-dialog-tint)),color-mix(in srgb,var(--rp-dialog-base) 85%,transparent);
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-rp-dialog-low][data-surface-style=shadow]{box-shadow:inset 0 1px 0 #ffffff38,0 2px 3px #0005!important}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-rp-dialog-low][data-surface-style=accent_shadow]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent),0 0 2px var(--rp-surface-accent)!important}
    @supports not (background:color-mix(in srgb,black,white)){
      :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass]{
        background:rgba(255,255,255,.85);--primary-text-color:#222;--secondary-text-color:#555;color:var(--primary-text-color);
      }
      :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass][data-surface-theme=dark]{
        background:rgba(35,40,50,.85);--primary-text-color:#f1f3f8;--secondary-text-color:#c4cbd7;
      }
      @media(prefers-color-scheme:dark){
        :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass]{
          background:rgba(35,40,50,.85);--primary-text-color:#f1f3f8;--secondary-text-color:#c4cbd7;
        }
      }
    }
  `;
  /* ---------- Sprachen ---------- */
  // Wird beim Bauen (tools/build.py) aus translations/*.json eingesetzt: { de: {...}, en: {...}, es: {...}, it: {...} }
  const I18N = {"de":{"a.attribute":"Attribut (leer = Zustand der Entität)","a.color":"Alarmfarbe (leer = rot)","a.effect":"Effekt","a.entity":"Entität","a.from":"Von","a.icon":"Icon","a.show":"Anzeige bei Alarm","a.text":"Alarmtext","a.to":"Bis","a.trigger":"Alarm-Trigger","a.value":"Grenzwert","ago.day":"vor {n} Tagen","ago.hour":"vor {n} Std.","ago.min":"vor {n} Min.","ago.now":"gerade eben","align.center":"Mitte","align.left":"Links","align.right":"Rechts","b.color":"Farbe bei aktivem Zustand","b.entity":"Entität (optional, bestimmt den Zustand)","b.icon":"Icon","card.desc":"Raumkarte mit Licht-Balken, Sensoren, Fenstern/Türen, Schlössern, Schaltern, Rollos, Batterien, Offline-Geräten, Alarmen und Zusatz-Buttons","disp.icon":"Nur Icon","disp.icon_text":"Icon und Text","disp.icon_text_plain":"Icon und Text, ohne Hintergrund","disp.text":"Nur Text","disp.text_plain":"Nur Text, ohne Hintergrund","dlg.batteries":"Batterien","dlg.covers":"Rollos","dlg.locks":"Schlösser","dlg.offline":"Offline-Geräte","dlg.openings":"Fenster und Türen","dlg.power":"Ein/Aus","dlg.switches":"Schalter","ed.add_alarm":"Alarm hinzufügen","ed.add_button":"Button hinzufügen","ed.alarm_n":"Alarm {n}","ed.button_n":"Button {n}","ed.del_alarm":"Alarm löschen","ed.del_button":"Button löschen","ed.donate":"RoomPilot mit einer Spende unterstützen","ed.donate_sub":"RoomPilot ist kostenlos. Wenn es dein Dashboard besser macht, freue ich mich über eine kleine Spende.","ed.no_alarm":"Noch kein Alarm. Mit „Alarm hinzufügen“ kannst du bis zu 5 anlegen.","ed.no_button":"Noch kein Button. Mit „Button hinzufügen“ kannst du bis zu 5 anlegen.","ed.order_hint":"Zeile 1 beginnt immer mit dem Raum-Icon und dem Namen und endet mit dem Ein/Aus-Button. Icons, die du in Zeile 1 legst, stehen dazwischen. Alles andere beginnt ab Zeile 2 in dieser Reihenfolge. Per Ziehen oder mit den Pfeilen änderst du die Reihenfolge. „Auto“ heißt: einfach der Reihe nach.","effect.pulse":"Pulsierend","effect.static":"Dauerhaft","el.alarmtext":"Alarmtext","el.batteries":"Batterien","el.co2":"CO2","el.covers":"Rollos","el.humidity":"Luftfeuchte","el.icon":"Raum-Icon","el.light":"Licht","el.locks":"Schlösser","el.media":"Mediaplayer","el.name":"Name","el.nowplaying":"Now Playing","el.offline":"Offline-Geräte","el.openings":"Fenster / Türen","el.power":"Ein/Aus-Button","el.presence":"Personen","el.switches":"Schalter","el.temp":"Temperatur","f.accent_fallback":"Standardfarbe Balken (R,G,B)","f.area":"Bereich","f.bar_opacity":"Deckkraft des Balkens","f.batteries_limit":"Batterie-Grenze in % (Standard 10)","f.column_width":"Spaltenbreite (px, Standard 44, 0 = Breite aufteilen)","f.columns":"Max. Spalten (0 = so viele wie passen)","f.dialog_timeout":"Dialoge automatisch schließen nach (Sekunden, 0 = nie)","f.gap":"Abstand zwischen Icons (px)","f.gap_x":"Abstand horizontal (px, leer = Abstand)","f.gap_y":"Abstand vertikal (px, leer = Abstand)","f.grid_align":"Ausrichtung bei fester Spaltenbreite","f.header_align":"Ausrichtung der Icons in Zeile 1","f.icon":"Raum-Icon (leer = Icon des Bereichs)","f.icon_hide":"Raum-Icon ausblenden","f.icon_size":"Icongröße (px)","f.media_nowplaying":"Zusätzlich Zeile „Now playing“ anzeigen","f.media_nowplaying_label":"Text vor dem Titel","f.name":"Anzeigename (leer = Name des Bereichs)","f.name_hide":"Name ausblenden","f.name_size":"Namensgröße (px)","f.name_span":"Namensbreite (Spalten)","f.padding":"Innenabstand (px)","f.power_confirm":"Bestätigungsdialog vor dem Schalten","f.power_entities":"Entitäten für Ein/Aus","f.radius":"Eckenradius (px, leer = Theme)","f.row_height":"Zeilenhöhe (px)","h.alarm_attribute":"Z. B. temperature, current_temperature, volume_level (in %)","h.alarm_text":"Platzhalter: {value}, {limit}, {name}, {sensor.xyz} (Zustand), {sensor.xyz|attribut}","h.column_width":"Alle Icons haben diese feste Breite. Wie viele Spalten es gibt, richtet sich nach der Kartenbreite.","h.columns":"Obergrenze für die Anzahl der Spalten.","h.exclude":"Entitäten aus dem Bereich, die nicht verwendet werden sollen.","h.gap":"Fester Abstand zwischen den Icons.","h.include":"Werden zu den im Bereich gefundenen Entitäten hinzugefügt. Bei Einzelwerten haben sie Vorrang.","h.media_nowplaying_label":"Z. B. „Now playing“. Danach folgen App, Interpret und Titel.","h.name_span":"Nur bei fester Namensbreite.","mode.count_of":"Anzahl aktiv von gesamt (z. B. 2/3 an)","mode.count_off":"Anzahl inaktiv (z. B. 1 aus)","mode.count_on":"Anzahl aktiv (z. B. 2 an)","mode.entity":"Zustand einer anderen Entität","mode.manual":"Manueller Text","mode.title":"Name der Entität","mode.value":"Wert / Status","order.nowplaying":"Now Playing (eigene Zeile)","row.auto":"Auto","row.n":"Zeile {n}","rt.cancel":"Abbrechen","rt.close":"Schließen","rt.closed":"Geschlossen","rt.confirm":"Bestätigen","rt.confirm_off":"Wirklich ausschalten?","rt.confirm_on":"Wirklich einschalten?","rt.confirm_title":"Bestätigen","rt.invalid":"Ungültige Konfiguration","rt.last_seen":"zuletzt gesehen {ago}","rt.lock":"Verriegeln","rt.none":"Keine Einträge.","rt.nowplaying_label":"Now playing","rt.off":"Aus","rt.on":"An","rt.open":"Offen","rt.paused":"Pausiert","rt.unavailable":"nicht verfügbar","rt.unlock":"Entriegeln","s.display":"Darstellung","s.double_tap_action":"Aktion bei Doppeltippen","s.entities":"Entitäten","s.entity":"Entität","s.exclude":"Ausschließen (Entitäten aus dem Bereich, die nicht genutzt werden)","s.hold_action":"Aktion bei Halten","s.include":"Zusätzlich einbeziehen (weitere Entitäten)","s.sort":"Sortierung im Dialog","s.source":"Entitäten-Auswahl","s.span":"Breite (Spalten)","s.tap_action":"Aktion bei Tippen","s.text":"Manueller Text","s.text_entity":"Entität für den Text","s.text_mode":"Was steht im Text?","s.visibility":"Anzeige","sec.actions":"Aktionen","sec.alarms":"Alarme","sec.bar":"Klick auf die Karte (Balken)","sec.buttons":"Zusatz-Buttons","sec.design":"Aussehen","sec.general":"Allgemein","sec.look":"Aussehen","sec.more":"Weitere Abstände und Größen","sec.order":"Reihenfolge und Zeilen","sec.roomicon":"Klick auf das Raum-Icon","show.card":"Ganze Karte","show.card_icon":"Ganze Karte und Icon","show.card_text":"Ganze Karte und Text","show.card_text_icon":"Ganze Karte, Text und Icon","show.icon":"Icon im Raster","show.icon_big":"Großes Icon","show.text":"Nur Text","show.text_icon":"Text und Icon","sort.alpha":"Alphabetisch","sort.manual":"Manuell (Reihenfolge der Auswahl)","sort.recent":"Zuletzt benutzt","sort.state":"Nach Status","src.auto":"Automatisch (aus dem Bereich)","src.manual":"Manuell (nur die gewählten Entitäten)","trig.above":"Wert höher als","trig.below":"Wert niedriger als","trig.false":"Falsch (off, false, geschlossen …)","trig.outside":"Wert nicht zwischen","trig.true":"Wahr (on, true, offen …)","vis.active":"Nur anzeigen, wenn aktiv","vis.always":"Immer anzeigen","vis.hidden":"Ausblenden","word.batteries.off":"ok","word.batteries.on":"schwach","word.covers.off":"zu","word.covers.on":"offen","word.locks.off":"verriegelt","word.locks.on":"entriegelt","word.offline.off":"online","word.offline.on":"offline","word.openings.off":"zu","word.openings.on":"offen","word.power.off":"aus","word.power.on":"an","word.presence.off":"abwesend","word.presence.on":"anwesend","word.switches.off":"aus","word.switches.on":"an","f.name_width":"Namensbreite","namew.auto":"Voller Name, Icons rücken bei Platzmangel weiter","namew.fixed":"Feste Spalten, Name darf abgeschnitten werden","dlg.light":"Lampen","dlg.temp":"Temperatur","dlg.humidity":"Luftfeuchte","dlg.co2":"CO₂","rt.all_lights":"Alle Lampen","rt.brightness":"Helligkeit","word.light.on":"an","word.light.off":"aus","f.power_confirm_mode":"Bestätigung","confirm.none":"Keine","confirm.dialog":"Dialog","confirm.slide":"Schieben","confirm.code":"PIN-Code","confirm.hold":"Halten","f.power_confirm_code":"PIN-Code","f.power_confirm_seconds":"Haltedauer (Sekunden)","h.power_confirm_code":"Schützt nur vor versehentlichem Tippen. Der Code steht im Klartext in der Konfiguration.","rt.slide":"Zum Bestätigen schieben","rt.enter_code":"Code eingeben","rt.code_wrong":"Falscher Code","rt.delete":"Löschen","el.vacuum":"Saugroboter","dlg.vacuum":"Saugroboter","mode.battery":"Akkustand","mode.fan":"Saugstufe","vac.cleaning":"Reinigt","vac.returning":"Kehrt zurück","vac.docked":"An Station","vac.paused":"Pausiert","vac.idle":"Bereit","vac.error":"Fehler","vac.start":"Starten","vac.pause":"Pause","vac.stop":"Stopp","vac.return_to_base":"Zur Station","vac.locate":"Orten","vac.battery":"Akku","vac.fan":"Saugstufe","word.vacuum.on":"aktiv","word.vacuum.off":"inaktiv","sec.submenus":"Untermenüs","rt.submenu":"Untermenü öffnen","ed.submenu_n":"Eintrag {n}","ed.add_submenu":"Eintrag hinzufügen","ed.del_submenu":"Eintrag löschen","sub.icon":"Symbol","sub.label":"Beschriftung","sub.entity":"Entität","sub.active_state":"Aktiver Zustand (genau, optional)","sub.color":"Aktive Farbe","sub.action":"Aktion","f.low_performance_mode":"Ressourcensparmodus","h.low_performance_mode":"Reduziert Animationen und Laufschrift. Alarme bleiben sichtbar, Steuerung und Bestätigungen bleiben vollständig aktiv.","f.light_color_control":"Farbsteuerung anzeigen","h.light_color_control":"Farbe und Farbtemperatur im Lichtdialog anzeigen, sofern unterstützt. Standard: aus.","rt.light_color":"Farbe","rt.light_kelvin":"Farbtemperatur","ed.alarmtext_submenu":"Alarmtext-Untermenü","mode.average":"Durchschnitt","s.value_entity":"Entität für Wert / Status","h.temp_value_entity":"Zeigt den Wert einer der ausgewählten Sensor-Entitäten.","h.humidity_value_entity":"Zeigt den Wert einer der ausgewählten Sensor-Entitäten.","h.co2_value_entity":"Zeigt den Wert einer der ausgewählten Sensor-Entitäten.","mode.average_battery":"Durchschnittlicher Akkustand","mode.group_summary":"Gruppenstatus","s.average_entities":"Entitäten für Durchschnitt","rt.light_saturation":"Sättigung","f.light_show_brightness":"Helligkeit anzeigen","h.light_show_brightness":"Standard: an. Zeigt den Helligkeitsregler, sofern unterstützt.","f.light_show_color":"Farbe anzeigen","h.light_show_color":"Standard: aus. Zeigt den Regenbogen-Farbregler, sofern unterstützt.","f.light_show_saturation":"Sättigung anzeigen","h.light_show_saturation":"Standard: aus. Zeigt den Sättigungsregler, sofern unterstützt.","f.light_show_color_temperature":"Farbtemperatur anzeigen","h.light_show_color_temperature":"Standard: aus. Zeigt den Warmweiß-Kaltweiß-Regler, sofern unterstützt.","s.groups_expanded":"Gruppen aufgeklappt anzeigen","h.groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","rt.group_expand":"Gruppe aufklappen: {name} ({count})","rt.group_collapse":"Gruppe zuklappen: {name} ({count})","dlg.groups":"Gruppe","h.power_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.light_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.temp_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.humidity_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.co2_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.openings_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.locks_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.switches_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.covers_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.batteries_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.offline_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.vacuum_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.media_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","h.presence_groups_expanded":"Gruppen beim Öffnen des Dialogs automatisch aufklappen. Standard: aus.","sec.surface":"Oberflächenstil","sec.card_surface":"Kartenoberfläche","sec.button_surface":"Standard-Buttonoberfläche","surface.style":"Stil","surface.theme":"Theme","surface.blur":"Unschärfe (px)","surface.shadow":"Schatten (px)","surface.accent":"Akzentfarbe (CSS)","surface.start":"Verlauf Start (CSS)","surface.end":"Verlauf Ende (CSS)","surface.angle":"Verlaufswinkel (°)","surface.opacity":"Deckkraft (%)","surface.border":"Rahmenstärke (px)","style.inherit":"Übernehmen","style.default":"Standard","style.glass":"Milchglas","style.shadow":"Schatten","style.gradient":"Farbverlauf","style.accent":"Akzent","style.accent_shadow":"Akzentschatten","theme.default":"Standard","theme.ios":"iOS","theme.minimal":"Minimalistisch","theme.neon":"Neon","theme.dark":"Dunkel","theme.warm":"Warm","theme.inherit":"Übernehmen","f.gap_mode":"Abstandsmodus","gapmode.uniform":"Einheitlich","gapmode.separate":"Horizontal / vertikal","sec.performance":"Performance","sec.elements":"Elemente","sec.climate":"Raumklima","sec.monitoring":"Geräteüberwachung","sec.dialog":"Dialog-Einstellungen","sec.lightbar":"Lichtbalken","sec.preview":"Live-Designvorschau","effect.frame":"Laufrahmen","a.frame_width":"Rahmenstärke (px)","a.frame_duration":"Umlaufdauer (s)","a.frame_length":"Leuchtender Abschnitt (%)","a.frame_glow":"Leuchteffekt","f.dialog_inherit_design":"Design auf Dialoge übertragen","h.dialog_inherit_design":"Übernimmt den globalen Designstil und das gewählte Farbtheme für alle RoomPilot-eigenen Dialoge und Untermenüs."},"en":{"a.attribute":"Attribute (empty = state of the entity)","a.color":"Alarm color (empty = red)","a.effect":"Effect","a.entity":"Entity","a.from":"From","a.icon":"Icon","a.show":"Display on alarm","a.text":"Alarm text","a.to":"To","a.trigger":"Alarm trigger","a.value":"Limit","ago.day":"{n} days ago","ago.hour":"{n} h ago","ago.min":"{n} min ago","ago.now":"just now","align.center":"Center","align.left":"Left","align.right":"Right","b.color":"Color when active","b.entity":"Entity (optional, sets the state)","b.icon":"Icon","card.desc":"Room card with light bar, sensors, windows/doors, locks, switches, covers, batteries, offline devices, alarms and custom buttons","disp.icon":"Icon only","disp.icon_text":"Icon and text","disp.icon_text_plain":"Icon and text, without background","disp.text":"Text only","disp.text_plain":"Text only, without background","dlg.batteries":"Batteries","dlg.covers":"Shutters / covers","dlg.locks":"Locks","dlg.offline":"Offline devices","dlg.openings":"Windows and doors","dlg.power":"On/Off","dlg.switches":"Switches","ed.add_alarm":"Add alarm","ed.add_button":"Add button","ed.alarm_n":"Alarm {n}","ed.button_n":"Button {n}","ed.del_alarm":"Delete alarm","ed.del_button":"Delete button","ed.donate":"Support RoomPilot with a donation","ed.donate_sub":"RoomPilot is free. If it makes your dashboard better, a small donation is very welcome.","ed.no_alarm":"No alarm yet. Use \"Add alarm\" to create up to 5.","ed.no_button":"No button yet. Use \"Add button\" to create up to 5.","ed.order_hint":"Row 1 always starts with the room icon and the name and ends with the On/Off button. Icons you put in row 1 sit in between. Everything else starts at row 2 in this order. Drag or use the arrows to change the order. \"Auto\" means: simply one after the other.","effect.pulse":"Pulsing","effect.static":"Steady","el.alarmtext":"Alarm text","el.batteries":"Batteries","el.co2":"CO2","el.covers":"Shutters / covers","el.humidity":"Humidity","el.icon":"Room icon","el.light":"Light","el.locks":"Locks","el.media":"Media player","el.name":"Name","el.nowplaying":"Now playing","el.offline":"Offline devices","el.openings":"Windows / doors","el.power":"On/Off button","el.presence":"People","el.switches":"Switches","el.temp":"Temperature","f.accent_fallback":"Default bar color (R,G,B)","f.area":"Area","f.bar_opacity":"Bar opacity","f.batteries_limit":"Battery limit in % (default 10)","f.column_width":"Column width (px, default 44, 0 = share the width)","f.columns":"Max. columns (0 = as many as fit)","f.dialog_timeout":"Close dialogs automatically after (seconds, 0 = never)","f.gap":"Spacing between icons (px)","f.gap_x":"Horizontal spacing (px, empty = spacing)","f.gap_y":"Vertical spacing (px, empty = spacing)","f.grid_align":"Alignment with fixed column width","f.header_align":"Alignment of the icons in row 1","f.icon":"Room icon (empty = area icon)","f.icon_hide":"Hide room icon","f.icon_size":"Icon size (px)","f.media_nowplaying":"Also show a \"Now playing\" row","f.media_nowplaying_label":"Text before the title","f.name":"Display name (empty = area name)","f.name_hide":"Hide name","f.name_size":"Name size (px)","f.name_span":"Name width (columns)","f.padding":"Inner padding (px)","f.power_confirm":"Ask for confirmation before switching","f.power_entities":"Entities for On/Off","f.radius":"Corner radius (px, empty = theme)","f.row_height":"Row height (px)","h.alarm_attribute":"E.g. temperature, current_temperature, volume_level (in %)","h.alarm_text":"Placeholders: {value}, {limit}, {name}, {sensor.xyz} (state), {sensor.xyz|attribute}","h.column_width":"All icons have this fixed width. The number of columns follows the card width.","h.columns":"Upper limit for the number of columns.","h.exclude":"Entities from the area that should not be used.","h.gap":"Fixed spacing between the icons.","h.include":"Added to the entities found in the area. For single values, included entities are preferred.","h.media_nowplaying_label":"E.g. \"Now playing\". App, artist and title follow.","h.name_span":"Only used with fixed name width.","mode.count_of":"Active of total (e.g. 2/3 on)","mode.count_off":"Inactive count (e.g. 1 off)","mode.count_on":"Active count (e.g. 2 on)","mode.entity":"State of another entity","mode.manual":"Manual text","mode.title":"Entity name","mode.value":"Value / state","order.nowplaying":"Now playing (own row)","row.auto":"Auto","row.n":"Row {n}","rt.cancel":"Cancel","rt.close":"Close","rt.closed":"Closed","rt.confirm":"Confirm","rt.confirm_off":"Really switch off?","rt.confirm_on":"Really switch on?","rt.confirm_title":"Confirm","rt.invalid":"Invalid configuration","rt.last_seen":"last seen {ago}","rt.lock":"Lock","rt.none":"No entries.","rt.nowplaying_label":"Now playing","rt.off":"Off","rt.on":"On","rt.open":"Open","rt.paused":"Paused","rt.unavailable":"unavailable","rt.unlock":"Unlock","s.display":"Display","s.double_tap_action":"Double tap action","s.entities":"Entities","s.entity":"Entity","s.exclude":"Exclude (entities from the area to ignore)","s.hold_action":"Hold action","s.include":"Also include (additional entities)","s.sort":"Sorting in the dialog","s.source":"Entity selection","s.span":"Width (columns)","s.tap_action":"Tap action","s.text":"Manual text","s.text_entity":"Entity for the text","s.text_mode":"What does the text show?","s.visibility":"Visibility","sec.actions":"Actions","sec.alarms":"Alarms","sec.bar":"Click on the card (bar)","sec.buttons":"Custom buttons","sec.design":"Appearance","sec.general":"General","sec.look":"Appearance","sec.more":"More spacing and sizes","sec.order":"Order and rows","sec.roomicon":"Click on the room icon","show.card":"Whole card","show.card_icon":"Whole card and icon","show.card_text":"Whole card and text","show.card_text_icon":"Whole card, text and icon","show.icon":"Icon in the grid","show.icon_big":"Large icon","show.text":"Text only","show.text_icon":"Text and icon","sort.alpha":"Alphabetical","sort.manual":"Manual (order of selection)","sort.recent":"Recently used","sort.state":"By state","src.auto":"Automatic (from the area)","src.manual":"Manual (only the entities listed)","trig.above":"Value higher than","trig.below":"Value lower than","trig.false":"False (off, false, closed ...)","trig.outside":"Value not between","trig.true":"True (on, true, open ...)","vis.active":"Only show when active","vis.always":"Always show","vis.hidden":"Hide","word.batteries.off":"ok","word.batteries.on":"low","word.covers.off":"closed","word.covers.on":"open","word.locks.off":"locked","word.locks.on":"unlocked","word.offline.off":"online","word.offline.on":"offline","word.openings.off":"closed","word.openings.on":"open","word.power.off":"off","word.power.on":"on","word.presence.off":"absent","word.presence.on":"present","word.switches.off":"off","word.switches.on":"on","f.name_width":"Name width","namew.auto":"Full name, icons move to the next row if needed","namew.fixed":"Fixed columns, name may be truncated","dlg.light":"Lights","dlg.temp":"Temperature","dlg.humidity":"Humidity","dlg.co2":"CO₂","rt.all_lights":"All lights","rt.brightness":"Brightness","word.light.on":"on","word.light.off":"off","f.power_confirm_mode":"Confirmation","confirm.none":"None","confirm.dialog":"Dialog","confirm.slide":"Slide","confirm.code":"PIN code","confirm.hold":"Hold","f.power_confirm_code":"PIN code","f.power_confirm_seconds":"Hold time (seconds)","h.power_confirm_code":"Only prevents accidental taps. The code is stored in plain text in the configuration.","rt.slide":"Slide to confirm","rt.enter_code":"Enter code","rt.code_wrong":"Incorrect code","rt.delete":"Delete","el.vacuum":"Vacuum","dlg.vacuum":"Robot vacuums","mode.battery":"Battery level","mode.fan":"Fan speed","vac.cleaning":"Cleaning","vac.returning":"Returning","vac.docked":"Docked","vac.paused":"Paused","vac.idle":"Idle","vac.error":"Error","vac.start":"Start","vac.pause":"Pause","vac.stop":"Stop","vac.return_to_base":"Dock","vac.locate":"Locate","vac.battery":"Battery","vac.fan":"Fan speed","word.vacuum.on":"active","word.vacuum.off":"inactive","sec.submenus":"Submenus","rt.submenu":"Open submenu","ed.submenu_n":"Entry {n}","ed.add_submenu":"Add entry","ed.del_submenu":"Delete entry","sub.icon":"Icon","sub.label":"Label","sub.entity":"Entity","sub.active_state":"Active state (exact match, optional)","sub.color":"Active color","sub.action":"Action","f.low_performance_mode":"Low performance mode","h.low_performance_mode":"Reduces animations and scrolling text. Alarms remain visible and controls and confirmations remain fully functional.","f.light_color_control":"Show color controls","h.light_color_control":"Show supported color and color temperature controls in the light dialog. Default: off.","rt.light_color":"Color","rt.light_kelvin":"Color temperature","ed.alarmtext_submenu":"Alarm text submenu","mode.average":"Average","s.value_entity":"Entity for value / status","h.temp_value_entity":"Displays the reading of one of the selected sensor entities.","h.humidity_value_entity":"Displays the reading of one of the selected sensor entities.","h.co2_value_entity":"Displays the reading of one of the selected sensor entities.","mode.average_battery":"Average battery level","mode.group_summary":"Group summary","s.average_entities":"Entities for average","rt.light_saturation":"Saturation","f.light_show_brightness":"Show brightness","h.light_show_brightness":"Default: on. Shows the brightness slider where supported.","f.light_show_color":"Show color","h.light_show_color":"Default: off. Shows the rainbow hue slider where supported.","f.light_show_saturation":"Show saturation","h.light_show_saturation":"Default: off. Shows the saturation slider where supported.","f.light_show_color_temperature":"Show color temperature","h.light_show_color_temperature":"Default: off. Shows the warm-to-cool white slider where supported.","s.groups_expanded":"Show groups expanded","h.groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","rt.group_expand":"Expand group: {name} ({count})","rt.group_collapse":"Collapse group: {name} ({count})","dlg.groups":"Group","h.power_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.light_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.temp_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.humidity_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.co2_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.openings_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.locks_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.switches_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.covers_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.batteries_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.offline_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.vacuum_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.media_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","h.presence_groups_expanded":"Automatically expand groups when opening the dialog. Default: off.","sec.surface":"Surface style","sec.card_surface":"Card surface","sec.button_surface":"Default button surface","surface.style":"Style","surface.theme":"Theme","surface.blur":"Blur (px)","surface.shadow":"Shadow (px)","surface.accent":"Accent color (CSS)","surface.start":"Gradient start (CSS)","surface.end":"Gradient end (CSS)","surface.angle":"Gradient angle (°)","surface.opacity":"Opacity (%)","surface.border":"Outline width (px)","style.inherit":"Inherit","style.default":"Default","style.glass":"Frosted glass","style.shadow":"Shadow","style.gradient":"Gradient","style.accent":"Accent","style.accent_shadow":"Accent shadow","theme.default":"Default","theme.ios":"iOS","theme.minimal":"Minimal","theme.neon":"Neon","theme.dark":"Dark","theme.warm":"Warm","theme.inherit":"Inherit","f.gap_mode":"Spacing mode","gapmode.uniform":"Uniform","gapmode.separate":"Horizontal / vertical","sec.performance":"Performance","sec.elements":"Elements","sec.climate":"Room climate","sec.monitoring":"Device monitoring","sec.dialog":"Dialog controls","sec.lightbar":"Light bar","sec.preview":"Live design preview","effect.frame":"Running border","a.frame_width":"Border width (px)","a.frame_duration":"Lap duration (s)","a.frame_length":"Lit segment (%)","a.frame_glow":"Glow effect","f.dialog_inherit_design":"Apply design to dialogs","h.dialog_inherit_design":"Apply the global card surface style and selected color theme to all RoomPilot dialogs and submenus."},"es":{"a.attribute":"Atributo (vacío = estado de la entidad)","a.color":"Color de alarma (vacío = rojo)","a.effect":"Efecto","a.entity":"Entidad","a.from":"Desde","a.icon":"Icono","a.show":"Visualización en alarma","a.text":"Texto de alarma","a.to":"Hasta","a.trigger":"Disparador de la alarma","a.value":"Límite","ago.day":"hace {n} días","ago.hour":"hace {n} h","ago.min":"hace {n} min","ago.now":"ahora mismo","align.center":"Centro","align.left":"Izquierda","align.right":"Derecha","b.color":"Color cuando está activo","b.entity":"Entidad (opcional, define el estado)","b.icon":"Icono","card.desc":"Tarjeta de habitación con barra de luz, sensores, ventanas/puertas, cerraduras, interruptores, persianas, baterías, dispositivos sin conexión, alarmas y botones personalizados","disp.icon":"Solo icono","disp.icon_text":"Icono y texto","disp.icon_text_plain":"Icono y texto, sin fondo","disp.text":"Solo texto","disp.text_plain":"Solo texto, sin fondo","dlg.batteries":"Baterías","dlg.covers":"Persianas","dlg.locks":"Cerraduras","dlg.offline":"Dispositivos sin conexión","dlg.openings":"Ventanas y puertas","dlg.power":"Encendido/apagado","dlg.switches":"Interruptores","ed.add_alarm":"Añadir alarma","ed.add_button":"Añadir botón","ed.alarm_n":"Alarma {n}","ed.button_n":"Botón {n}","ed.del_alarm":"Eliminar alarma","ed.del_button":"Eliminar botón","ed.donate":"Apoya RoomPilot con una donación","ed.donate_sub":"RoomPilot es gratuito. Si mejora tu panel, una pequeña donación es muy bienvenida.","ed.no_alarm":"Aún no hay alarmas. Con \"Añadir alarma\" puedes crear hasta 5.","ed.no_button":"Aún no hay botones. Con \"Añadir botón\" puedes crear hasta 5.","ed.order_hint":"La fila 1 siempre empieza con el icono de la habitación y el nombre y termina con el botón de encendido/apagado. Los iconos que pongas en la fila 1 quedan en medio. Todo lo demás empieza en la fila 2 en este orden. Arrastra o usa las flechas para cambiar el orden. \"Auto\" significa: uno tras otro.","effect.pulse":"Pulsante","effect.static":"Fijo","el.alarmtext":"Texto de alarma","el.batteries":"Baterías","el.co2":"CO2","el.covers":"Persianas","el.humidity":"Humedad","el.icon":"Icono de la habitación","el.light":"Luz","el.locks":"Cerraduras","el.media":"Reproductor multimedia","el.name":"Nombre","el.nowplaying":"Reproduciendo","el.offline":"Dispositivos sin conexión","el.openings":"Ventanas / puertas","el.power":"Botón encendido/apagado","el.presence":"Personas","el.switches":"Interruptores","el.temp":"Temperatura","f.accent_fallback":"Color de barra por defecto (R,G,B)","f.area":"Área","f.bar_opacity":"Opacidad de la barra","f.batteries_limit":"Límite de batería en % (por defecto 10)","f.column_width":"Ancho de columna (px, por defecto 44, 0 = repartir el ancho)","f.columns":"Máx. columnas (0 = todas las que quepan)","f.dialog_timeout":"Cerrar diálogos automáticamente tras (segundos, 0 = nunca)","f.gap":"Espacio entre iconos (px)","f.gap_x":"Espacio horizontal (px, vacío = espacio)","f.gap_y":"Espacio vertical (px, vacío = espacio)","f.grid_align":"Alineación con ancho de columna fijo","f.header_align":"Alineación de los iconos de la fila 1","f.icon":"Icono de la habitación (vacío = icono del área)","f.icon_hide":"Ocultar icono de la habitación","f.icon_size":"Tamaño del icono (px)","f.media_nowplaying":"Mostrar también una fila \"Reproduciendo\"","f.media_nowplaying_label":"Texto antes del título","f.name":"Nombre mostrado (vacío = nombre del área)","f.name_hide":"Ocultar nombre","f.name_size":"Tamaño del nombre (px)","f.name_span":"Anchura del nombre (columnas)","f.padding":"Margen interior (px)","f.power_confirm":"Pedir confirmación antes de cambiar","f.power_entities":"Entidades para encender/apagar","f.radius":"Radio de las esquinas (px, vacío = tema)","f.row_height":"Altura de fila (px)","h.alarm_attribute":"P. ej. temperature, current_temperature, volume_level (en %)","h.alarm_text":"Marcadores: {value}, {limit}, {name}, {sensor.xyz} (estado), {sensor.xyz|atributo}","h.column_width":"Todos los iconos tienen este ancho fijo. El número de columnas depende del ancho de la tarjeta.","h.columns":"Límite superior del número de columnas.","h.exclude":"Entidades del área que no se deben usar.","h.gap":"Espacio fijo entre los iconos.","h.include":"Se añaden a las entidades encontradas en el área. En valores únicos, las incluidas tienen prioridad.","h.media_nowplaying_label":"P. ej. \"Reproduciendo\". Después vienen app, artista y título.","h.name_span":"Solo con anchura fija.","mode.count_of":"Activos de total (p. ej. 2/3 encendidos)","mode.count_off":"Cantidad inactiva (p. ej. 1 apagado)","mode.count_on":"Cantidad activa (p. ej. 2 encendidos)","mode.entity":"Estado de otra entidad","mode.manual":"Texto manual","mode.title":"Nombre de la entidad","mode.value":"Valor / estado","order.nowplaying":"Reproduciendo (fila propia)","row.auto":"Auto","row.n":"Fila {n}","rt.cancel":"Cancelar","rt.close":"Cerrar","rt.closed":"Cerrado","rt.confirm":"Confirmar","rt.confirm_off":"¿Apagar de verdad?","rt.confirm_on":"¿Encender de verdad?","rt.confirm_title":"Confirmar","rt.invalid":"Configuración no válida","rt.last_seen":"visto por última vez {ago}","rt.lock":"Cerrar con llave","rt.none":"Sin entradas.","rt.nowplaying_label":"Reproduciendo","rt.off":"Apagado","rt.on":"Encendido","rt.open":"Abierto","rt.paused":"En pausa","rt.unavailable":"no disponible","rt.unlock":"Abrir con llave","s.display":"Visualización","s.double_tap_action":"Acción al tocar dos veces","s.entities":"Entidades","s.entity":"Entidad","s.exclude":"Excluir (entidades del área que se ignoran)","s.hold_action":"Acción al mantener","s.include":"Incluir además (entidades adicionales)","s.sort":"Orden en el diálogo","s.source":"Selección de entidades","s.span":"Ancho (columnas)","s.tap_action":"Acción al tocar","s.text":"Texto manual","s.text_entity":"Entidad para el texto","s.text_mode":"¿Qué muestra el texto?","s.visibility":"Visibilidad","sec.actions":"Acciones","sec.alarms":"Alarmas","sec.bar":"Clic en la tarjeta (barra)","sec.buttons":"Botones personalizados","sec.design":"Apariencia","sec.general":"General","sec.look":"Apariencia","sec.more":"Más espacios y tamaños","sec.order":"Orden y filas","sec.roomicon":"Clic en el icono de la habitación","show.card":"Toda la tarjeta","show.card_icon":"Toda la tarjeta e icono","show.card_text":"Toda la tarjeta y texto","show.card_text_icon":"Toda la tarjeta, texto e icono","show.icon":"Icono en la cuadrícula","show.icon_big":"Icono grande","show.text":"Solo texto","show.text_icon":"Texto e icono","sort.alpha":"Alfabético","sort.manual":"Manual (orden de selección)","sort.recent":"Usados recientemente","sort.state":"Por estado","src.auto":"Automática (del área)","src.manual":"Manual (solo las entidades indicadas)","trig.above":"Valor mayor que","trig.below":"Valor menor que","trig.false":"Falso (off, false, cerrado ...)","trig.outside":"Valor fuera del rango","trig.true":"Verdadero (on, true, abierto ...)","vis.active":"Mostrar solo si está activo","vis.always":"Mostrar siempre","vis.hidden":"Ocultar","word.batteries.off":"ok","word.batteries.on":"bajas","word.covers.off":"cerradas","word.covers.on":"abiertas","word.locks.off":"cerradas","word.locks.on":"abiertas","word.offline.off":"en línea","word.offline.on":"sin conexión","word.openings.off":"cerrados","word.openings.on":"abiertos","word.power.off":"apagados","word.power.on":"encendidos","word.presence.off":"ausentes","word.presence.on":"presentes","word.switches.off":"apagados","word.switches.on":"encendidos","f.name_width":"Anchura del nombre","namew.auto":"Nombre completo, los iconos pasan a la siguiente fila si es necesario","namew.fixed":"Columnas fijas, el nombre puede truncarse","dlg.light":"Luces","dlg.temp":"Temperatura","dlg.humidity":"Humedad","dlg.co2":"CO₂","rt.all_lights":"Todas las luces","rt.brightness":"Brillo","word.light.on":"encendidas","word.light.off":"apagadas","f.power_confirm_mode":"Confirmación","confirm.none":"Ninguna","confirm.dialog":"Diálogo","confirm.slide":"Deslizar","confirm.code":"Código PIN","confirm.hold":"Mantener pulsado","f.power_confirm_code":"Código PIN","f.power_confirm_seconds":"Duración de pulsación (segundos)","h.power_confirm_code":"Solo evita pulsaciones accidentales. El código se guarda en texto plano en la configuración.","rt.slide":"Desliza para confirmar","rt.enter_code":"Introduce el código","rt.code_wrong":"Código incorrecto","rt.delete":"Borrar","el.vacuum":"Robot aspirador","dlg.vacuum":"Robots aspiradores","mode.battery":"Nivel de batería","mode.fan":"Potencia de aspiración","vac.cleaning":"Limpiando","vac.returning":"Regresando","vac.docked":"En la base","vac.paused":"En pausa","vac.idle":"En espera","vac.error":"Error","vac.start":"Iniciar","vac.pause":"Pausar","vac.stop":"Detener","vac.return_to_base":"A la base","vac.locate":"Localizar","vac.battery":"Batería","vac.fan":"Potencia de aspiración","word.vacuum.on":"activos","word.vacuum.off":"inactivos","sec.submenus":"Submenús","rt.submenu":"Abrir submenú","ed.submenu_n":"Entrada {n}","ed.add_submenu":"Añadir entrada","ed.del_submenu":"Eliminar entrada","sub.icon":"Icono","sub.label":"Etiqueta","sub.entity":"Entidad","sub.active_state":"Estado activo (exacto, opcional)","sub.color":"Color activo","sub.action":"Acción","f.low_performance_mode":"Modo de bajo consumo de recursos","h.low_performance_mode":"Reduce las animaciones y el texto desplazable. Las alarmas siguen visibles y los controles y confirmaciones funcionan normalmente.","f.light_color_control":"Mostrar controles de color","h.light_color_control":"Muestra los controles compatibles de color y temperatura de color. Desactivado por defecto.","rt.light_color":"Color","rt.light_kelvin":"Temperatura de color","ed.alarmtext_submenu":"Submenú del texto de alarma","mode.average":"Promedio","s.value_entity":"Entidad para valor / estado","h.temp_value_entity":"Muestra el valor de una de las entidades seleccionadas.","h.humidity_value_entity":"Muestra el valor de una de las entidades seleccionadas.","h.co2_value_entity":"Muestra el valor de una de las entidades seleccionadas.","mode.average_battery":"Nivel medio de batería","mode.group_summary":"Resumen del grupo","s.average_entities":"Entidades para el promedio","rt.light_saturation":"Saturación","f.light_show_brightness":"Mostrar brillo","h.light_show_brightness":"Activado por defecto. Muestra el control de brillo si es compatible.","f.light_show_color":"Mostrar color","h.light_show_color":"Desactivado por defecto. Muestra el control de tono si es compatible.","f.light_show_saturation":"Mostrar saturación","h.light_show_saturation":"Desactivado por defecto. Muestra el control de saturación si es compatible.","f.light_show_color_temperature":"Mostrar temperatura de color","h.light_show_color_temperature":"Desactivado por defecto. Muestra el control de blanco cálido a frío si es compatible.","s.groups_expanded":"Mostrar grupos expandidos","h.groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","rt.group_expand":"Expandir grupo: {name} ({count})","rt.group_collapse":"Contraer grupo: {name} ({count})","dlg.groups":"Grupo","h.power_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.light_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.temp_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.humidity_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.co2_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.openings_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.locks_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.switches_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.covers_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.batteries_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.offline_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.vacuum_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.media_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","h.presence_groups_expanded":"Expande los grupos al abrir el diálogo. Desactivado por defecto.","sec.surface":"Estilo de superficie","sec.card_surface":"Superficie de tarjeta","sec.button_surface":"Superficie predeterminada de botones","surface.style":"Estilo","surface.theme":"Tema","surface.blur":"Desenfoque (px)","surface.shadow":"Sombra (px)","surface.accent":"Color de acento (CSS)","surface.start":"Inicio del degradado (CSS)","surface.end":"Fin del degradado (CSS)","surface.angle":"Ángulo del degradado (°)","surface.opacity":"Opacidad (%)","surface.border":"Ancho de contorno (px)","style.inherit":"Heredar","style.default":"Predeterminado","style.glass":"Vidrio esmerilado","style.shadow":"Sombra","style.gradient":"Degradado","style.accent":"Acento","style.accent_shadow":"Sombra de acento","theme.default":"Predeterminado","theme.ios":"iOS","theme.minimal":"Minimalista","theme.neon":"Neón","theme.dark":"Oscuro","theme.warm":"Cálido","theme.inherit":"Heredar","f.gap_mode":"Modo de separación","gapmode.uniform":"Uniforme","gapmode.separate":"Horizontal y vertical","sec.performance":"Rendimiento","sec.elements":"Elementos","sec.climate":"Clima de la habitación","sec.monitoring":"Supervisión de dispositivos","sec.dialog":"Controles del diálogo","sec.lightbar":"Barra de luz","sec.preview":"Vista previa del diseño","effect.frame":"Borde animado","a.frame_width":"Ancho del borde (px)","a.frame_duration":"Duración de vuelta (s)","a.frame_length":"Segmento iluminado (%)","a.frame_glow":"Efecto luminoso","f.dialog_inherit_design":"Aplicar diseño a los diálogos","h.dialog_inherit_design":"Aplica el estilo global de la tarjeta y el tema de color seleccionado a todos los diálogos y submenús de RoomPilot."},"it":{"a.attribute":"Attributo (vuoto = stato dell'entità)","a.color":"Colore dell'allarme (vuoto = rosso)","a.effect":"Effetto","a.entity":"Entità","a.from":"Da","a.icon":"Icona","a.show":"Visualizzazione in allarme","a.text":"Testo dell'allarme","a.to":"A","a.trigger":"Trigger dell'allarme","a.value":"Limite","ago.day":"{n} giorni fa","ago.hour":"{n} h fa","ago.min":"{n} min fa","ago.now":"proprio ora","align.center":"Centro","align.left":"Sinistra","align.right":"Destra","b.color":"Colore quando attivo","b.entity":"Entità (facoltativa, determina lo stato)","b.icon":"Icona","card.desc":"Scheda stanza con barra luce, sensori, finestre/porte, serrature, interruttori, tapparelle, batterie, dispositivi offline, allarmi e pulsanti personalizzati","disp.icon":"Solo icona","disp.icon_text":"Icona e testo","disp.icon_text_plain":"Icona e testo, senza sfondo","disp.text":"Solo testo","disp.text_plain":"Solo testo, senza sfondo","dlg.batteries":"Batterie","dlg.covers":"Tapparelle","dlg.locks":"Serrature","dlg.offline":"Dispositivi offline","dlg.openings":"Finestre e porte","dlg.power":"Acceso/spento","dlg.switches":"Interruttori","ed.add_alarm":"Aggiungi allarme","ed.add_button":"Aggiungi pulsante","ed.alarm_n":"Allarme {n}","ed.button_n":"Pulsante {n}","ed.del_alarm":"Elimina allarme","ed.del_button":"Elimina pulsante","ed.donate":"Sostieni RoomPilot con una donazione","ed.donate_sub":"RoomPilot è gratuito. Se migliora la tua dashboard, una piccola donazione è molto gradita.","ed.no_alarm":"Nessun allarme. Con \"Aggiungi allarme\" puoi crearne fino a 5.","ed.no_button":"Nessun pulsante. Con \"Aggiungi pulsante\" puoi crearne fino a 5.","ed.order_hint":"La riga 1 inizia sempre con l'icona della stanza e il nome e termina con il pulsante acceso/spento. Le icone che metti nella riga 1 stanno in mezzo. Tutto il resto inizia dalla riga 2 in questo ordine. Trascina o usa le frecce per cambiare l'ordine. \"Auto\" significa: una dopo l'altra.","effect.pulse":"Pulsante","effect.static":"Fisso","el.alarmtext":"Testo dell'allarme","el.batteries":"Batterie","el.co2":"CO2","el.covers":"Tapparelle","el.humidity":"Umidità","el.icon":"Icona della stanza","el.light":"Luce","el.locks":"Serrature","el.media":"Lettore multimediale","el.name":"Nome","el.nowplaying":"In riproduzione","el.offline":"Dispositivi offline","el.openings":"Finestre / porte","el.power":"Pulsante acceso/spento","el.presence":"Persone","el.switches":"Interruttori","el.temp":"Temperatura","f.accent_fallback":"Colore barra predefinito (R,G,B)","f.area":"Area","f.bar_opacity":"Opacità della barra","f.batteries_limit":"Limite batteria in % (predefinito 10)","f.column_width":"Larghezza colonna (px, predefinito 44, 0 = distribuisci la larghezza)","f.columns":"Max. colonne (0 = quante ne entrano)","f.dialog_timeout":"Chiudi i dialoghi automaticamente dopo (secondi, 0 = mai)","f.gap":"Spazio tra le icone (px)","f.gap_x":"Spazio orizzontale (px, vuoto = spazio)","f.gap_y":"Spazio verticale (px, vuoto = spazio)","f.grid_align":"Allineamento con larghezza colonna fissa","f.header_align":"Allineamento delle icone nella riga 1","f.icon":"Icona della stanza (vuoto = icona dell'area)","f.icon_hide":"Nascondi icona della stanza","f.icon_size":"Dimensione icona (px)","f.media_nowplaying":"Mostra anche una riga \"In riproduzione\"","f.media_nowplaying_label":"Testo prima del titolo","f.name":"Nome visualizzato (vuoto = nome dell'area)","f.name_hide":"Nascondi nome","f.name_size":"Dimensione nome (px)","f.name_span":"Larghezza del nome (colonne)","f.padding":"Margine interno (px)","f.power_confirm":"Chiedi conferma prima di commutare","f.power_entities":"Entità per acceso/spento","f.radius":"Raggio degli angoli (px, vuoto = tema)","f.row_height":"Altezza riga (px)","h.alarm_attribute":"Ad es. temperature, current_temperature, volume_level (in %)","h.alarm_text":"Segnaposto: {value}, {limit}, {name}, {sensor.xyz} (stato), {sensor.xyz|attributo}","h.column_width":"Tutte le icone hanno questa larghezza fissa. Il numero di colonne dipende dalla larghezza della scheda.","h.columns":"Limite massimo del numero di colonne.","h.exclude":"Entità dell'area da non utilizzare.","h.gap":"Spazio fisso tra le icone.","h.include":"Vengono aggiunte alle entità trovate nell'area. Per i valori singoli hanno la precedenza.","h.media_nowplaying_label":"Ad es. \"In riproduzione\". Seguono app, artista e titolo.","h.name_span":"Solo con larghezza fissa.","mode.count_of":"Attivi su totale (es. 2/3 accesi)","mode.count_off":"Numero inattivi (es. 1 spento)","mode.count_on":"Numero attivi (es. 2 accesi)","mode.entity":"Stato di un'altra entità","mode.manual":"Testo manuale","mode.title":"Nome dell'entità","mode.value":"Valore / stato","order.nowplaying":"In riproduzione (riga propria)","row.auto":"Auto","row.n":"Riga {n}","rt.cancel":"Annulla","rt.close":"Chiudi","rt.closed":"Chiuso","rt.confirm":"Conferma","rt.confirm_off":"Spegnere davvero?","rt.confirm_on":"Accendere davvero?","rt.confirm_title":"Conferma","rt.invalid":"Configurazione non valida","rt.last_seen":"visto l'ultima volta {ago}","rt.lock":"Chiudi a chiave","rt.none":"Nessuna voce.","rt.nowplaying_label":"In riproduzione","rt.off":"Spento","rt.on":"Acceso","rt.open":"Aperto","rt.paused":"In pausa","rt.unavailable":"non disponibile","rt.unlock":"Apri","s.display":"Visualizzazione","s.double_tap_action":"Azione al doppio tocco","s.entities":"Entità","s.entity":"Entità","s.exclude":"Escludi (entità dell'area da ignorare)","s.hold_action":"Azione alla pressione prolungata","s.include":"Includi anche (entità aggiuntive)","s.sort":"Ordinamento nel dialogo","s.source":"Selezione delle entità","s.span":"Larghezza (colonne)","s.tap_action":"Azione al tocco","s.text":"Testo manuale","s.text_entity":"Entità per il testo","s.text_mode":"Cosa mostra il testo?","s.visibility":"Visibilità","sec.actions":"Azioni","sec.alarms":"Allarmi","sec.bar":"Clic sulla scheda (barra)","sec.buttons":"Pulsanti personalizzati","sec.design":"Aspetto","sec.general":"Generale","sec.look":"Aspetto","sec.more":"Altre spaziature e dimensioni","sec.order":"Ordine e righe","sec.roomicon":"Clic sull'icona della stanza","show.card":"Intera scheda","show.card_icon":"Intera scheda e icona","show.card_text":"Intera scheda e testo","show.card_text_icon":"Intera scheda, testo e icona","show.icon":"Icona nella griglia","show.icon_big":"Icona grande","show.text":"Solo testo","show.text_icon":"Testo e icona","sort.alpha":"Alfabetico","sort.manual":"Manuale (ordine di selezione)","sort.recent":"Usati di recente","sort.state":"Per stato","src.auto":"Automatica (dall'area)","src.manual":"Manuale (solo le entità indicate)","trig.above":"Valore superiore a","trig.below":"Valore inferiore a","trig.false":"Falso (off, false, chiuso ...)","trig.outside":"Valore non compreso tra","trig.true":"Vero (on, true, aperto ...)","vis.active":"Mostra solo se attivo","vis.always":"Mostra sempre","vis.hidden":"Nascondi","word.batteries.off":"ok","word.batteries.on":"scariche","word.covers.off":"chiuse","word.covers.on":"aperte","word.locks.off":"chiuse","word.locks.on":"aperte","word.offline.off":"online","word.offline.on":"offline","word.openings.off":"chiusi","word.openings.on":"aperti","word.power.off":"spenti","word.power.on":"accesi","word.presence.off":"assenti","word.presence.on":"presenti","word.switches.off":"spenti","word.switches.on":"accesi","f.name_width":"Larghezza del nome","namew.auto":"Nome completo, le icone passano alla riga successiva se necessario","namew.fixed":"Colonne fisse, il nome può essere troncato","dlg.light":"Luci","dlg.temp":"Temperatura","dlg.humidity":"Umidità","dlg.co2":"CO₂","rt.all_lights":"Tutte le luci","rt.brightness":"Luminosità","word.light.on":"accese","word.light.off":"spente","f.power_confirm_mode":"Conferma","confirm.none":"Nessuna","confirm.dialog":"Finestra di conferma","confirm.slide":"Scorri","confirm.code":"Codice PIN","confirm.hold":"Tieni premuto","f.power_confirm_code":"Codice PIN","f.power_confirm_seconds":"Durata pressione (secondi)","h.power_confirm_code":"Evita solo tocchi accidentali. Il codice è salvato in chiaro nella configurazione.","rt.slide":"Scorri per confermare","rt.enter_code":"Inserisci il codice","rt.code_wrong":"Codice errato","rt.delete":"Cancella","el.vacuum":"Robot aspirapolvere","dlg.vacuum":"Robot aspirapolvere","mode.battery":"Livello batteria","mode.fan":"Potenza di aspirazione","vac.cleaning":"Pulizia","vac.returning":"Ritorno alla base","vac.docked":"Alla base","vac.paused":"In pausa","vac.idle":"Inattivo","vac.error":"Errore","vac.start":"Avvia","vac.pause":"Pausa","vac.stop":"Arresta","vac.return_to_base":"Alla base","vac.locate":"Localizza","vac.battery":"Batteria","vac.fan":"Potenza di aspirazione","word.vacuum.on":"attivi","word.vacuum.off":"inattivi","sec.submenus":"Sottomenu","rt.submenu":"Apri sottomenu","ed.submenu_n":"Voce {n}","ed.add_submenu":"Aggiungi voce","ed.del_submenu":"Elimina voce","sub.icon":"Icona","sub.label":"Etichetta","sub.entity":"Entità","sub.active_state":"Stato attivo (esatto, facoltativo)","sub.color":"Colore attivo","sub.action":"Azione","f.low_performance_mode":"Modalità a basso consumo di risorse","h.low_performance_mode":"Riduce animazioni e testo scorrevole. Gli allarmi restano visibili e i comandi e le conferme funzionano normalmente.","f.light_color_control":"Mostra controlli colore","h.light_color_control":"Mostra i controlli supportati di colore e temperatura colore. Disattivato per impostazione predefinita.","rt.light_color":"Colore","rt.light_kelvin":"Temperatura colore","ed.alarmtext_submenu":"Sottomenu testo allarme","mode.average":"Media","s.value_entity":"Entità per valore / stato","h.temp_value_entity":"Mostra il valore di una delle entità selezionate.","h.humidity_value_entity":"Mostra il valore di una delle entità selezionate.","h.co2_value_entity":"Mostra il valore di una delle entità selezionate.","mode.average_battery":"Livello medio batteria","mode.group_summary":"Riepilogo gruppo","s.average_entities":"Entità per la media","rt.light_saturation":"Saturazione","f.light_show_brightness":"Mostra luminosità","h.light_show_brightness":"Attivo per impostazione predefinita. Mostra il cursore luminosità se supportato.","f.light_show_color":"Mostra colore","h.light_show_color":"Disattivato per impostazione predefinita. Mostra il cursore tonalità se supportato.","f.light_show_saturation":"Mostra saturazione","h.light_show_saturation":"Disattivato per impostazione predefinita. Mostra il cursore saturazione se supportato.","f.light_show_color_temperature":"Mostra temperatura colore","h.light_show_color_temperature":"Disattivato per impostazione predefinita. Mostra il cursore da bianco caldo a freddo se supportato.","s.groups_expanded":"Mostra gruppi espansi","h.groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","rt.group_expand":"Espandi gruppo: {name} ({count})","rt.group_collapse":"Comprimi gruppo: {name} ({count})","dlg.groups":"Gruppo","h.power_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.light_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.temp_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.humidity_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.co2_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.openings_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.locks_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.switches_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.covers_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.batteries_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.offline_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.vacuum_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.media_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","h.presence_groups_expanded":"Espande i gruppi all'apertura della finestra. Disattivato per impostazione predefinita.","sec.surface":"Stile superficie","sec.card_surface":"Superficie scheda","sec.button_surface":"Superficie pulsanti predefinita","surface.style":"Stile","surface.theme":"Tema","surface.blur":"Sfocatura (px)","surface.shadow":"Ombra (px)","surface.accent":"Colore accento (CSS)","surface.start":"Inizio gradiente (CSS)","surface.end":"Fine gradiente (CSS)","surface.angle":"Angolo gradiente (°)","surface.opacity":"Opacità (%)","surface.border":"Spessore contorno (px)","style.inherit":"Eredita","style.default":"Predefinito","style.glass":"Vetro satinato","style.shadow":"Ombra","style.gradient":"Gradiente","style.accent":"Accento","style.accent_shadow":"Ombra accento","theme.default":"Predefinito","theme.ios":"iOS","theme.minimal":"Minimalista","theme.neon":"Neon","theme.dark":"Scuro","theme.warm":"Caldo","theme.inherit":"Eredita","f.gap_mode":"Modalità spaziatura","gapmode.uniform":"Uniforme","gapmode.separate":"Orizzontale / verticale","sec.performance":"Prestazioni","sec.elements":"Elementi","sec.climate":"Clima della stanza","sec.monitoring":"Monitoraggio dispositivi","sec.dialog":"Controlli del dialogo","sec.lightbar":"Barra luminosa","sec.preview":"Anteprima del design","effect.frame":"Bordo animato","a.frame_width":"Spessore bordo (px)","a.frame_duration":"Durata del giro (s)","a.frame_length":"Segmento luminoso (%)","a.frame_glow":"Effetto luminoso","f.dialog_inherit_design":"Applica il design alle finestre di dialogo","h.dialog_inherit_design":"Applica lo stile globale della scheda e il tema cromatico selezionato a tutte le finestre di dialogo e ai sottomenu di RoomPilot."}};
  let LANG = "en";
  const setLang = (l) => {
    const k = String(l || "en").toLowerCase().slice(0, 2);
    LANG = I18N[k] ? k : "en";
  };
  const t = (key, vars) => {
    let s = (I18N[LANG] || {})[key];
    if (s === undefined) s = (I18N.en || {})[key];
    if (s === undefined) return key;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m)) : s;
  };
  const ago = (ts) => {
    const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return t("ago.now");
    if (m < 60) return t("ago.min", { n: m });
    const h = Math.round(m / 60);
    if (h < 48) return t("ago.hour", { n: h });
    return t("ago.day", { n: Math.round(h / 24) });
  };
  const battIcon = (level, unavail) => {
    if (unavail) return "mdi:battery-unknown";
    if (level >= 95) return "mdi:battery";
    if (level < 5) return "mdi:battery-outline";
    return `mdi:battery-${Math.round(level / 10) * 10}`;
  };

  /* ---------- Farben ---------- */
  function hs2rgb(h, s) {
    s /= 100;
    const k = (n) => (n + h / 60) % 6;
    const f = (n) => 1 - s * Math.max(0, Math.min(k(n), 4 - k(n), 1));
    return [Math.round(255 * f(5)), Math.round(255 * f(3)), Math.round(255 * f(1))];
  }
  const LIGHT_CONTROLS={light_show_brightness:true,light_show_color:false,light_show_saturation:false,light_show_color_temperature:false};
  function lightControls(c) {
    const result={...LIGHT_CONTROLS};
    if(c.light_color_control===true)for(const k of Object.keys(result))if(k!=="light_show_brightness")result[k]=true;
    for(const k of Object.keys(result))if(typeof c[k]==="boolean")result[k]=c[k];
    return result;
  }
  function rgb2hs(rgb) {
    const [r,g,b]=rgb.map(v=>clamp(num(v,255),0,255)/255);
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    let h=0;
    if(d)h=max===r?60*((g-b)/d):max===g?60*((b-r)/d+2):60*((r-g)/d+4);
    return [Math.round((h+360)%360)%360,Math.round(max?100*d/max:0)];
  }
  function k2rgb(kelvin) {
    const t = clamp(kelvin, 1000, 40000) / 100;
    let r, g, b;
    if (t <= 66) {
      r = 255;
      g = 99.4708025861 * Math.log(t) - 161.1195681661;
    } else {
      r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
      g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    }
    if (t >= 66) b = 255;
    else if (t <= 19) b = 0;
    else b = 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    return [r, g, b].map((v) => Math.round(clamp(v, 0, 255)));
  }
  function lightRGB(st, fallback) {
    const a = st?.attributes || {};
    if (Array.isArray(a.rgb_color)) return a.rgb_color.slice(0, 3);
    if (Array.isArray(a.hs_color)) return hs2rgb(a.hs_color[0], a.hs_color[1]);
    if (a.color_temp_kelvin) return k2rgb(a.color_temp_kelvin);
    if (a.color_temp) return k2rgb(1000000 / a.color_temp);
    return fallback;
  }
  function cssColor(v) {
    if (!v) return "";
    if (/^(#|rgb|hsl|var\()/i.test(v)) return v;
    return `var(--${v}-color, ${v})`;
  }

  /* ---------- Gesten ---------- */
  function bindGestures(el, h) {
    let holdTimer = null;
    let held = false;
    let clickTimer = null;
    const cancel = () => clearTimeout(holdTimer);
    el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      held = false;
      cancel();
      if (h.hold) {
        holdTimer = setTimeout(() => {
          held = true;
          h.hold();
        }, 500);
      }
    });
    el.addEventListener("pointerup", (e) => {
      e.stopPropagation();
      cancel();
      if (held) return;
      if (h.dbl) {
        if (clickTimer) {
          clearTimeout(clickTimer);
          clickTimer = null;
          h.dbl();
        } else {
          clickTimer = setTimeout(() => {
            clickTimer = null;
            h.tap && h.tap();
          }, 250);
        }
      } else if (h.tap) {
        h.tap();
      }
    });
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("pointerleave", cancel);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // Entitäten pro Bereich einmal je Registry-Stand berechnen und für alle Karten wiederverwenden
  const AREA_IDX = new WeakMap();
  function areaIds(h, area) {
    if (!h.entities || typeof h.entities !== "object") return [];
    let cached = AREA_IDX.get(h.entities);
    let idx = cached?.devices === h.devices ? cached?.idx : undefined;
    if (!idx) {
      idx = new Map();
      Object.keys(h.entities).forEach((id) => {
        const reg = h.entities[id];
        if (!reg || reg.hidden || reg.hidden_by || reg.disabled_by) return;
        const a = reg.area_id || (reg.device_id && h.devices?.[reg.device_id]?.area_id);
        if (!a) return;
        if (!idx.has(a)) idx.set(a, []);
        idx.get(a).push(id);
      });
      AREA_IDX.set(h.entities, {devices:h.devices,idx});
    }
    return (idx.get(area) || []).filter(id=>h.states?.[id]);
  }

  const CSS = `
    :host{display:block}
    ha-card{overflow:hidden;position:relative}
    .bar{position:relative;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
    .fill{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:0 50%;transform:scaleX(0);will-change:transform;pointer-events:none;transition:transform .3s ease,background-color .3s ease}
    .alarm-card{position:absolute;inset:0;pointer-events:none;opacity:0;background:var(--alarm-c,red);transition:opacity .3s}
    .alarm-card.on{opacity:.35}
    .alarm-card.on.pulse{animation:rsc-flash 1.2s ease-in-out infinite}
    .rsc-alarm-frame{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;display:none;overflow:visible}
    .rsc-alarm-frame.on{display:block}
    .rsc-alarm-frame rect{fill:none;stroke:var(--frame-color,var(--error-color,#f44336));stroke-width:var(--frame-width,3px);vector-effect:non-scaling-stroke}
    .rsc-alarm-frame .track{opacity:.26}
    .rsc-alarm-frame .runner{stroke-linecap:round;animation:rsc-frame-run var(--frame-duration,3s) linear infinite}
    .rsc-alarm-frame.glow .runner{filter:drop-shadow(0 0 3px var(--frame-color,var(--error-color,#f44336)))}
    @keyframes rsc-frame-run{to{stroke-dashoffset:-100}}
    :host([data-low-performance]) .rsc-alarm-frame .track{opacity:1}
    :host([data-low-performance]) .rsc-alarm-frame .runner{display:none;animation:none;filter:none}
    @media(prefers-reduced-motion:reduce){.rsc-alarm-frame .track{opacity:1}.rsc-alarm-frame .runner{display:none;animation:none;filter:none}}
    @keyframes rsc-flash{0%,100%{opacity:.08}50%{opacity:.5}}
    @keyframes rsc-pulse{0%,100%{opacity:1}50%{opacity:.25}}
    .grid{position:relative;display:grid;grid-auto-flow:row;gap:var(--gapy) var(--gapx);padding:var(--pad);
      align-items:stretch;justify-items:start;pointer-events:none;column-gap:0}
    .cell{contain:layout;pointer-events:auto;display:flex;align-items:center;justify-content:flex-start;gap:4px;max-width:100%;
      box-sizing:border-box;overflow:hidden;height:var(--rowh);min-width:0;padding:0 8px;
      border-radius:999px;cursor:pointer;
      background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}
    .cell ha-icon{--mdc-icon-size:var(--isize);color:var(--c,var(--secondary-text-color));flex:none;display:flex;width:var(--mdc-icon-size);height:var(--mdc-icon-size);min-width:var(--mdc-icon-size);min-height:var(--mdc-icon-size);max-width:none;max-height:none}
    .cell .t{font-size:12px;font-weight:500;color:var(--primary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
    .cell .t:empty{display:none}
    .cell:not(.name):not(.power):not(.wide):not(:has(.t:not(:empty))){justify-content:center}
    .cell.textonly:not(.name):not(.power):not(.wide){justify-content:flex-start}
    .cell.textonly ha-icon{display:none}
    .cell.pulse ha-icon{animation:rsc-pulse 1.2s ease-in-out infinite}
    .cell.icon{padding:0}
    .cell.name{background:none;cursor:inherit;justify-self:start;justify-content:flex-start;padding:0 4px;overflow:hidden;pointer-events:auto}
    .cell.name ha-icon{display:none}
    .cell.name .t{font-size:var(--nsize);font-weight:600;overflow:hidden;text-overflow:ellipsis}
    .cell.hidden{display:none}
    .cell.has-submenu{padding-right:3px;gap:4px}
    .cell.has-submenu:not(.power):not(.wide):not(.name){padding-left:6px;justify-content:flex-start}
    .rsc-sub-arrow{flex:0 0 24px;min-width:24px;height:100%;border:0;border-left:1px solid var(--divider-color,#8883);background:none;color:var(--primary-text-color);font-size:16px;display:grid;place-items:center;cursor:pointer;pointer-events:auto;touch-action:manipulation;padding:0}
    .cell.has-submenu .t{flex:0 1 auto;min-width:0}
    .cell.has-submenu.name{justify-self:start;max-width:100%}
    .rsc-sub-arrow svg{display:block;width:16px;height:16px}
    .cell.has-submenu.power{gap:2px}
    .cell.has-submenu .rsc-sub-arrow span{transition:transform .18s ease}
    .cell.has-submenu .rsc-sub-arrow[aria-expanded=true] span{transform:rotate(180deg)}
    .cell.has-submenu:has(.rsc-sub-arrow[aria-expanded=true]){background:color-mix(in srgb,var(--primary-color,#03a9f4) 15%,transparent)}
    .rsc-sub-arrow:focus-visible,.rsc-sub-item:focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:-2px}
    .rsc-inline-menu{grid-column:1/-1;min-width:0;width:100%;max-width:440px;box-sizing:border-box;pointer-events:auto;position:relative;align-self:start;justify-self:start;padding:8px;border:1px solid var(--divider-color,#8883);border-radius:18px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);box-shadow:0 4px 14px #0002;animation:rsc-menu-in .18s ease-out;cursor:default}
    .rsc-inline-menu[data-align=end]{justify-self:end}.rsc-inline-menu[data-align=center]{justify-self:center}
    .rsc-sub-heading{display:flex;align-items:center;gap:8px;padding:2px 6px 6px;font-size:12px;font-weight:650;color:var(--secondary-text-color,#777)}
    .rsc-sub-item{display:flex;align-items:center;width:100%;box-sizing:border-box;min-height:44px;gap:8px;padding:8px 10px;margin:4px 0;border-radius:999px;border:1px solid var(--divider-color,#8883);background:color-mix(in srgb,var(--primary-text-color,#777) 5%,transparent);color:var(--primary-text-color,#222);text-align:left;cursor:pointer;font:inherit;font-size:13px;touch-action:manipulation}
    .rsc-sub-item ha-icon{color:var(--sub-c);flex:none;--mdc-icon-size:20px;display:flex}
    .rsc-sub-item.active{border-color:var(--sub-c);background:color-mix(in srgb,var(--sub-c) 15%,transparent)}
    .rsc-sub-label{flex:1;overflow-wrap:anywhere;min-width:0}.rsc-sub-value{color:var(--secondary-text-color,#777);font-size:12px;text-align:right;max-width:45%;overflow-wrap:anywhere}
    @keyframes rsc-menu-in{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
    @media(prefers-reduced-motion:reduce){.rsc-inline-menu{animation:none}.rsc-sub-arrow span{transition:none}}
    .cell.plain{background:none;justify-content:flex-start;padding:0 4px}
    .cell.plain .t{font-size:13px;font-weight:600}
    .cell.power{background:none;padding:0;gap:8px;justify-content:flex-end;overflow:visible;pointer-events:none}
    .cell.power .t,.cell.power .pbtn{pointer-events:auto;cursor:pointer}
    .cell.power .t{flex:0 1 auto;min-width:0;text-align:right}
    .cell.power .pbtn{flex:none;display:flex;align-items:center;justify-content:center;height:100%;aspect-ratio:1;border-radius:50%;background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}
    .cell.power.textonly .pbtn{display:none}
    .cell.power .pbtn{position:relative;touch-action:none}
    .pbtn.rsc-holding::after{content:"";position:absolute;inset:-3px;border-radius:50%;background:conic-gradient(var(--primary-color,#03a9f4) var(--hold-progress,0%),transparent 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 0);mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 0);pointer-events:none}
    .cell.wide{justify-content:flex-start;padding:0 12px}
    .cell.wide .t{flex:1;min-width:0;overflow:hidden;font-size:13px}
    .cell.big{height:auto}
    .cell.big ha-icon{--mdc-icon-size:calc(var(--isize) * 1.9)}
    .cell.alarmtext{background:color-mix(in srgb,var(--c,red) 28%,transparent)}
    .cell.alarmtext .t{font-weight:600}
    .cell.alarmtext.pulse{animation:rsc-pulse 1.2s ease-in-out infinite}
    .mq{display:inline-block;white-space:nowrap}
    .mq.run{animation:rsc-marq var(--dur,8s) linear infinite alternate}
    @supports not (background: color-mix(in srgb, red 10%, transparent)){
      .cell:not(.name):not(.power):not(.plain){background:rgba(127,127,127,.16)}
      .cell.power .pbtn{background:rgba(127,127,127,.16)}
      .cell.alarmtext{background:rgba(244,67,54,.28)}
    }
    @keyframes rsc-marq{0%,12%{transform:translateX(0)}88%,100%{transform:translateX(calc(var(--d) * -1))}}

    /* Inset outlines do not consume chip width. Separate card background preserves the light fill. */
    ha-card[data-surface-style],.cell[data-surface-style]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style]{
      --rp-tint:color-mix(in srgb,var(--rp-surface-fill) var(--rp-surface-opacity),transparent);
      background:var(--rp-tint,var(--rp-surface-fill));
    }
    [data-surface-style=glass]{--rp-tint:color-mix(in srgb,var(--rp-surface-fill) 55%,transparent)}
    ha-card[data-surface-style=glass],.cell[data-surface-style=glass]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=glass]{
      background:linear-gradient(145deg,color-mix(in srgb,var(--primary-text-color) 18%,transparent),transparent 70%),color-mix(in srgb,var(--rp-surface-fill) var(--rp-surface-opacity),transparent);
      backdrop-filter:blur(var(--rp-surface-blur));-webkit-backdrop-filter:blur(var(--rp-surface-blur));box-shadow:inset 0 1px 0 #ffffff66,inset 0 0 0 1px color-mix(in srgb,var(--primary-text-color) 25%,transparent)
    }
    ha-card[data-surface-style=gradient],.cell[data-surface-style=gradient]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=gradient]{
      background:linear-gradient(var(--rp-surface-angle),color-mix(in srgb,var(--rp-surface-start) var(--rp-surface-opacity),transparent),color-mix(in srgb,var(--rp-surface-end) var(--rp-surface-opacity),transparent))
    }
    ha-card[data-surface-style=shadow],.cell[data-surface-style=shadow]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=shadow]{box-shadow:inset 0 2px 3px #ffffff55,inset 0 -4px var(--rp-surface-shadow) #0007,0 2px 4px #0005}
    ha-card[data-surface-style=accent],.cell[data-surface-style=accent]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=accent]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent)}
    ha-card[data-surface-style=accent_shadow],.cell[data-surface-style=accent_shadow]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=accent_shadow]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent),inset 0 0 var(--rp-surface-shadow) color-mix(in srgb,var(--rp-surface-accent) 75%,transparent),0 0 4px color-mix(in srgb,var(--rp-surface-accent) 55%,transparent)}
    :host([data-low-performance]) [data-surface-style]{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    :host([data-low-performance]) [data-surface-style=shadow]{box-shadow:none!important}
    :host([data-low-performance]) [data-surface-style=accent_shadow]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent)!important}
    /* Optional low-cost rendering: keep state colors and all functional controls. */
    :host([data-low-performance]) .fill{transition:none;will-change:auto}
    :host([data-low-performance]) .alarm-card,:host([data-low-performance]) .pulse,
    :host([data-low-performance]) .pulse ha-icon,:host([data-low-performance]) .mq,
    :host([data-low-performance]) .rsc-inline-menu{animation:none!important;transition:none!important}
    :host([data-low-performance]) .rsc-sub-arrow span{transition:none}
    :host([data-low-performance]) .rsc-inline-menu{box-shadow:none}
    :host([data-low-performance]) .mq{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;transform:none}
  
    ${DIALOG_SURFACE_CSS}
  `;

  const DLG_CSS = `
    .rsc-ov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box}
    .rsc-p{background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);border-radius:var(--ha-card-border-radius,16px);
      width:min(440px,100%);max-height:calc(100% - 8px);overflow:auto;padding:14px;box-sizing:border-box;font-family:var(--paper-font-body1_-_font-family,inherit)}
    .rsc-h{display:flex;align-items:center;justify-content:space-between;font-size:18px;font-weight:600;margin-bottom:6px}
    .rsc-x{cursor:pointer;background:none;border:none;color:inherit;font-size:24px;line-height:1;padding:4px 10px}
    .rsc-r{display:flex;align-items:center;gap:10px;padding:9px 2px;border-top:1px solid var(--divider-color,#8883)}
    .rsc-r:first-of-type{border-top:none}
    .rsc-r ha-icon{flex:none}
    .rsc-group-arrow{display:grid;place-items:center;flex:0 0 32px;width:32px;min-height:36px;border:0;border-left:1px solid var(--divider-color,#8883);background:none;color:inherit;cursor:pointer;padding:0;touch-action:manipulation}
    .rsc-group-arrow svg{width:20px;height:20px;transition:transform .15s}
    .rsc-group-arrow[aria-expanded=true] svg{transform:rotate(180deg)}
    .rsc-group-children{margin:0 0 6px 6px;padding-left:9px;border-left:2px solid var(--divider-color,#8883);min-width:0}
    .rsc-group-children .rsc-dim{padding-left:4px}
    .rsc-low .rsc-group-arrow svg{transition:none}
    .rsc-n{flex:1;min-width:0;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .rsc-s{font-size:13px;color:var(--secondary-text-color,#777);white-space:nowrap}
    .rsc-b{cursor:pointer;border:1px solid var(--divider-color,#8886);background:none;color:inherit;border-radius:999px;padding:6px 12px;font-size:13px;min-height:34px}
    .rsc-b.on{background:var(--primary-color,#03a9f4);border-color:transparent;color:var(--text-primary-color,#fff)}
    .rsc-ok{background:var(--primary-color,#03a9f4);border-color:transparent;color:var(--text-primary-color,#fff)}
    .rsc-cv{display:flex;gap:4px}
    .rsc-cv .rsc-b{padding:4px 8px;min-width:36px}
    .rsc-cv ha-icon{--mdc-icon-size:18px;display:flex}
    .rsc-bar{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}
    .rsc-e{padding:12px 2px;color:var(--secondary-text-color,#777)}
    .rsc-vac-row{padding:6px 0 14px;border-bottom:1px solid var(--divider-color,#8883)}.rsc-vac-controls{display:flex;flex-wrap:wrap;gap:6px}.rsc-vac-controls button{display:flex;align-items:center;gap:5px;min-height:44px}.rsc-vac-controls ha-icon{--mdc-icon-size:18px}.rsc-vac-fan{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}.rsc-vac-fan select{min-height:42px;max-width:65%;color:inherit;background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#8886);border-radius:8px;padding:6px}
    .rsc-light-row{padding:4px 0;border-bottom:1px solid var(--divider-color,#8883)}
    .rsc-light-row .rsc-r{border:0}
    .rsc-light-all{position:sticky;top:-14px;background:var(--card-background-color,#fff);z-index:1}
    .rsc-dim{display:flex;align-items:center;gap:8px;font-size:12px;padding:2px 6px 10px 24px;color:var(--secondary-text-color,#777)}
    .rsc-dim input{flex:1;min-width:0;accent-color:var(--primary-color,#03a9f4);touch-action:none}
    .rsc-dim span:last-child{min-width:36px;text-align:right}
    .rsc-color{--rsc-hue:0;--rsc-sat:100%}
    .rsc-color .rsc-dim span:last-child{min-width:36px}
    .rsc-color input,.rsc-color-temp input{appearance:none;-webkit-appearance:none;height:28px;background:transparent;cursor:pointer;margin:0;touch-action:none}
    .rsc-color input::-webkit-slider-runnable-track,.rsc-color-temp input::-webkit-slider-runnable-track{height:12px;border-radius:999px;background:var(--rsc-track);border:1px solid #8885;box-sizing:border-box}
    .rsc-color input::-moz-range-track,.rsc-color-temp input::-moz-range-track{height:12px;border-radius:999px;background:var(--rsc-track);border:1px solid #8885;box-sizing:border-box}
    .rsc-color input::-webkit-slider-thumb,.rsc-color-temp input::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;border:3px solid white;border-radius:50%;background:var(--rsc-thumb,#eee);box-shadow:0 1px 4px #0008;margin-top:-7px}
    .rsc-color input::-moz-range-thumb,.rsc-color-temp input::-moz-range-thumb{width:18px;height:18px;border:3px solid white;border-radius:50%;background:var(--rsc-thumb,#eee);box-shadow:0 1px 4px #0008}
    .rsc-color input:focus-visible,.rsc-color-temp input:focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:2px;border-radius:8px}
    .rsc-color [data-light-color]{--rsc-track:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);--rsc-thumb:hsl(var(--rsc-hue),100%,50%)}
    .rsc-color [data-light-saturation]{--rsc-track:linear-gradient(to right,#fff,hsl(var(--rsc-hue),100%,50%));--rsc-thumb:hsl(var(--rsc-hue),var(--rsc-sat),calc(100% - var(--rsc-sat) / 2))}
    .rsc-color-temp input{--rsc-track:linear-gradient(to right,#ffac50,#fff1d6,#c6deff);--rsc-thumb:#fff1d6}
    .rsc-p:focus{outline:none}
    .rsc-ov.rsc-low .rsc-slide-label::after,.rsc-ov.rsc-low .rsc-wrong{animation:none!important}
    .rsc-ov.rsc-low .rsc-slide-fill,.rsc-ov.rsc-low .rsc-slide-grip,.rsc-ov.rsc-low .rsc-slide-label{transition:none}
    .rsc-slide{height:56px;position:relative;overflow:hidden;border-radius:999px;background:color-mix(in srgb,var(--primary-text-color,#777) 10%,transparent);touch-action:none;--slide-x:0px;--slide-progress:0;--slide-label:1}
    .rsc-slide-fill{position:absolute;inset:0;border-radius:999px;background:var(--primary-color,#03a9f4);opacity:.65;transform:scaleX(var(--slide-progress));transform-origin:left;transition:transform .22s}
    .rsc-slide-label{position:absolute;inset:0;display:grid;place-items:center;font-size:15px;font-weight:600;opacity:var(--slide-label);transition:opacity .22s;pointer-events:none}
    .rsc-slide-label::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 35%,#fff3 50%,transparent 65%);animation:rsc-slide-glow 3s ease-in-out infinite;pointer-events:none}
    @keyframes rsc-slide-glow{0%,30%{transform:translateX(-100%)}75%,100%{transform:translateX(100%)}}
    .rsc-slide-grip{position:absolute;left:4px;top:4px;display:grid;place-items:center;width:48px;height:48px;border:0;border-radius:50%;background:var(--primary-color,#03a9f4);color:var(--text-primary-color,#fff);transform:translateX(var(--slide-x));transition:transform .22s;touch-action:none;cursor:grab}
    .rsc-slide.dragging .rsc-slide-grip,.rsc-slide.dragging .rsc-slide-fill,.rsc-slide.dragging .rsc-slide-label{transition:none}
    .rsc-pin-label{text-align:center;font-size:15px;font-weight:600}
    .rsc-pin-dots{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin:12px 0 4px}
    .rsc-pin-dots span{width:12px;height:12px;border:2px solid currentColor;border-radius:50%;box-sizing:border-box}
    .rsc-pin-dots .filled{background:currentColor}
    .rsc-pin-error{height:22px;text-align:center;color:var(--error-color,#f44336);font-size:13px}
    .rsc-keypad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:290px;margin:auto}
    .rsc-keypad button{display:grid;place-items:center;height:50px;border:1px solid var(--divider-color,#8886);border-radius:16px;background:color-mix(in srgb,var(--primary-text-color,#888) 6%,transparent);color:inherit;font-size:22px;cursor:pointer}
    .rsc-keypad button:active{transform:scale(.96)}
    .rsc-wrong{animation:rsc-shake .35s ease}
    @keyframes rsc-shake{0%,100%{transform:translateX(0)}25%,75%{transform:translateX(-8px)}50%{transform:translateX(8px)}}
    @media(prefers-reduced-motion:reduce){.rsc-slide-label::after,.rsc-wrong{animation:none}}
  
    ${DIALOG_SURFACE_CSS}
  `;

  /* ====================================================================== */
  class RoomPilotCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._els = {};
      this._built = false;
      this._disc = {};
      this._dlg = null;
      this._dlgEl = null;
      this._subOwner = null;
      this._accent = "var(--primary-color)";
      this._prev = {};
      this._ro =
        typeof ResizeObserver === "function"
          ? new ResizeObserver((entries) => {
              const w = entries[entries.length - 1]?.contentRect?.width;
              if (w > 0 && w !== this._w) { this._w = w; this._onResize(); }
              if(this._frame?.classList.contains("on"))this._sizeAlarmFrame();
            })
          : null;
    }

    static getConfigElement() {
      return document.createElement("roompilot-card-editor");
    }
    static getStubConfig(hass) {
      const area = hass?.areas ? Object.keys(hass.areas)[0] : "";
      return { type: "custom:roompilot-card", area: area || "" };
    }

    // Listen aus dem Editor (buttons, alarms) werden zu flachen Schlüsseln (btn1_icon, alarm1_entity, ...)
    _normalize(config) {
      const c = { ...config, dialog_inherit_design:inheritDialogDesign(config) };
      arr(c.buttons).slice(0, 5).forEach((b, i) => Object.keys(b || {}).forEach((k) => (c[`btn${i + 1}_${k}`] = b[k])));
      arr(c.alarms).slice(0, 5).forEach((b, i) => Object.keys(b || {}).forEach((k) => (c[`alarm${i + 1}_${k}`] = b[k])));
      return c;
    }

    setConfig(config) {
      if (!config) throw new Error(t("rt.invalid"));
      const next=this._normalize(config),key=JSON.stringify(next);
      if(this._built&&key===this._configKey&&!this._dlg&&!this._subOwner&&!this._powerHold)return;
      this._cancelPowerHold?.();
      this._closeDlg();
      this._cfg = next;
      this._configKey=key;
      this.toggleAttribute("data-low-performance",this._cfg.low_performance_mode === true);
      this._subCache = {};
      if(this._marqueeRaf) cancelAnimationFrame(this._marqueeRaf);
      this._marqueeRaf=null;
      this._build();
      this._force = true;
      this._watch = null;
      this._discKey = null;
      this._discDevices = null;
      this._cc = {};
      if (this._hass) this.hass = this._hass;
    }

    getCardSize() {
      return 3;
    }
    getGridOptions() {
      return { columns: 12, rows: "auto", min_columns: 3 };
    }
    getLayoutOptions() {
      return { grid_columns: 4, grid_rows: "auto" }; // ältere Sections-API
    }

    connectedCallback() {
      clearTimeout(this._dcTimer);
      if (this._ro && this._bar) {
        this._ro.disconnect();
        this._ro.observe(this._bar);
      }
    }
    disconnectedCallback() {
      this._cancelPowerHold?.();
      this._closeSubmenu();
      if(this._marqueeRaf) cancelAnimationFrame(this._marqueeRaf);
      this._marqueeRaf=null;
      if (this._ro) this._ro.disconnect();
      // Dialog nicht sofort schließen: HA baut Ansichten gelegentlich um (z. B. bei kleinen Displays)
      clearTimeout(this._dcTimer);
      this._dcTimer = setTimeout(() => {
        if (!this.isConnected) this._closeDlg();
      }, 3000);
    }

    /* ---------- Aufbau ---------- */
    _build() {
      const c = this._cfg;
      const root = this.shadowRoot;
      root.innerHTML = `<style>${CSS}</style><ha-card><div class="bar"><div class="fill"></div><div class="alarm-card"></div><div class="grid"></div></div></ha-card>`;
      const card = root.querySelector("ha-card");
      this._frame=null;this._frameKey=null;this._frameSizeKey=null;this._frameGeometryKey=null;this._ac=undefined;
      applySurface(card,styleConfig(c,"card_design_"),c.low_performance_mode===true,true);
      const buttonDesign=styleConfig(c,"button_design_"),hasDefaultDesign=Object.keys(buttonDesign).length>0;
      this._bar = root.querySelector(".bar");
      this._fill = root.querySelector(".fill");
      this._fw = this._fc = undefined;
      this._alarmCard = root.querySelector(".alarm-card");
      this._w = 0;
      this._cols = this._calcCols();
      const grid = root.querySelector(".grid");
      this._grid = grid;
      grid.style.setProperty("--rowh", `${num(c.row_height, 32)}px`);
      grid.style.setProperty("--gapx", `${num(c.gap_x, num(c.gap, 6))}px`);
      grid.style.setProperty("--gapy", `${num(c.gap_y, num(c.gap, 6))}px`);
      grid.style.setProperty("--pad", `${this._pad()}px`);
      grid.style.setProperty("--isize", `${num(c.icon_size, 22)}px`);
      grid.style.setProperty("--nsize", `${num(c.name_size, 15)}px`);
      if (c.radius !== undefined && c.radius !== "") card.style.borderRadius = `${num(c.radius, 16)}px`;

      this._els = {};
      IDS.forEach((id) => {
        const el = document.createElement("div");
        const wide = id === "nowplaying" || id === "alarmtext";
        el.className = `cell ${id}${wide ? " wide" : ""} hidden`;
        el.innerHTML = wide
          ? `<ha-icon></ha-icon><span class="t"><span class="mq"></span></span>`
          : id === "power"
          ? `<span class="t"></span><span class="pbtn"><ha-icon></ha-icon></span>`
          : `<ha-icon></ha-icon><span class="t"></span>`;
        if(id!=="name"&&id!=="alarmtext"&&hasDefaultDesign)
          applySurface(id==="power"?el.querySelector(".pbtn"):el,buttonDesign,c.low_performance_mode===true);
        grid.appendChild(el);
        this._els[id] = { el, ic: el.querySelector("ha-icon"), t: el.querySelector(".t"), mq: el.querySelector(".mq") };
        if (id === "power") {
          // Nur der runde Button schaltet (und fragt ggf. nach); ein Tipp auf den Text zeigt, was an und aus ist
          this._bind(el.querySelector(".pbtn"), "power");
          bindGestures(el.querySelector(".t"), { tap: () => this._openDlg("power") });
        } else if (id !== "name" && id !== "alarmtext") this._bind(el, id);
        if (this._submenu(id).length) this._attachSubmenu(el, id);
      });
      this._bind(this._bar, "bar");
      this._lk = null;
      this._layoutDirty = true;
      this._nameFont = null;
      this._measureFonts = null;
      this._measureCache = new Map();
      this._built = true;
      if (this.isConnected && this._ro) {
        this._ro.disconnect();
        this._ro.observe(this._bar);
      }
    }

    // Feste Spaltenbreite: Anzahl der Spalten ergibt sich aus der Kartenbreite (gleicher Abstand auf jedem Display)
    _colw() {
      return num(this._cfg.column_width, 44);
    }
    // Mindestens 4 px, damit Icons in den runden Ecken nicht abgeschnitten werden
    _pad() {
      return Math.max(4, num(this._cfg.padding, 10));
    }
    _calcCols() {
      const c = this._cfg;
      const colw = this._colw();
      if (colw <= 0) return clamp(Math.round(num(c.columns, 6)) || 6, 1, 12);
      const max = clamp(Math.round(num(c.columns, 0)) || 24, 1, 24);
      const w = this._w || this._bar?.clientWidth || 0;
      if (!w) return this._cols || Math.min(max, 6);
      const pad = this._pad();
      const gap = num(c.gap_x, num(c.gap, 6));
      return clamp(Math.floor((w - 2 * pad + gap) / (colw + gap)), 1, max);
    }
    _onResize() {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => {
        this._raf = null;
        if (!this._built || !this._hass) return;
        if (this._calcCols() !== this._cols || this._layoutWidth !== this._w) {
          this._lk = null;
          this._layout();
        }
      });
    }

    _confirmMode() {
      const mode = this._cfg.power_confirm_mode || (this._cfg.power_confirm ? "dialog" : "none");
      return mode === "code" && !/^\d+$/.test(String(this._cfg.power_confirm_code ?? "")) ? "dialog" : mode;
    }

    _bindPowerHold(el) {
      let pointer = null, frame = 0, start = 0;
      const duration = clamp(num(this._cfg.power_confirm_seconds, 3), 1, 30) * 1000;
      const reset = () => {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        pointer = null;
        el.style.setProperty("--hold-progress", "0%");
        el.classList.remove("rsc-holding");
      };
      this._cancelPowerHold = reset;
      const tick = now => {
        if (pointer === null) return;
        const progress = clamp((now - start) / duration, 0, 1);
        el.style.setProperty("--hold-progress", progress * 100 + "%");
        if (progress === 1) {
          reset();
          const action = this._actionFor("power", "tap");
          if (action) this._run({ ...action, confirmed: true }, "power");
        } else frame = requestAnimationFrame(tick);
      };
      el.addEventListener("pointerdown", e => {
        e.stopPropagation();
        if (pointer !== null || e.button !== 0) return;
        pointer = e.pointerId;
        try { el.setPointerCapture(pointer); } catch {}
        start = performance.now();
        el.classList.add("rsc-holding");
        frame = requestAnimationFrame(tick);
      });
      for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(event, e => {
        e.stopPropagation();
        if (pointer === e.pointerId) reset();
      });
      el.addEventListener("contextmenu", e => e.preventDefault());
    }

    _bind(el, id) {
      const c = this._cfg;
      if (id === "power" && this._confirmMode() === "hold") {
        this._bindPowerHold(el);
        return;
      }
      const dbl = c[`${id}_double_tap_action`]?.action;
      const hold = c[`${id}_hold_action`]?.action;
      bindGestures(el, {
        tap: () => this._run(this._actionFor(id, "tap"), id),
        dbl: (dbl ? dbl !== "none" : id === "light") ? () => this._run(this._actionFor(id, "double_tap"), id) : undefined,
        hold: hold && hold !== "none" ? () => this._run(this._actionFor(id, "hold"), id) : undefined,
      });
    }

    /* ---------- Raster-Layout ---------- */
    // Zeile 1: Icon und Name links, Ein/Aus rechts. Alles andere ab Zeile 2 in der Reihenfolge aus dem Editor.
    _orderIds() {
      const o = arr(this._cfg.layout_order).filter((id) => FLOW.includes(id));
      return [...o, ...FLOW.filter((id) => !o.includes(id))];
    }

    _submenu(id) {
      const cache=this._subCache || (this._subCache={});
      return cache[id] || (cache[id]=arr(this._cfg?.[`${id}_submenu`]).filter(e=>e&&typeof e==="object").slice(0,5));
    }

    _attachSubmenu(el, id) {
      el.classList.add("has-submenu");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "rsc-sub-arrow";
      button.dataset.submenu = id;
      button.setAttribute("aria-label", t("rt.submenu"));
      button.setAttribute("aria-controls", "rsc-inline-"+id);
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>`;
      for (const ev of ["pointerdown", "pointerup", "pointercancel", "dblclick"]) button.addEventListener(ev, e => e.stopPropagation());
      button.addEventListener("click", e => { e.stopPropagation(); this._openSubmenu(id); });
      el.appendChild(button);
    }

    _nameMode() {
      return this._cfg.name_width || (this._cfg.name_span != null ? "fixed" : "auto");
    }

    _textPixels(id, text) {
      if(!text)return 0;
      if(!this._measureFonts){
        const family=getComputedStyle(this._els.temp.t).fontFamily||"sans-serif";
        this._measureFonts={regular:"500 12px "+family,plain:"600 13px "+family,name:"600 "+num(this._cfg.name_size,15)+"px "+family};
      }
      const mode=this._cfg[id+"_display"];
      const type=id==="name"?"name":mode==="text_plain"||mode==="icon_text_plain"?"plain":"regular";
      const key=type+"|"+text;
      if(this._measureCache.has(key))return this._measureCache.get(key);
      this._measureCanvas ||= document.createElement("canvas").getContext("2d");
      this._measureCanvas.font=this._measureFonts[type];
      const width=Math.ceil(this._measureCanvas.measureText(text).width)+1;
      if(this._measureCache.size>=256)this._measureCache.clear();
      this._measureCache.set(key,width);
      return width;
    }

    _chipSpec(id, text, unit, gap, limit) {
      const c=this._cfg,sub=this._submenu(id).length>0;
      const rowh=num(c.row_height,32), icon=num(c.icon_size,22);
      const disp=c[id+"_display"];
      const textOnly=!!text&&(disp==="text"||disp==="text_plain");
      const plain=disp==="text_plain"&&!!text||disp==="icon_text_plain";
      const explicit=c[id+"_span"]!=null&&c[id+"_span"]!=="";
      const spanWidth=n=>Math.max(1,Math.round(n*unit+(n-1)*gap));
      const textW=this._textPixels(id,text);
      let w,rs=1;
      if(id==="name"){
        w=this._nameMode()==="fixed"?spanWidth(Math.max(1,num(c.name_span,3))):textW+8+(sub?28:0);
      }else if(id==="icon"){
        w=Math.max(rowh,icon+2)+(sub?28:0);
      }else if(id==="power"){
        w=(textOnly?0:rowh)+(text?textW+(textOnly?0:8):0)+(sub?28:0);
        if(explicit)w=Math.max(w,spanWidth(num(c.power_span,1)));
      }else if(id==="nowplaying"||id==="alarmtext"){
        w=limit;
      }else if(id.startsWith("alarm")&&c[id+"_show"]==="icon_big"){
        rs=2;w=Math.max(rowh*2+gap,icon*1.9+16+(sub?28:0));
      }else if(explicit||this._colw()<=0){
        w=spanWidth(Math.max(1,num(c[id+"_span"],text?2:1)));
        if(sub)w=Math.max(w,24+icon+12);
      }else{
        const pad=plain?8:sub?9:16;
        w=Math.max(rowh,pad+(textOnly?0:icon)+(text?textW+(textOnly?0:4):0)+(sub?28:0));
      }
      return {w:clamp(Math.ceil(w),1,limit),rs};
    }

    _layout() {
      this._layoutDirty=false;
      this._cols=this._calcCols();
      const c=this._cfg,cols=this._cols,gap=Math.max(0,num(c.gap_x,num(c.gap,6)));
      const gapY=Math.max(0,num(c.gap_y,num(c.gap,6)));
      const raw=this._w||this._bar?.clientWidth||((this._colw()||44)*cols+gap*(cols-1)+2*this._pad());
      const width=Math.max(1,Math.floor(raw-2*this._pad()));
      const unit=this._colw()>0?Math.min(this._colw(),width):Math.max(1,(width-(cols-1)*gap)/cols);
      const capacity=this._colw()>0&&num(c.columns,0)>0?Math.min(width,Math.round(cols*unit+(cols-1)*gap)):width;
      const vis=IDS.filter(id=>!this._els[id].el.classList.contains("hidden"));
      const visible=new Set(vis),isV=id=>visible.has(id);
      const txtOf=id=>(this._els[id].mq||this._els[id].t).textContent;
      const specs={};
      vis.forEach(id=>specs[id]=this._chipSpec(id,txtOf(id),unit,gap,width));
      const key=width+"|"+capacity+"|"+vis.map(id=>id+":"+specs[id].w+":"+specs[id].rs).join(",")+"|"+(this._subOwner||"");
      this._layoutWidth=this._w;
      if(key===this._lk)return;
      this._lk=key;
      const pos={},rows=new Map();
      const rowOf=id=>clamp(Math.round(num(c.layout_rows?.[id],0)),0,40);
      const put=(id,r,x,w,rs=1)=>{
        pos[id]={r,x,w,rs};
        for(let y=r;y<r+rs;y++){
          if(!rows.has(y))rows.set(y,[]);
          rows.get(y).push(pos[id]);
        }
      };
      // Pack exact visible widths, maintaining the configured gap across every occupied row.
      const place=(id,start)=>{
        const rs=specs[id].rs,w=Math.min(capacity,specs[id].w);
        for(let r=start;r<start+300;r++){
          let intervals=[];
          for(let y=r;y<r+rs;y++)intervals.push(...(rows.get(y)||[]));
          intervals.sort((a,b)=>a.x-b.x);
          let x=0;
          for(const p of intervals){
            if(x+w+gap<=p.x)break;
            x=Math.max(x,p.x+p.w+gap);
          }
          if(x+w<=capacity+.01){put(id,r,x,w,rs);return;}
        }
      };
      // Header stays anchored: room icon/name left, power right, optional header elements in between.
      let left=0,right=width;
      if(isV("icon")){const w=specs.icon.w;put("icon",1,0,w);left=w+gap;}
      if(isV("power")){
        const w=specs.power.w;
        if(left+w<=width){put("power",1,width-w,w);right=width-w-gap;}
        else place("power",2);
      }
      const seq=this._orderIds().filter(isV);
      const hdr=seq.filter(id=>rowOf(id)===1&&specs[id].rs===1);
      const mid=Math.max(0,right-left);
      if(isV("name")){
        const w=Math.min(mid,specs.name.w);
        if(w>=Math.min(16,specs.name.w)){put("name",1,left,w);left+=w+gap;}
        else place("name",2);
      }
      const fitted=[];
      let avail=Math.max(0,right-left),used=0;
      const np=hdr.includes("nowplaying");
      const minNP=Math.min(70,avail);
      for(const id of hdr){
        if(id==="nowplaying")continue;
        const w=specs[id].w;
        if(used+w+(fitted.length?gap:0)+(np?minNP+gap:0)<=avail){used+=w+(fitted.length?gap:0);fitted.push(id);}
      }
      const npW=np?avail-used-(fitted.length?gap:0):0;
      const npFit=np&&npW>=Math.min(40,minNP)&&npW>0;
      const align=c.header_align||"right";
      let x=left+(npFit?0:align==="left"?0:align==="center"?Math.max(0,(avail-used)/2):Math.max(0,avail-used));
      for(const id of hdr.filter(id=>fitted.includes(id)||(id==="nowplaying"&&npFit))){
        const w=id==="nowplaying"?npW:specs[id].w;
        put(id,1,x,w);x+=w+gap;
      }
      if(isV("alarmtext"))place("alarmtext",2);
      const rest=seq.filter(id=>!pos[id]);
      rest.filter(id=>rowOf(id)>=2).forEach(id=>place(id,rowOf(id)));
      rest.filter(id=>rowOf(id)<2).forEach(id=>place(id,2));
      // Body row alignment, with multi-row alarms kept at their original coordinates.
      const gridAlign=c.grid_align||"start";
      if(gridAlign!=="start"){
        const visited=new Set();
        for(const [r,items] of rows){
          if(r===1||items.some(p=>p.rs>1))continue;
          const end=Math.max(...items.map(p=>p.x+p.w));
          const shift=Math.max(0,width-end)*(gridAlign==="center"?.5:1);
          for(const p of items)if(!visited.has(p)){p.x+=shift;visited.add(p);}
        }
      }
      const usedRows=[...rows.keys()].sort((a,b)=>a-b),rm=new Map(usedRows.map((r,i)=>[r,i+1]));
      let subRow=0;
      const owner=pos[this._subOwner];
      if(this._subPanel&&owner){
        let boundary=rm.get(owner.r)+owner.rs-1;
        for(let changed=true;changed;){
          changed=false;
          for(const p of Object.values(pos)){
            const first=rm.get(p.r),last=first+p.rs-1;
            if(first<=boundary&&last>boundary){boundary=last;changed=true;}
          }
        }
        subRow=boundary+1;
        this._subPanel.style.gridRow=String(subRow);
        const mid=owner.x+owner.w/2;
        this._subPanel.dataset.align=mid>width*2/3?"end":mid<width/3?"start":"center";
      }
      const g=this._grid;
      g.style.gridTemplateColumns="minmax(0, 1fr)";
      g.style.justifyContent="stretch";
      g.style.gridTemplateRows=subRow?[...Array(subRow-1).fill("var(--rowh)"),"auto",...Array(Math.max(0,usedRows.length-subRow+1)).fill("var(--rowh)")].join(" "):`repeat(${Math.max(1,usedRows.length)}, var(--rowh))`;
      for(const id of vis){
        const p=pos[id];if(!p)continue;
        const el=this._els[id].el,r=rm.get(p.r);
        const row=`${r+(subRow&&r>=subRow?1:0)} / span ${p.rs}`,layoutKey=row+"|"+p.x+"|"+p.w;
        if(this._els[id]._layoutKey===layoutKey)continue;
        this._els[id]._layoutKey=layoutKey;
        el.style.gridColumn="1";el.style.gridRow=row;el.style.marginInlineStart=p.x+"px";el.style.width=p.w+"px";el.style.justifySelf="start";
        el.classList.toggle("big",p.rs>1);
      }
      this._queueMarquee();
      this._sizeAlarmFrame();
    }

    // Laufschrift für zu lange Texte (Now Playing, Alarmtext)
    _queueMarquee() {
      if(this._cfg.low_performance_mode===true || this._marqueeRaf || !this.isConnected) return;
      if(!["nowplaying","alarmtext"].some(id=>!this._els[id].el.classList.contains("hidden")))return;
      this._marqueeRaf=requestAnimationFrame(()=>{this._marqueeRaf=null;this._marquee();});
    }
    _marquee() {
      if(this._cfg.low_performance_mode===true)return;
      ["nowplaying", "alarmtext"].forEach((id) => {
        const e = this._els[id];
        if (!e.mq || e.el.classList.contains("hidden")) return;
        const key = `${e.mq.textContent}|${this._lk}|${this._w}`;
        if (e._mk === key) return;
        e._mk = key;
        const over = e.mq.scrollWidth - e.t.clientWidth;
        if (over > 2) {
          e.mq.style.setProperty("--d", `${over}px`);
          e.mq.style.setProperty("--dur", `${Math.max(6, over / 25)}s`);
          e.mq.classList.add("run");
        } else e.mq.classList.remove("run");
      });
    }

    /* ---------- Entitäten ---------- */
    _discover() {
      const h = this._hass;
      const area = this._cfg.area;
      if (!h || !area) {
        const had = Object.keys(this._disc).length > 0;
        this._disc = {};
        return had;
      }
      if (this._discKey === h.entities && this._discDevices === h.devices && this._discArea === area) return false;
      this._discKey = h.entities;
      this._discDevices = h.devices;
      this._discArea = area;
      const S = h.states;
      const regOf = (id) => h.entities?.[id];
      const all = areaIds(h, area);
      const main = all.filter((id) => !regOf(id).entity_category);
      const dc = (id) => S[id]?.attributes?.device_class;
      const dom = (id) => domain(id);
      const devices = {};
      all.forEach((id) => {
        const d = regOf(id).device_id;
        if (d) (devices[d] = devices[d] || []).push(id);
      });
      const lights = main
        .filter((i) => dom(i) === "light")
        .sort((a, b) => (S[b]?.attributes?.entity_id?.length || 0) - (S[a]?.attributes?.entity_id?.length || 0));
      const climate = main.filter((i) => dom(i) === "climate");
      this._disc = {
        light: lights,
        temp: [...main.filter((i) => dom(i) === "sensor" && dc(i) === "temperature"), ...climate.filter((i) => S[i].attributes.current_temperature != null)],
        humidity: [...main.filter((i) => dom(i) === "sensor" && dc(i) === "humidity"), ...climate.filter((i) => S[i].attributes.current_humidity != null)],
        co2: main.filter((i) => dom(i) === "sensor" && dc(i) === "carbon_dioxide"),
        media: main.filter((i) => dom(i) === "media_player"),
        vacuum: main.filter((i) => dom(i) === "vacuum"),
        openings: main.filter((i) => dom(i) === "binary_sensor" && ["door", "window", "opening", "garage_door"].includes(dc(i))),
        locks: main.filter((i) => dom(i) === "lock"),
        switches: main.filter((i) => dom(i) === "switch"),
        covers: main.filter((i) => dom(i) === "cover"),
        batteries: all.filter((i) => ["sensor", "binary_sensor"].includes(dom(i)) && dc(i) === "battery"),
        presence: main.filter((i) => dom(i) === "binary_sensor" && ["occupancy", "presence"].includes(dc(i))),
        devices,
      };
      return true;
    }

    // Entitäten einer Gruppe: "auto" = aus dem Bereich + zusätzliche - ausgeschlossene, "manual" = nur die gewählten.
    // Ältere Konfigurationen mit gewählten Entitäten ohne Angabe gelten als manuell.
    _cands(id) {
      const cc = this._cc || (this._cc = {});
      if (cc[id]) return cc[id];
      const c = this._cfg;
      const single = SINGLE.includes(id);
      const own = ownEntities(c, id);
      const src = c[`${id}_source`] || (own.length ? "manual" : "auto");
      let out;
      if (src === "manual") out = [...new Set(own)];
      else {
        const inc = arr(c[`${id}_include`]);
        const exc = new Set(arr(c[`${id}_exclude`]));
        let base = id === "power" ? this._cands("light") : arr(this._disc[id]).filter(e => !exc.has(e));
        if (id === "light") {
          const group = base.find(e => Array.isArray(this._hass?.states[e]?.attributes?.entity_id));
          if (group) base = [group];
        } else if (GROUPABLE.includes(id)) {
          // Ein bevorzugter Bereichssensor, weitere Sensoren über Include oder manuelle Liste.
          base = base.slice(0, 1);
        }
        out = [...new Set(single ? [...inc, ...base] : [...base, ...inc])].filter((e) => !exc.has(e));
      }
      return (cc[id] = out);
    }
    _ent(id) {
      return this._cands(id)[0];
    }
    _list(id) {
      return this._cands(id);
    }
    _entOf(id) {
      if (id === "bar" || id === "icon" || id === "name") return this._ent("light");
      if (id === "power") return this._powerIds()[0];
      if (id === "nowplaying") return this._ent("media");
      if (id.startsWith("alarm") || /^btn\d$/.test(id)) return this._cfg[`${id}_entity`];
      if (LISTS.includes(id) || id === "presence") return this._list(id)[0];
      return this._ent(id);
    }
    _powerIds() {
      return this._cands("power");
    }

    _buildWatch() {
      const c=this._cfg, deps=new Map();
      const add=(entity,group)=>{
        if(!entity)return;
        if(!deps.has(entity))deps.set(entity,new Set());
        deps.get(entity).add(group);
      };
      for(const group of [...GROUPABLE,"media",...LISTS,"presence"])
        for(const entity of this._list(group))add(entity,group);
      for(const entity of this._powerIds())add(entity,"power");
      for(const ids of Object.values(this._disc.devices||{}))
        for(const entity of ids)add(entity,"offline");
      for(const id of IDS){
        const group=id==="icon"||id==="name"?"light":id==="nowplaying"?"media":id.startsWith("alarm")?"alarms":id;
        for(const suffix of ["entity","text_entity","value_entity"])add(c[id+"_"+suffix],group);
        if(/^btn\d$/.test(id)&&c[id+"_text_mode"]==="average")for(const e of arr(c[id+"_average_entities"]))add(e,group);
        for(const item of this._submenu(id))add(item.entity,"sub:"+id);
      }
      for(let i=1;i<=5;i++)
        String(c["alarm"+i+"_text"]||"").replace(/\{([a-z_]+\.[a-z0-9_]+)(?:\|[a-z0-9_]+)?\}/gi,(m,e)=>{add(e,"alarms");return m;});
      this._deps=deps;
      return [...deps.keys()];
    }

    // Only explicit hidden groups are skipped. "active" must still react to state changes.
    _groupNeeded(group) {
      if(group==="light"||group==="alarms")return true;
      if(group==="media")return this._vis("media")!=="hidden"||this._cfg.media_nowplaying;
      return this._vis(group)!=="hidden";
    }

    /* ---------- Aktionen ---------- */
    _actionFor(id, kind) {
      const a = this._cfg[`${id}_${kind}_action`];
      if (a && a.action) return a.action === "none" ? null : a;
      const ent = this._entOf(id);
      if (kind === "tap") {
        if (id === "power") return { action: "__power" };
        if (LISTS.includes(id)) return { action: "__dlg", kind: id };
        const group = ["bar", "icon"].includes(id) ? "light" : id==="nowplaying"?"media":id;
        if (GROUPABLE.includes(group) && (this._list(group).length > 1 || (group==="light" && this._list(group).length===1))) return { action: "__dlg", kind: group };
        if((ent&&groupMembers(this._hass?.states[ent]).length)||(group==="presence"&&this._list(group).some(id=>groupMembers(this._hass?.states[id]).length)))return {action:"__dlg",kind:group};
        return ent ? { action: "more-info", entity: ent } : null;
      }
      if (kind === "double_tap" && id === "light" && ent) return { action: "__light_toggle" };
      return null;
    }

    _run(a, id, entityOverride) {
      if (!a || a.action === "none") return;
      const h = this._hass;
      const ent = a.entity || a.entity_id || (entityOverride !== undefined ? entityOverride : this._entOf(id));
      switch (a.action) {
        case "__power": {
          const ids = this._powerIds();
          if (!ids.length) return;
          const any = ids.some(i => h.states[i]?.state === "on");
          const doIt = () => this._hass.callService("homeassistant", any ? "turn_off" : "turn_on", { entity_id: ids });
          const mode = this._confirmMode();
          if (a.confirmed || mode === "none") doIt();
          else if (mode !== "hold") this._openConfirm(any ? t("rt.confirm_off") : t("rt.confirm_on"), doIt, mode);
          break;
        }
        case "__light_toggle":
          this._toggleLights(this._list("light"));
          break;
        case "__dlg":
          this._openDlg(a.kind);
          break;
        case "more-info":
          if (ent) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: ent }, bubbles: true, composed: true }));
          break;
        case "navigate":
          if (a.navigation_path) {
            if (a.navigation_replace) history.replaceState(history.state?.root ? { root: true } : null, "", a.navigation_path);
            else history.pushState(null, "", a.navigation_path);
            window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !!a.navigation_replace } }));
          }
          break;
        case "toggle":
          if (ent) h.callService("homeassistant", "toggle", { entity_id: ent });
          break;
        case "perform-action":
        case "call-service": {
          const sv = String(a.perform_action || a.service || "").split(".");
          if (sv.length === 2) h.callService(sv[0], sv[1], a.data || a.service_data || {}, a.target);
          break;
        }
        case "url":
          if (a.url_path) window.open(a.url_path, "_blank");
          break;
        case "fire-dom-event":
          this.dispatchEvent(new CustomEvent("ll-custom", { detail: a, bubbles: true, composed: true }));
          break;
        default:
          break;
      }
    }

    /* ---------- Daten für Listen-Elemente ---------- */
    _lightInfo(ids = this._list("light")) {
      const states = ids.map(e => this._hass.states[e]).filter(Boolean);
      const on = states.filter(st => st.state === "on");
      const levels = on.map(st => st.attributes.brightness).filter(v => v != null && Number.isFinite(Number(v))).map(Number);
      const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
      const fallback = String(this._cfg.accent_fallback || "255,183,77").split(",").map(v => clamp(parseInt(v, 10) || 0, 0, 255));
      const colors = on.map(st => lightRGB(st, fallback));
      const rgb = colors.length ? [0, 1, 2].map(i => Math.round(avg(colors.map(c => c[i])))) : fallback;
      return { total: states.length, active: on.length, brightness: on.length ? (levels.length ? Math.round(avg(levels) / 2.55) : 100) : 0, rgb };
    }

    _dimmable(st) {
      const modes = st?.attributes?.supported_color_modes;
      return Array.isArray(modes) ? modes.some(m => m !== "onoff" && m !== "unknown") : st?.attributes?.brightness != null;
    }

    _lightColorCaps(st) {
      const a=st?.attributes||{}, modes=arr(a.supported_color_modes);
      if(!st||BAD.includes(st.state))return {};
      const rgb=modes.some(m=>["hs","xy","rgb","rgbw","rgbww"].includes(m));
      const min=Math.round(num(a.min_color_temp_kelvin,2000)),max=Math.round(num(a.max_color_temp_kelvin,6535));
      const kelvin=modes.includes("color_temp")&&min>0&&max>=min?{min,max,value:clamp(Math.round(num(a.color_temp_kelvin,(min+max)/2)),min,max)}:null;
      return {rgb,kelvin};
    }
    _lightColorRows(ids) {
      const available=ids.map(id=>({id,...this._lightColorCaps(this._hass.states[id])}));
      const rgb=available.filter(x=>x.rgb), white=available.filter(x=>x.kelvin);
      const min=white.length?Math.max(...white.map(x=>x.kelvin.min)):0;
      const max=white.length?Math.min(...white.map(x=>x.kelvin.max)):0;
      const kelvin=white.length&&min<=max?{min,max,value:clamp(Math.round(white.reduce((n,x)=>n+x.kelvin.value,0)/white.length),min,max)}:null;
      const colors=rgb.map(x=>lightRGB(this._hass.states[x.id],[255,255,255]));
      const mean=colors.length?[0,1,2].map(i=>colors.reduce((n,c)=>n+c[i],0)/colors.length):[255,255,255];
      const hs=rgb.length===1?this._hass.states[rgb[0].id]?.attributes?.hs_color:null;
      const [hue,saturation]=Array.isArray(hs)&&hs.length>=2&&hs.every(Number.isFinite)?[Math.round(clamp(hs[0],0,359)),Math.round(clamp(hs[1],0,100))]:rgb2hs(mean);
      return {rgb:rgb.length>0,hue,saturation,kelvin};
    }
    _setLightColor(id,kind,value) {
      if(!this._dlg||(id?!this._dialogTarget(id,"light"):this._dlg.kind!=="light"))return;
      const controls=lightControls(this._cfg), key={hue:"light_show_color",saturation:"light_show_saturation",kelvin:"light_show_color_temperature"}[kind];
      if(!key||!controls[key])return;
      const ids=id?[id]:this._list("light");
      const compatible=ids.filter(e=>!!this._lightColorCaps(this._hass.states[e])[kind==="kelvin"?"kelvin":"rgb"]);
      if(!compatible.length)return;
      if((kind==="hue"||kind==="saturation")&&Array.isArray(value)&&value.length===2&&value.every(Number.isFinite)){
        const rgb_color=hs2rgb(clamp(value[0],0,359),clamp(value[1],0,100));
        this._hass.callService("light","turn_on",{entity_id:compatible,rgb_color});
      }else if(kind==="kelvin"&&Number.isFinite(Number(value))){
        const caps=this._lightColorRows(compatible).kelvin;
        if(!caps)return;
        this._hass.callService("light","turn_on",{entity_id:compatible,color_temp_kelvin:clamp(Math.round(Number(value)),caps.min,caps.max)});
      }
    }

    _toggleLights(ids) {
      const h = this._hass;
      if (ids.length) h.callService("light", ids.some(e => h.states[e]?.state === "on") ? "turn_off" : "turn_on", { entity_id: ids });
    }

    _averageReading(ids,read,precision=0) {
      let unit,sum=0,count=0;
      for(const id of new Set(ids)){
        const st=this._hass.states[id];
        if(!st||BAD.includes(st.state)||domain(id)==="binary_sensor")continue;
        const v=read(st);
        if(!v||!Number.isFinite(v.n))continue;
        if(!count)unit=v.unit;
        if(v.unit!==unit)continue;
        sum+=v.n;count++;
      }
      return count?this._sensorText(precision===1?"temp":"humidity",sum/count,unit):"–";
    }
    _numericReading(kind,st) {
      const a=st.attributes||{};
      if(kind==="covers")return {n:num(a.current_position,NaN),unit:"%"};
      if(kind==="batteries")return {n:a.unit_of_measurement==="%"||!a.unit_of_measurement?num(st.state,NaN):NaN,unit:"%"};
      if(kind==="vacuum")return {n:num(a.battery_level,NaN),unit:"%"};
      return {n:num(st.state,NaN),unit:a.unit_of_measurement||""};
    }
    _selectedValueState(kind,id) {
      if(!id)return undefined;
      if(this._list(kind).includes(id))return this._hass.states[id];
      const c=this._cfg,own=ownEntities(c,kind);
      if((c[kind+"_source"]||(own.length?"manual":"auto"))!=="auto"||arr(c[kind+"_exclude"]).includes(id))return undefined;
      return arr(this._disc[kind]).includes(id)?this._hass.states[id]:undefined;
    }
    _displayNumeric(kind,info) {
      const c=this._cfg,mode=c[kind+"_text_mode"],ids=this._list(kind);
      if(mode==="average")info.averageText=this._averageReading(ids,st=>this._numericReading(kind,st));
      if(mode==="value"&&c[kind+"_value_entity"]){
        const id=c[kind+"_value_entity"],st=this._selectedValueState(kind,id);
        if(!st||BAD.includes(st.state))info.selectedText="–";
        else if(kind==="vacuum"||domain(id)==="binary_sensor")info.selectedText=this._fmt(st);
        else{const v=this._numericReading(kind,st);info.selectedText=Number.isFinite(v.n)?this._sensorText("humidity",v.n,v.unit):this._fmt(st);}
      }
      return info;
    }

    _sensorValue(id, st) {
      if (!st || BAD.includes(st.state)) return { n: NaN, unit: "" };
      const climate = domain(st.entity_id) === "climate";
      const attr = id === "temp" ? "current_temperature" : "current_humidity";
      const raw = climate ? st.attributes[attr] : st.state;
      const unit = climate ? (id === "temp" ? this._hass.config?.unit_system?.temperature || "°C" : "%") : st.attributes.unit_of_measurement || "";
      return { n: num(raw, NaN), unit };
    }

    _sensorText(id, n, unit) {
      return Number.isFinite(n) ? `${n.toFixed(id === "temp" ? 1 : 0).replace(/\.0$/, "")}${unit ? (unit === "°C" || unit === "%" ? "" : " ") + unit : ""}` : "–";
    }

    _vacuumInfo(st) {
      const state = st.state;
      const styles = {
        cleaning:["mdi:robot-vacuum",INFO], returning:["mdi:home-import-outline",INFO],
        docked:["mdi:robot-vacuum-off",OK], paused:["mdi:pause-circle",WARN],
        idle:["mdi:robot-vacuum",DIM], error:["mdi:alert-circle",ERR]
      };
      const [icon,color] = styles[state] || ["mdi:robot-vacuum", BAD.includes(state) ? WARN : DIM];
      const battery = num(st.attributes?.battery_level, NaN);
      const features = st.attributes?.supported_features;
      return { icon,color,active:["cleaning","returning","error"].includes(state),battery:Number.isFinite(battery) ? clamp(battery,0,100) : null,
        fan:st.attributes?.fan_speed, fans:arr(st.attributes?.fan_speed_list), features, unavailable:BAD.includes(state),
        value:styles[state] ? t(`vac.${state}`) : BAD.includes(state) ? t("rt.unavailable") : this._fmt(st) };
    }

    _collect(kind, ids = null) {
      const h = this._hass;
      const S = h.states;
      const c = this._cfg;
      const items = [];
      const T = (s) => {
        const t = Date.parse(s?.last_changed);
        return Number.isFinite(t) ? t : 0;
      };
      if (kind === "offline" && ids===null) {
        const own = arr(c.offline_entities);
        const manual = (c.offline_source || (own.length ? "manual" : "auto")) === "manual";
        const exc = new Set(arr(c.offline_exclude));
        const seen = new Set();
        const addEntity = (id) => {
          const s = S[id];
          if (s && s.state === "unavailable" && !seen.has(id)) {
            seen.add(id);
            items.push({ id, name: s.attributes.friendly_name || id, active: true, icon: "mdi:wifi-off", color: ERR, changed: T(s) });
          }
        };
        if (manual) own.forEach(addEntity);
        else {
          const dev = this._disc.devices || {};
          Object.keys(dev).forEach((d) => {
            if (dev[d].some((i) => exc.has(i))) return;
            const ids = dev[d].filter((i) => S[i]);
            if (!ids.length || !ids.every((i) => S[i].state === "unavailable")) return;
            ids.forEach((i) => seen.add(i));
            const info = h.devices?.[d];
            items.push({ id: ids[0], name: info?.name_by_user || info?.name || ids[0], active: true, icon: "mdi:wifi-off", color: ERR, changed: Math.max(...ids.map((i) => T(S[i]))) });
          });
          arr(c.offline_include).filter((i) => !exc.has(i)).forEach(addEntity);
        }
        return { items, active: items.length, total: items.length };
      }
      const limit = num(c.batteries_limit, 10);
      (ids??(kind === "power" ? this._powerIds() : this._list(kind))).forEach((id) => {
        const s = S[id];
        if (!s) return;
        const st = s.state;
        const base = { id, name: s.attributes.friendly_name || id, changed: T(s), state: st, position: s.attributes.current_position };
        if (kind === "batteries") {
          const bin = domain(id) === "binary_sensor";
          const n = parseFloat(st);
          const unavail = BAD.includes(st) || (!bin && !Number.isFinite(n));
          const low = bin ? st === "on" : Number.isFinite(n) && n < limit;
          const level = unavail ? -1 : bin ? (low ? 0 : 100) : n;
          items.push({ ...base, unavail, level, active: unavail || low, icon: battIcon(level, unavail), color: unavail ? WARN : low ? ERR : OK });
          return;
        }
        if (kind === "vacuum") { items.push({ ...base, ...this._vacuumInfo(s) }); return; }
        if (kind === "light") {
          const active = st === "on";
          items.push({ ...base, active, icon: active ? "mdi:lightbulb" : "mdi:lightbulb-outline", color: active ? this._accent : DIM, dimmable: this._dimmable(s), unavailable: BAD.includes(st), brightness: active ? this._lightInfo([id]).brightness : 0 });
          return;
        }
        if (GROUPABLE.includes(kind)) {
          const v = this._sensorValue(kind, s);
          items.push({ ...base, active: Number.isFinite(v.n), icon: ICON_OF[kind], color: DIM, value: this._sensorText(kind, v.n, v.unit) });
          return;
        }
        if (BAD.includes(st)) return;
        if (kind === "openings") {
          const door = ["door", "garage_door"].includes(s.attributes.device_class);
          const open = st === "on";
          items.push({ ...base, door, active: open, color: open ? ERR : DIM, icon: open ? (door ? "mdi:door-open" : "mdi:window-open-variant") : door ? "mdi:door-closed" : "mdi:window-closed-variant" });
        } else if (kind === "locks") {
          const locked = st === "locked";
          items.push({ ...base, active: !locked, color: locked ? OK : ERR, icon: locked ? "mdi:lock" : "mdi:lock-open-variant" });
        } else if (kind === "power") {
          const on = st === "on";
          const light = domain(id) === "light";
          items.push({ ...base, active: on, color: on ? this._accent : DIM, icon: light ? (on ? "mdi:lightbulb" : "mdi:lightbulb-outline") : on ? "mdi:toggle-switch" : "mdi:toggle-switch-off-outline" });
        } else if (kind === "switches") {
          const on = st === "on";
          items.push({ ...base, active: on, color: on ? this._accent : DIM, icon: on ? "mdi:toggle-switch" : "mdi:toggle-switch-off-outline" });
        } else if (kind === "covers") {
          const open = st !== "closed";
          items.push({ ...base, active: open, color: open ? INFO : DIM, icon: open ? "mdi:window-shutter-open" : "mdi:window-shutter" });
        }
      });
      const active = items.filter((i) => i.active).length;
      return { items, active, total: items.length };
    }

    _sortItems(kind, items) {
      const mode = kind === "batteries" ? "level" : kind === "offline" ? "recent" : this._cfg[`${kind}_sort`] || SORT_DEFAULT[kind] || "manual";
      const a = items.slice();
      if (mode === "alpha") a.sort((x, y) => x.name.localeCompare(y.name, "de"));
      else if (mode === "state") a.sort((x, y) => Number(y.active) - Number(x.active));
      else if (mode === "recent") a.sort((x, y) => y.changed - x.changed);
      else if (mode === "level") a.sort((x, y) => x.level - y.level);
      return a;
    }

    /* ---------- Update ---------- */
    set hass(h) {
      const previous=this._hass;
      this._hass=h;
      setLang(h&&h.language);
      if(!this._built||!h)return;
      if(this._dlgEl&&(previous?.themes!==h.themes||previous?.selectedTheme!==h.selectedTheme||previous?.darkMode!==h.darkMode))syncDialogNativeTheme(this._dlgEl,this,this._cfg);
      const area=h.areas?.[this._cfg.area];
      const unit=h.config?.unit_system?.temperature;
      const fullMeta=this._renderLang!==LANG||this._renderAreaName!==area?.name||this._renderAreaIcon!==area?.icon||this._renderUnit!==unit;
      this._renderLang=LANG;this._renderAreaName=area?.name;this._renderAreaIcon=area?.icon;this._renderUnit=unit;
      if(fullMeta||this._force)this.shadowRoot.querySelectorAll(".rsc-sub-arrow").forEach(el=>el.setAttribute("aria-label",t("rt.submenu")));
      const discChanged=this._discover();
      if(discChanged)this._cc={};
      if(discChanged||!this._watch)this._watch=this._buildWatch();
      const full=this._force||discChanged||fullMeta;
      let dirty=null;
      const S=h.states;
      if(full)this._prev=Object.create(null);
      for(const id of this._watch){
        const prev=this._prev[id],next=S[id];
        if(!full&&prev===next)continue;
        this._prev[id]=next;
        if(full)continue;
        for(const group of this._deps.get(id)){
          if(group.startsWith("sub:")){
            if(group==="sub:"+this._subOwner)(dirty||(dirty=new Set())).add(group);
          }else if(group==="offline"){
            // Offline summaries depend on existence/unavailability, not ordinary value changes.
            if((!prev)!==(!next) || (prev?.state==="unavailable")!==(next?.state==="unavailable") ||
              (this._dlg?.kind==="offline"&&next?.state==="unavailable"))(dirty||(dirty=new Set())).add(group);
          }else (dirty||(dirty=new Set())).add(group);
        }
      }
      let memberDirty=false;
      if(this._dlgMemberStates)for(const [id,st] of this._dlgMemberStates)if(S[id]!==st){memberDirty=true;break;}
      if(!full&&!dirty?.size){if(memberDirty)this._renderDlg();return;}
      this._force=false;
      let render=full;
      if(!render&&dirty)for(const g of dirty)if(!g.startsWith("sub:")&&this._groupNeeded(g)){render=true;break;}
      if(render)this._update(full?null:dirty);
      if(this._subOwner&&this._els[this._subOwner]?.el.classList.contains("hidden"))this._closeSubmenu();
      if(this._subOwner&&(full||dirty?.has("sub:"+this._subOwner)))this._renderSubmenu();
      if(this._layoutDirty)this._layout();
      const dlg=this._dlg?.kind;
      if(dlg&&dlg!=="confirm"&&(memberDirty||full||dirty?.has(dlg)||(dirty?.has("light")&&["power","switches"].includes(dlg))))this._renderDlg();
    }

    // Sichtbarkeit: immer / nur wenn aktiv / ausblenden
    _vis(id) {
      const c = this._cfg;
      return c[`${id}_visibility`] || (c[`${id}_hide`] ? "hidden" : DEFVIS[id] || "always");
    }
    _show(id, present, active = true) {
      const v = this._vis(id);
      const on = !!present && v !== "hidden" && (v !== "active" || !!active);
      const el=this._els[id].el;
      if(el.classList.contains("hidden")===on){el.classList.toggle("hidden",!on);this._layoutDirty=true;}
      return on;
    }

    _fmt(st) {
      const h = this._hass;
      if (typeof h.formatEntityState === "function") {
        try {
          return h.formatEntityState(st);
        } catch (e) {
          /* Fallback unten */
        }
      }
      const u = st.attributes?.unit_of_measurement;
      return u ? `${st.state} ${u}` : st.state;
    }

    _setText(id, txt) {
      const n = this._els[id].mq || this._els[id].t;
      if(n.textContent!==txt){
        if(id==="name"||!!n.textContent!==!!txt||(!["nowplaying","alarmtext"].includes(id)&&this._cfg[id+"_span"]==null&&this._colw()>0&&this._textPixels(id,n.textContent)!==this._textPixels(id,txt)))this._layoutDirty=true;
        n.textContent=txt;
        if(id==="nowplaying"||id==="alarmtext")this._queueMarquee();
      }
    }

    // Text neben dem Icon
    _text(id, value, info) {
      const c = this._cfg;
      const S = this._hass.states;
      const mode = c[`${id}_text_mode`] || "value";
      const W = WORDS.includes(id) ? [t(`word.${id}.on`), t(`word.${id}.off`)] : null;
      switch (mode) {
        case "average":
          return info?.averageText ?? value ?? "";
        case "value":
          return info?.selectedText ?? value ?? "";
        case "battery":
          return id === "vacuum" ? info?.batteryText || "–" : value || "";
        case "fan":
          return id === "vacuum" ? info?.fanText || "–" : value || "";
        case "title": {
          const e = this._entOf(id);
          return (e && S[e]?.attributes?.friendly_name) || "";
        }
        case "entity": {
          const st = S[c[`${id}_text_entity`]];
          return st ? this._fmt(st) : "";
        }
        case "manual":
          return c[`${id}_text`] || "";
        case "count_of":
          return info && W ? `${info.active}/${info.total} ${W[0]}` : value || "";
        case "count_on":
          return info && W ? `${info.active} ${W[0]}` : value || "";
        case "count_off":
          return info && W ? `${info.total - info.active} ${W[1]}` : value || "";
        default:
          return "";
      }
    }

    // Eingebaute Standardfarbe (nur CO2: gelb ab 1000, rot ab 1500 ppm); alles Weitere läuft über die Alarme
    _color(id, n, def) {
      const D = DEFTHR[id];
      if (!D || !Number.isFinite(n)) return def;
      if (n >= D.alarm) return ERR;
      if (n >= D.warn) return WARN;
      return def;
    }

    _set(id, icon, value, color, n, info) {
      const c = this._cfg;
      const e = this._els[id];
      if (icon !== undefined && e.ic.icon !== icon) e.ic.icon = icon;
      const disp = c[`${id}_display`] || (DEFMODE[id] ? "icon_text" : "icon");
      const txt = disp === "icon" ? "" : this._text(id, value, info);
      this._setText(id, txt);
      e.el.classList.toggle("textonly", (disp === "text" || disp === "text_plain") && !!txt);
      e.el.classList.toggle("plain", (disp === "text_plain" && !!txt) || disp === "icon_text_plain");
      const col = this._color(id, n, color) || "";
      if (e._c !== col) {
        e._c = col;
        e.el.style.setProperty("--c", col);
      }
    }

    /* ---------- Alarme ---------- */
    // Wert eines Alarms: Zustand der Entität oder ein gewähltes Attribut (volume_level wird in % umgerechnet)
    _alarmRaw(i) {
      const c = this._cfg;
      const st = this._hass.states[c[`alarm${i}_entity`]];
      if (!st) return undefined;
      const attr = c[`alarm${i}_attribute`];
      if (!attr) return st.state;
      let v = st.attributes?.[attr];
      if (attr === "volume_level" && typeof v === "number") v = Math.round(v * 1000) / 10;
      return v;
    }

    _alarmHit(i) {
      const c = this._cfg;
      const raw = this._alarmRaw(i);
      if (raw === undefined || raw === null) return false;
      const trig = c[`alarm${i}_trigger`] || "true";
      const n = parseFloat(raw);
      const v = num(c[`alarm${i}_value`], undefined);
      const from = num(c[`alarm${i}_from`], undefined);
      const to = num(c[`alarm${i}_to`], undefined);
      const sv = String(raw).toLowerCase();
      switch (trig) {
        case "below":
          return Number.isFinite(n) && v !== undefined && n < v;
        case "above":
          return Number.isFinite(n) && v !== undefined && n > v;
        case "outside":
          return Number.isFinite(n) && from !== undefined && to !== undefined && (n < from || n > to);
        case "false":
          return raw === false || FALSE_V.includes(sv);
        default:
          return raw === true || TRUE_V.includes(sv);
      }
    }

    _alarmValueText(i) {
      const c = this._cfg;
      const st = this._hass.states[c[`alarm${i}_entity`]];
      if (!st) return "";
      if (c[`alarm${i}_attribute`]) {
        const raw = this._alarmRaw(i);
        return typeof raw === "number" ? String(Math.round(raw * 10) / 10) : String(raw ?? "");
      }
      return this._fmt(st);
    }

    // Platzhalter: {value} {limit} {name} {sensor.xyz} (Zustand) {sensor.xyz|attribut}
    _alarmText(i) {
      const c = this._cfg;
      const S = this._hass.states;
      const st = S[c[`alarm${i}_entity`]];
      const trig = c[`alarm${i}_trigger`] || "true";
      const limit = trig === "outside" ? `${c[`alarm${i}_from`] ?? ""}–${c[`alarm${i}_to`] ?? ""}` : c[`alarm${i}_value`] ?? "";
      const name = st?.attributes?.friendly_name || c[`alarm${i}_entity`] || "";
      const value = this._alarmValueText(i);
      let t = c[`alarm${i}_text`];
      if (!t) return `${name}: ${value}`;
      t = t.replace(/\{([a-z_]+\.[a-z0-9_]+)(?:\|([a-z0-9_]+))?\}/gi, (m, e, a) => {
        const s = S[e];
        if (!s) return m;
        return a ? String(s.attributes?.[a] ?? "") : this._fmt(s);
      });
      return t.replace(/\{value\}/g, value).replace(/\{limit\}/g, String(limit)).replace(/\{name\}/g, name);
    }

    _update(dirty=null) {
      const h = this._hass;
      const S = h.states;
      const c = this._cfg;
      const needed=id=>!dirty||(dirty.has(id)&&this._groupNeeded(id));
      if(needed("light")){
      /* Licht / Balken */
      const lights = this._lightInfo();
      const lon = lights.active > 0;
      const bri = lights.brightness;
      const rgb = lights.rgb;
      const accent = `rgb(${rgb.join(",")})`;
      if(dirty&&this._accent!==accent){dirty.add("power");dirty.add("switches");for(let i=1;i<=5;i++)dirty.add("btn"+i);}
      this._accent = accent;
      const fw = bri / 100;
      const fc = `rgba(${rgb.join(",")},${clamp(num(c.bar_opacity, 0.35), 0, 1)})`;
      if (this._fw !== fw) this._fill.style.transform = `scaleX(${(this._fw = fw)})`;
      if (this._fc !== fc) this._fill.style.backgroundColor = this._fc = fc;

      /* Kopfzeile: Raum-Icon, Name */
      const area = c.area ? h.areas?.[c.area] : undefined;
      this._show("icon", true);
      this._set("icon", c.icon || area?.icon || "mdi:home", "", lon ? accent : DIM);
      const nm = c.name || area?.name || "";
      this._show("name", !!nm);
      this._setText("name", nm);

      /* Licht-Chip */
      if (this._show("light", lights.total > 0, lon)) {
        const chosen=c.light_text_mode==="value"?c.light_value_entity:null;
        if(chosen){
          const st=this._selectedValueState("light",chosen);
          lights.selectedText=!st||BAD.includes(st.state)?"–":st.state==="on"?this._dimmable(st)?this._lightInfo([chosen]).brightness+"%":this._fmt(st):t("rt.off");
        }
        // Keep the existing on-light mean and background bar independent of display choice.
        this._set("light",lon?"mdi:lightbulb":"mdi:lightbulb-outline",lon?bri+"%":t("rt.off"),lon?accent:DIM,lon?bri:NaN,lights);
      }

      }
      const accent=this._accent;
      /* Power */
      if(needed("power")){
      const pids = this._powerIds().filter((i) => S[i]);
      const pcnt = pids.filter((i) => S[i].state === "on").length;
      if (this._show("power", pids.length > 0, pcnt > 0)) this._set("power", "mdi:power", String(pcnt), pcnt > 0 ? accent : DIM, pcnt, { active: pcnt, total: pids.length });

      }
      /* Sensoren (sensor oder climate) */
      const sensor = (id, icon) => {
        if(!needed(id))return;
        const states = this._list(id).map(e => S[e]).filter(Boolean);
        if (!this._show(id, states.length > 0)) return;
        // Legacy value mode without a selected entity retains the historical average.
        const chosen=c[id+"_text_mode"]==="value"?c[id+"_value_entity"]:null;
        if(chosen){
          const st=this._selectedValueState(id,chosen);
          const {n,unit}=this._sensorValue(id,st);
          this._set(id,icon,this._sensorText(id,n,unit),id==="co2"?OK:DIM,n);
          return;
        }
        const values = states.map(st => this._sensorValue(id, st)).filter(v => Number.isFinite(v.n));
        const unit = values[0]?.unit || "";
        // HA liefert üblicherweise einheitliche Einheiten; niemals ungleiche Einheiten mitteln.
        const numbers = values.map(v => v.unit === unit ? v.n : id === "temp" && unit === "°C" && v.unit === "°F" ? (v.n - 32) * 5 / 9 : id === "temp" && unit === "°F" && v.unit === "°C" ? v.n * 9 / 5 + 32 : NaN).filter(Number.isFinite);
        const n = numbers.length ? numbers.reduce((x, y) => x + y, 0) / numbers.length : NaN;
        this._set(id, icon, this._sensorText(id, n, unit), id === "co2" ? OK : DIM, n);
      };
      sensor("temp", "mdi:thermometer");
      sensor("humidity", "mdi:water-percent");
      sensor("co2", "mdi:molecule-co2");

      /* Fenster / Türen */
      if(needed("openings")){
        const col = this._collect("openings");
        const open = col.items.filter((i) => i.active);
        if (this._show("openings", col.total > 0, open.length > 0)) {
          let icon;
          if (open.length) icon = open.some((i) => i.door) ? "mdi:door-open" : "mdi:window-open-variant";
          else icon = col.items.every((i) => i.door) ? "mdi:door-closed" : "mdi:window-closed-variant";
          this._set("openings", icon, open.length ? String(open.length) : "", open.length ? ERR : DIM, open.length, col);
        }
      }

      /* Schlösser */
      if(needed("locks")){
        const col = this._collect("locks");
        if (this._show("locks", col.total > 0, col.active > 0)) {
          const unl = col.active;
          const locked = col.total - unl;
          const jam = col.items.some((i) => i.state === "jammed");
          if (jam) this._set("locks", "mdi:lock-alert", String(unl || ""), ERR, unl, col);
          else if (unl === 0) this._set("locks", "mdi:lock", "", OK, unl, col);
          else if (locked === 0) this._set("locks", "mdi:lock-open-variant", String(unl), ERR, unl, col);
          else this._set("locks", "mdi:lock-alert", `${locked}/${col.total}`, WARN, unl, col);
        }
      }

      /* Schalter */
      if(needed("switches")){
        const col = this._collect("switches");
        if (this._show("switches", col.total > 0, col.active > 0)) {
          this._set("switches", col.active > 0 ? "mdi:toggle-switch" : "mdi:toggle-switch-off-outline", String(col.active), col.active > 0 ? accent : DIM, col.active, col);
        }
      }

      /* Rollos */
      if(needed("covers")){
        const col = this._displayNumeric("covers",this._collect("covers"));
        if (this._show("covers", col.total > 0, col.active > 0)) {
          this._set("covers", col.active > 0 ? "mdi:window-shutter-open" : "mdi:window-shutter", String(col.active), col.active > 0 ? INFO : DIM, col.active, col);
        }
      }

      /* Batterien: Standard "nur wenn aktiv" (unter dem Limit oder nicht verfügbar) */
      if(needed("batteries")){
        const col = this._displayNumeric("batteries",this._collect("batteries"));
        if (this._show("batteries", col.total > 0, col.active > 0)) {
          if (col.active > 0) {
            const onlyUnavail = col.items.filter((i) => i.active).every((i) => i.unavail);
            this._set("batteries", onlyUnavail ? "mdi:battery-unknown" : "mdi:battery-alert", String(col.active), ERR, col.active, col);
          } else this._set("batteries", "mdi:battery-check", "", OK, 0, col);
        }
      }

      /* Offline-Geräte: Standard "nur wenn aktiv" (mindestens eines offline) */
      if(needed("offline")){
        const col = this._collect("offline");
        const manualOff = (c.offline_source || (arr(c.offline_entities).length ? "manual" : "auto")) === "manual";
        const known = manualOff ? arr(c.offline_entities).length > 0 : Object.keys(this._disc.devices || {}).length > 0 || arr(c.offline_include).length > 0;
        if (this._show("offline", col.active > 0 || known, col.active > 0)) {
          if (col.active > 0) this._set("offline", "mdi:wifi-off", String(col.active), ERR, col.active, col);
          else this._set("offline", "mdi:wifi", "", OK, 0, col);
        }
      }

      /* Saugroboter: Fehler > Reinigung > Rückkehr > Pause > Station > Leerlauf. */
      if(needed("vacuum")){
        const col = this._displayNumeric("vacuum",this._collect("vacuum"));
        const priority = ["error","cleaning","returning","paused","docked","idle"];
        const best = priority.map(st => col.items.find(i => i.state === st)).find(Boolean) || col.items[0];
        if (this._show("vacuum", !!best, col.active > 0)) {
          const batteryText = col.items.filter(i => i.battery != null).map(i => `${Math.round(i.battery)}%`).join(" / ");
          const fanText = [...new Set(col.items.map(i => i.fan).filter(v => v != null && v !== ""))].join(" / ");
          this._set("vacuum",best.icon,best.value,best.color,NaN,{...col,batteryText,fanText});
        }
      }

      /* Mediaplayer */
      if(needed("media")){
      const me = this._ent("media");
      const ms = me ? S[me] : undefined;
      const mActive = !!ms && !["off", "standby", "idle", "unavailable", "unknown"].includes(ms.state);
      if (this._show("media", !!ms, mActive)) {
        const st = ms.state;
        const icon = st === "playing" ? "mdi:play-circle" : st === "paused" ? "mdi:pause-circle" : "mdi:play-circle-outline";
        this._set("media", icon, this._fmt(ms), st === "playing" ? INFO : DIM, NaN);
      }

      /* Now Playing: eigene Zeile "Now playing: App - Interpret - Titel" (bei Apple TV/Netflix oft nur die App) */
      let np = "";
      if (c.media_nowplaying && ms && !["off", "standby", "unavailable", "unknown"].includes(ms.state)) {
        const a = ms.attributes || {};
        const parts = [a.app_name, a.media_artist, a.media_title || a.media_series_title].filter((x) => x && String(x).trim());
        const label = ms.state === "paused" ? t("rt.paused") : c.media_nowplaying_label || t("rt.nowplaying_label");
        if (parts.length) np = `${label}: ${parts.join(" - ")}`;
      }
      if (this._show("nowplaying", !!np)) {
        // Icon zeigt den Zustand: läuft = Play (blau), pausiert = Pause, sonst Play-Umriss
        const st = ms.state;
        this._els.nowplaying.ic.icon = st === "playing" ? "mdi:play-circle" : st === "paused" ? "mdi:pause-circle" : "mdi:play-circle-outline";
        this._els.nowplaying.el.style.setProperty("--c", st === "playing" ? INFO : DIM);
        this._setText("nowplaying", np);
      }

      }
      /* Personen */
      if(needed("presence")){
      const pr = this._list("presence").filter((i) => S[i]);
      const pn = pr.filter((i) => ["on", "home"].includes(S[i].state)).length;
      if (this._show("presence", pr.length > 0, pn > 0)) this._set("presence", pn > 1 ? "mdi:account-multiple" : "mdi:account", String(pn), pn > 0 ? OK : DIM, pn, { active: pn, total: pr.length });

      }
      /* Zusatz-Buttons */
      for (let i = 1; i <= 5; i++) {
        const id = `btn${i}`;
        if(!needed(id))continue;
        const e = c[`${id}_entity`];
        const st = e ? S[e] : undefined;
        const icon = c[`${id}_icon`] || st?.attributes?.icon;
        const act = st ? ACTIVE.includes(st.state) : false;
        if (!this._show(id, !!(c[`${id}_icon`] || st), act)) continue;
        let info;
        if(c[id+"_text_mode"]==="average"){
          const ids=arr(c[id+"_average_entities"]);
          info={averageText:this._averageReading(ids.length?ids:arr(e),st=>this._numericReading("btn",st),1)};
        }
        this._set(id, icon || "mdi:gesture-tap", st ? this._fmt(st) : "", act ? cssColor(c[id+"_color"]) || accent : DIM, st ? parseFloat(st.state) : NaN,info);
      }

      /* Alarme (priority shared by all five alarms) */
      if(needed("alarms")){
      let cardAlarm = null;
      let textAlarm = null;
      let frameAlarm=null;
      for (let i = 1; i <= 5; i++) {
        const id = `alarm${i}`;
        const hit = !!c[`${id}_entity`] && this._alarmHit(i);
        const show = c[`${id}_show`] || "icon";
        const color = cssColor(c[`${id}_color`]) || ERR;
        const effect=c[`${id}_effect`]||"pulse",pulse=effect==="pulse";
        if(hit&&effect==="frame"&&!frameAlarm)frameAlarm={color,width:clamp(num(c[id+"_frame_width"],3),1,10),duration:clamp(num(c[id+"_frame_duration"],3),.5,20),length:clamp(num(c[id+"_frame_length"],22),5,90),glow:c[id+"_frame_glow"]===true};
        const hasIcon = ["icon", "icon_big", "card_icon"].includes(show); // Icon als eigene Zelle im Raster
        const textIcon = ["card_text_icon", "text_icon"].includes(show); // Icon vor dem Alarmtext
        if (hit && effect!=="frame" && show.startsWith("card") && !cardAlarm) cardAlarm = { color, pulse };
        if (hit && show.includes("text") && !textAlarm) textAlarm = { color, pulse, text: this._alarmText(i), icon: textIcon ? c[`${id}_icon`] || "mdi:alert" : null };
        if (this._show(id, hit && hasIcon)) {
          this._set(id, c[`${id}_icon`] || "mdi:alert", this._alarmValueText(i), color, NaN);
          this._els[id].el.classList.toggle("pulse", pulse);
        }
      }
      if (this._show("alarmtext", !!textAlarm)) {
        const e = this._els.alarmtext;
        e.ic.style.display = textAlarm.icon ? "" : "none";
        if (textAlarm.icon) e.ic.icon = textAlarm.icon;
        this._setText("alarmtext", textAlarm.text);
        e.el.style.setProperty("--c", textAlarm.color);
        e.el.classList.toggle("pulse", textAlarm.pulse);
      }
      this._setAlarmFrame(frameAlarm);
      this._alarmCard.classList.toggle("on", !!cardAlarm);
      this._alarmCard.classList.toggle("pulse", !!cardAlarm?.pulse);
      if (cardAlarm && this._ac !== cardAlarm.color) {
        this._ac = cardAlarm.color;
        this._alarmCard.style.setProperty("--alarm-c", cardAlarm.color);
      }
      }
    }

    // Lazy SVG creation: ordinary cards never allocate an animated surface.
    _setAlarmFrame(alarm){
      if(!alarm){if(this._frame)this._frame.classList.remove("on");return;}
      if(!this._frame){
        const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
        svg.classList.add("rsc-alarm-frame");svg.setAttribute("aria-hidden","true");
        for(const cls of ["track","runner"]){
          const rect=document.createElementNS(ns,"rect");rect.classList.add(cls);rect.setAttribute("pathLength","100");svg.appendChild(rect);
        }
        this.shadowRoot.querySelector("ha-card").appendChild(svg);this._frame=svg;
      }
      const key=JSON.stringify(alarm);
      if(this._frameKey!==key){
        this._frameKey=key;
        for(const [k,v] of Object.entries({color:alarm.color,width:alarm.width+"px",duration:alarm.duration+"s"}))this._frame.style.setProperty("--frame-"+k,v);
        this._frame.classList.toggle("glow",alarm.glow);
        this._frame.lastElementChild.setAttribute("stroke-dasharray",alarm.length+" "+(100-alarm.length));
      }
      const wasOn=this._frame.classList.contains("on");this._frame.classList.add("on");if(!wasOn||this._frameGeometryKey!==key){this._frameGeometryKey=key;this._sizeAlarmFrame();}
    }
    _sizeAlarmFrame(){
      if(!this._frame?.classList.contains("on"))return;
      const card=this._frame.parentElement,w=card.clientWidth,h=card.clientHeight;
      if(w<=0||h<=0)return;
      const a=JSON.parse(this._frameKey),inset=a.width/2+.5;
      const radius=Math.max(0,parseFloat(getComputedStyle(card).borderTopLeftRadius)||0);
      const key=[w,h,inset,radius].join("|");if(this._frameSizeKey===key)return;this._frameSizeKey=key;
      this._frame.setAttribute("viewBox","0 0 "+w+" "+h);
      for(const rect of this._frame.children)for(const [k,v] of Object.entries({x:inset,y:inset,width:Math.max(0,w-2*inset),height:Math.max(0,h-2*inset),rx:Math.max(0,radius-inset)}))rect.setAttribute(k,String(v));
    }

    /* ---------- Dialoge ---------- */
    _armTimer() {
      clearTimeout(this._dlgTimer);
      const sec = num(this._cfg.dialog_timeout, 0);
      if (sec > 0 && !this._draggingLight) this._dlgTimer = setTimeout(() => this._closeDlg(), sec * 1000);
    }
    _armSubmenuTimer() {
      clearTimeout(this._subTimer);
      const sec = num(this._cfg.dialog_timeout,0);
      if (sec > 0) this._subTimer = setTimeout(()=>this._closeSubmenu(),sec*1000);
    }
    _openSubmenu(id) {
      if (this._subOwner === id) return this._closeSubmenu();
      this._closeDlg();
      const owner = this._els[id]?.el;
      if (!owner || owner.classList.contains("hidden") || !this._submenu(id).length) return;
      this._subOwner = id;
      const arrow = owner.querySelector(".rsc-sub-arrow");
      arrow?.setAttribute("aria-expanded","true");
      const panel = document.createElement("div");
      panel.className = "rsc-inline-menu";
      applyDialogSurface(panel,this._cfg);
      panel.id = "rsc-inline-"+id;
      panel.setAttribute("role","group");
      this._subPanel = panel;
      owner.after(panel);
      for (const ev of ["pointerdown","pointerup","pointercancel","dblclick"]) panel.addEventListener(ev,e=>{e.stopPropagation();this._armSubmenuTimer();});
      panel.addEventListener("click", e=>{
        e.stopPropagation();
        const entry=e.target.closest("[data-sub-entry]");
        if (!entry) return;
        const item=this._submenu(id)[Number(entry.dataset.subEntry)];
        this._closeSubmenu();
        if (item) this._run(item.action || (item.entity ? {action:"more-info"} : null),id,item.entity || null);
      });
      this._subOutside = e=>{
        const path=e.composedPath();
        if (!path.includes(panel) && !path.includes(arrow)) this._closeSubmenu();
      };
      this._subKey = e=>{
        if(e.key==="Escape"){e.preventDefault();this._closeSubmenu();arrow?.focus({preventScroll:true});}
      };
      document.addEventListener("click",this._subOutside,true);
      document.addEventListener("keydown",this._subKey);
      this._armSubmenuTimer();
      this._renderSubmenu();
      this._lk=null;
      this._layout();
    }
    _renderSubmenu() {
      const panel=this._subPanel,id=this._subOwner;
      if(!panel||!id)return;
      const title=this._submenuTitle(id),entries=this._submenu(id);
      if(!this._subRows){
        const heading=document.createElement("div");
        heading.className="rsc-sub-heading";panel.append(heading);this._subHeading=heading;
        this._subRows=entries.map((entry,i)=>{
          const button=document.createElement("button"),icon=document.createElement("ha-icon"),label=document.createElement("span");
          button.type="button";button.className="rsc-sub-item";button.dataset.subEntry=String(i);
          label.className="rsc-sub-label";button.append(icon,label);panel.append(button);
          return {button,icon,label,value:null,color:null};
        });
      }
      if(this._subHeading.textContent!==title){this._subHeading.textContent=title;panel.setAttribute("aria-label",title);}
      for(let i=0;i<entries.length;i++){
        const entry=entries[i],row=this._subRows[i],st=this._hass.states[entry.entity];
        const active=!!st&&!BAD.includes(st.state)&&(entry.active_state!=null&&entry.active_state!==""?String(st.state)===String(entry.active_state):ACTIVE.includes(st.state));
        const label=entry.label||st?.attributes?.friendly_name||entry.entity||t("ed.submenu_n",{n:i+1});
        const icon=entry.icon||st?.attributes?.icon||"mdi:gesture-tap",color=active?cssColor(entry.color)||INFO:DIM;
        if(row.button.classList.contains("active")!==active)row.button.classList.toggle("active",active);
        if(row.color!==color){row.color=color;row.button.style.setProperty("--sub-c",color);}
        if(row.icon.icon!==icon)row.icon.icon=icon;
        if(row.label.textContent!==label)row.label.textContent=label;
        if(st){
          if(!row.value){row.value=document.createElement("span");row.value.className="rsc-sub-value";row.button.append(row.value);}
          const value=this._fmt(st);
          if(row.value.textContent!==value)row.value.textContent=value;
        }else if(row.value){row.value.remove();row.value=null;}
      }
    }
    _closeSubmenu() {
      clearTimeout(this._subTimer);
      if(this._subOutside)document.removeEventListener("click",this._subOutside,true);
      if(this._subKey)document.removeEventListener("keydown",this._subKey);
      this._subOutside=this._subKey=null;
      if(!this._subOwner)return;
      this._els[this._subOwner]?.el.querySelector(".rsc-sub-arrow")?.setAttribute("aria-expanded","false");
      this._subPanel?.remove();
      this._subOwner=this._subPanel=this._subRows=this._subHeading=null;
      this._lk=null;
      if(this._built && this._grid)this._layout();
    }
    _submenuTitle(id) {
      if (/^btn\d$/.test(id)) return t("ed.button_n",{n:id.slice(3)});
      if (/^alarm\d$/.test(id)) return t("ed.alarm_n",{n:id.slice(5)});
      if (id === "icon") return t("sec.roomicon");
      if (id === "name") return t("f.name");
      if (id === "alarmtext") return t("sec.alarms");
      if (id === "nowplaying") return t("order.nowplaying");
      return t(`el.${id}`);
    }
    _openDlg(kind) {
      this._closeSubmenu();
      this._dlg = { kind, expanded:new Map() };
      this._openedAt = Date.now();
      this._armTimer();
      this._renderDlg();
    }
    _openConfirm(text, fn, mode = "dialog") {
      this._closeSubmenu();
      this._dlg = { kind: "confirm", text, fn, mode, pin: "" };
      this._openedAt = Date.now();
      this._armTimer();
      this._renderDlg();
    }
    _closeDlg() {
      clearTimeout(this._dlgTimer);
      this._closeSubmenu();
      if (this._dlgEl) this._dlgEl.remove();
      this._dlgEl = null;
      this._draggingLight = false;
      this._dlgStyle = null;
      this._dlgHtml = null;
      this._dlgMemberStates=null;
      this._dlgRowKinds=null;
      this._dlg = null;
    }

    _confirmNow() {
      const fn = this._dlg?.fn;
      this._closeDlg();
      if (fn) fn();
    }

    _pinKey(key) {
      const d = this._dlg;
      if (!d || d.kind !== "confirm" || d.mode !== "code") return;
      if (key === "Escape") return this._closeDlg();
      const code = String(this._cfg.power_confirm_code);
      const dots = this._dlgEl.querySelector(".rsc-pin-dots");
      const error = this._dlgEl.querySelector(".rsc-pin-error");
      if (key === "Backspace") d.pin = d.pin.slice(0, -1);
      else if (/^\d$/.test(key) && d.pin.length < code.length) d.pin += key;
      else return;
      error.textContent = "";
      dots.classList.remove("rsc-wrong");
      if (d.pin.length === code.length) {
        if (d.pin === code) return this._confirmNow();
        d.pin = "";
        error.textContent = t("rt.code_wrong");
        // Neustart der Schüttelanimation ohne erzwungenes Layout.
        requestAnimationFrame(() => { if (dots.isConnected) dots.classList.add("rsc-wrong"); });
      }
      [...dots.children].forEach((el, i) => el.classList.toggle("filled", i < d.pin.length));
      this._armTimer();
    }

    _bindSlide(panel) {
      const track = panel.querySelector(".rsc-slide");
      if (!track) return;
      const grip = track.querySelector(".rsc-slide-grip");
      let pointer = null, origin = 0, travel = 1, progress = 0;
      const draw = () => {
        track.style.setProperty("--slide-x", progress * travel + "px");
        track.style.setProperty("--slide-progress", String(progress));
        track.style.setProperty("--slide-label", String(1 - progress));
      };
      grip.addEventListener("pointerdown", e => {
        if (pointer !== null || e.button !== 0) return;
        e.preventDefault();
        pointer = e.pointerId;
        origin = e.clientX;
        travel = Math.max(1, track.clientWidth - grip.offsetWidth - 8);
        progress = 0;
        track.classList.add("dragging");
        try { grip.setPointerCapture(pointer); } catch {}
        clearTimeout(this._dlgTimer);
      });
      grip.addEventListener("pointermove", e => {
        if (e.pointerId !== pointer) return;
        progress = clamp((e.clientX - origin) / travel, 0, 1);
        draw();
      });
      const finish = (e, confirm) => {
        if (pointer === null || e.pointerId !== pointer) return;
        pointer = null;
        if (confirm && progress >= .9) return this._confirmNow();
        track.classList.remove("dragging");
        progress = 0;
        draw();
        this._armTimer();
      };
      grip.addEventListener("pointerup", e => finish(e, true));
      for (const event of ["pointercancel", "lostpointercapture"]) grip.addEventListener(event, e => finish(e, false));
      grip.addEventListener("contextmenu", e => e.preventDefault());
    }

    _dialogRoots(kind) {
      if(/^btn\d$|^alarm\d$/.test(kind))return arr(this._entOf(kind));
      if(kind==="offline")return [...new Set([...this._collect(kind).items.map(it=>it.id),...this._list(kind).filter(id=>groupMembers(this._hass.states[id]).length)])];
      return kind==="power"?this._powerIds():kind==="media"?arr(this._ent("media")):this._list(kind);
    }
    _dialogRowKind(owner,id) {
      const st=this._hass.states[id],d=domain(id),dc=st?.attributes?.device_class;
      if(d==="light")return "light";
      if(d==="vacuum")return "vacuum";
      if(d==="cover")return "covers";
      if(d==="lock")return "locks";
      if(["switch","input_boolean","fan"].includes(d))return "switches";
      if(d==="group")return "generic";
      if(dc==="battery")return "batteries";
      if(["sensor","climate"].includes(d)&&SENSOR_GROUPS.includes(owner))return owner;
      if(d==="sensor"&&dc==="temperature")return "temp";
      if(d==="sensor"&&dc==="humidity")return "humidity";
      if(d==="sensor"&&dc==="carbon_dioxide")return "co2";
      if(d==="binary_sensor"&&["door","window","opening","garage_door"].includes(dc))return "openings";
      return "generic";
    }
    _dialogItem(owner,id,kind) {
      const st=this._hass.states[id];
      if(st&&kind!=="generic"){
        const it=this._collect(kind,[id]).items[0];
        if(it)return it;
      }
      const d=domain(id),group=groupMembers(st);
      const legacyToggle=d==="group"&&group.length&&group.every(e=>["light","switch","input_boolean","fan"].includes(domain(e)))&&["on","off"].includes(st?.state);
      return {id,name:st?.attributes?.friendly_name||id,icon:st?.attributes?.icon||(group.length?"mdi:folder-outline":ICON_OF[owner]||"mdi:information-outline"),color:DIM,active:st?.state==="on",changed:Date.parse(st?.last_changed)||0,value:!st||BAD.includes(st.state)?t("rt.unavailable"):this._fmt(st),unavailable:!st||BAD.includes(st.state),legacyToggle};
    }
    _dialogTree(owner,id,path=[],budget={remaining:500},rootItem=null) {
      if(budget.remaining--<=0||path.includes(id)||path.length>=16)return "";
      const st=this._hass.states[id],members=groupMembers(st).filter(e=>!path.includes(e));
      let kind=rootItem&&domain(id)!=="group"?owner:this._dialogRowKind(owner,id);
      const item=rootItem&&domain(id)!=="group"?rootItem:this._dialogItem(owner,id,kind);
      if(item.unavailable&&kind!=="light"&&kind!=="vacuum"&&kind!=="batteries"&&kind!=="offline")kind="generic";
      this._dlgMemberStates.set(id,st);
      if(!this._dlgRowKinds.has(id))this._dlgRowKinds.set(id,new Set());
      this._dlgRowKinds.get(id).add(kind);
      const key=[...path,id].join(">");
      const expanded=this._dlg.expanded.get(key)??(this._cfg[owner+"_groups_expanded"]===true);
      const arrow=members.length?`<button class="rsc-group-arrow" data-group-expand="${esc(key)}" aria-expanded="${expanded}" aria-label="${esc(t(expanded?"rt.group_collapse":"rt.group_expand",{name:item.name,count:members.length}))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>`:"";
      const row=this._row(kind,item,arrow);
      if(!members.length||!expanded)return row;
      const children=members.map(e=>this._dialogTree(owner,e,[...path,id],budget)).join("");
      return row+(children?`<div class="rsc-group-children">${children}</div>`:"");
    }
    _dialogTarget(id,kind) {
      return !!id&&this._dlgRowKinds?.get(id)?.has(kind)&&!!this._hass.states[id]&&!BAD.includes(this._hass.states[id].state);
    }
    _row(kind, it, arrow="") {
      const id = esc(it.id);
      const ic = `<ha-icon icon="${esc(it.icon)}" style="color:${it.color}"></ha-icon>`;
      let right = "";
      let sub = "";
      if (kind === "vacuum") {
        const actions = [["start",8192,"mdi:play"],["pause",4,"mdi:pause"],["stop",8,"mdi:stop"],["return_to_base",16,"mdi:home"],["locate",512,"mdi:map-marker"]];
        const buttons = actions.filter(([,flag]) => it.features == null || (Number(it.features) & flag)).map(([act,,icon]) => `<button class="rsc-b" data-vacuum="${id}" data-act="${act}" ${it.unavailable ? "disabled" : ""}><ha-icon icon="${icon}"></ha-icon>${esc(t(`vac.${act}`))}</button>`).join("");
        const fan = it.fans.length && !it.unavailable && (it.features == null || (Number(it.features)&32)) ? `<label class="rsc-vac-fan">${esc(t("vac.fan"))}<select data-vac-fan="${id}">${it.fans.map(v => `<option value="${esc(v)}"${v===it.fan?" selected":""}>${esc(v)}</option>`).join("")}</select></label>` : "";
        return `<div class="rsc-vac-row"><div class="rsc-r">${ic}<div class="rsc-n" data-more="${id}">${esc(it.name)}<div class="rsc-s">${esc(it.value)}${it.battery == null ? "" : " · "+esc(t("vac.battery"))+" "+Math.round(it.battery)+"%"}</div></div>${arrow}</div><div class="rsc-vac-controls">${buttons}</div>${fan}</div>`;
      } else if (kind === "light") {
        right = `<button class="rsc-b${it.active ? " on" : ""}" data-light-toggle="${id}" ${it.unavailable ? "disabled" : ""}>${esc(it.unavailable ? t("rt.unavailable") : it.active ? t("rt.on") : t("rt.off"))}</button>`;
        const controls=lightControls(this._cfg);
        if (controls.light_show_brightness && it.dimmable && !it.unavailable) sub = `<label class="rsc-dim"><span>${esc(t("rt.brightness"))}</span><input type="range" min="1" max="100" value="${Math.max(1,it.brightness)}" data-light-level="${id}" aria-label="${esc(t("rt.brightness"))}"><span>${it.brightness}%</span></label>`;
        if((controls.light_show_color||controls.light_show_saturation||controls.light_show_color_temperature)&&!it.unavailable){
          const caps=this._lightColorRows(it.all?this._list("light"):[it.id]);
          if(caps.rgb&&(controls.light_show_color||controls.light_show_saturation)){
            sub+=`<div class="rsc-color" data-hue="${caps.hue}" data-saturation="${caps.saturation}" style="--rsc-hue:${caps.hue};--rsc-sat:${caps.saturation}%">`;
            if(controls.light_show_color)sub+=`<label class="rsc-dim"><span>${esc(t("rt.light_color"))}</span><input type="range" min="0" max="359" step="1" value="${caps.hue}" data-light-color="${id}" aria-label="${esc(t("rt.light_color"))}"><span>${caps.hue}°</span></label>`;
            if(controls.light_show_saturation)sub+=`<label class="rsc-dim"><span>${esc(t("rt.light_saturation"))}</span><input type="range" min="0" max="100" step="1" value="${caps.saturation}" data-light-saturation="${id}" aria-label="${esc(t("rt.light_saturation"))}"><span>${caps.saturation}%</span></label>`;
            sub+="</div>";
          }
          if(controls.light_show_color_temperature&&caps.kelvin){const k=caps.kelvin;sub+=`<label class="rsc-dim rsc-color-temp"><span>${esc(t("rt.light_kelvin"))}</span><input type="range" min="${k.min}" max="${k.max}" step="1" value="${k.value}" data-light-kelvin="${id}" aria-label="${esc(t("rt.light_kelvin"))}"><span>${k.value} K</span></label>`;}
        }
      } else if(kind==="generic"){
        right=it.legacyToggle?`<button class="rsc-b${it.active?" on":""}" data-legacy-group="${id}">${esc(it.active?t("rt.on"):t("rt.off"))}</button>`:`<div class="rsc-s">${esc(it.value)}</div>`;
      } else if (GROUPABLE.includes(kind)) right = `<div class="rsc-s">${esc(it.value)}</div>`;
      else if (kind === "openings") right = `<div class="rsc-s">${it.active ? t("rt.open") : t("rt.closed")}</div>`;
      else if (kind === "locks") right = `<button class="rsc-b" data-lock="${id}" data-act="${it.active ? "lock" : "unlock"}">${it.active ? t("rt.lock") : t("rt.unlock")}</button>`;
      else if (kind === "switches" || kind === "power") right = `<button class="rsc-b${it.active ? " on" : ""}" data-toggle="${id}">${it.active ? t("rt.on") : t("rt.off")}</button>`;
      else if (kind === "covers") {
        if (it.position != null) sub = `<div class="rsc-s">${esc(it.position)} %</div>`;
        const b = (act, icon) => `<button class="rsc-b" data-cover="${id}" data-act="${act}"><ha-icon icon="${icon}"></ha-icon></button>`;
        right = `<div class="rsc-cv">${b("open_cover", "mdi:arrow-up")}${b("stop_cover", "mdi:stop")}${b("close_cover", "mdi:arrow-down")}</div>`;
      } else if (kind === "batteries") right = `<div class="rsc-s">${it.unavail ? t("rt.unavailable") : `${Math.round(it.level)} %`}</div>`;
      else if (kind === "offline") right = `<div class="rsc-s">${esc(t("rt.last_seen", { ago: ago(it.changed) }))}</div>`;
      if (kind === "light") return `<div class="rsc-light-row"><div class="rsc-r">${ic}<div class="rsc-n" ${it.all ? "" : `data-more="${id}"`}>${esc(it.name)}</div>${right}${arrow}</div>${sub}</div>`;
      return `<div class="rsc-r">${ic}<div class="rsc-n" data-more="${id}">${esc(it.name)}${sub}</div>${right}${arrow}</div>`;
    }

    _renderDlg() {
      const d = this._dlg;
      if (!d || !this._hass || this._draggingLight) return;
      let title;
      let body;
      if (d.kind === "confirm") {
        title = t("rt.confirm_title");
        body = `<div class="rsc-e">${esc(d.text)}</div>`;
        if (d.mode === "slide") {
          body += `<div class="rsc-slide"><div class="rsc-slide-fill"></div><span class="rsc-slide-label">${esc(t("rt.slide"))}</span><button class="rsc-slide-grip" aria-label="${esc(t("rt.slide"))}"><ha-icon icon="mdi:arrow-right"></ha-icon></button></div><div class="rsc-bar"><button class="rsc-b" data-cancel>${esc(t("rt.cancel"))}</button></div>`;
        } else if (d.mode === "code") {
          const code = String(this._cfg.power_confirm_code);
          body += `<div class="rsc-pin-label">${esc(t("rt.enter_code"))}</div><div class="rsc-pin-dots" aria-hidden="true">${[...code].map(() => "<span></span>").join("")}</div><div class="rsc-pin-error" role="status" aria-live="polite"></div><div class="rsc-keypad">${[1,2,3,4,5,6,7,8,9].map(n => `<button data-pin="${n}">${n}</button>`).join("")}<button data-cancel aria-label="${esc(t("rt.cancel"))}"><ha-icon icon="mdi:close"></ha-icon></button><button data-pin="0">0</button><button data-pin="Backspace" aria-label="${esc(t("rt.delete"))}"><ha-icon icon="mdi:backspace-outline"></ha-icon></button></div>`;
        } else body += `<div class="rsc-bar"><button class="rsc-b" data-cancel>${esc(t("rt.cancel"))}</button><button class="rsc-b rsc-ok" data-ok>${esc(t("rt.confirm"))}</button></div>`;
      } else {
        title = /^btn\d$|^alarm\d$/.test(d.kind)?t("dlg.groups"):["media","presence"].includes(d.kind)?t(`el.${d.kind}`):t(`dlg.${d.kind}`);
        this._dlgMemberStates=new Map();this._dlgRowKinds=new Map();
        const roots=this._dialogRoots(d.kind),original=this._collect(d.kind).items;
        const byId=new Map(original.map(it=>[it.id,it]));
        const items=this._sortItems(d.kind,roots.filter(id=>d.kind==="presence"||byId.has(id)||groupMembers(this._hass.states[id]).length).map(id=>byId.get(id)||this._dialogItem(d.kind,id,this._dialogRowKind(d.kind,id))));
        const automatic=(this._cfg[d.kind+"_source"]||(ownEntities(this._cfg,d.kind).length?"manual":"auto"))==="auto";
        const visible=automatic?items.filter(it=>!items.some(g=>g.id!==it.id&&groupMembers(this._hass.states[g.id]).includes(it.id)&&!groupMembers(this._hass.states[it.id]).includes(g.id))):items;
        const budget={remaining:500};
        const regular=[...GROUPABLE,...LISTS,"power"].includes(d.kind);
        body = (visible.length?visible:items).map(it=>this._dialogTree(d.kind,it.id,[],budget,regular?byId.get(it.id):null)).join("") || `<div class="rsc-e">${esc(t("rt.none"))}</div>`;
        if (d.kind === "light" && items.length && items.every(it=>domain(it.id)==="light") && !(items.length===1&&groupMembers(this._hass.states[items[0].id]).length)) {
          const info = this._lightInfo();
          const all = { id: "", all: true, name: t("rt.all_lights"), active: info.active > 0, brightness: info.brightness, dimmable: items.some(i => i.dimmable && !i.unavailable), icon: "mdi:lightbulb", color: this._accent, unavailable: items.every(i => i.unavailable) };
          body = `<div class="rsc-light-all">${this._row("light", all)}</div>${body}`;
        }
      }
      if (!this._dlgEl) {
        const ov = document.createElement("div");
        ov.className = this._cfg.low_performance_mode===true?"rsc-ov rsc-low":"rsc-ov";
        ov.addEventListener("click", (e) => {
          // Der Klick, der den Dialog geöffnet hat, darf ihn nicht sofort wieder schließen
          if (e.target === ov && Date.now() - this._openedAt < 450) return;
          const h = this._hass;
          if (e.target === ov || e.target.closest(".rsc-x") || e.target.closest("[data-cancel]")) return this._closeDlg();
          const ok = e.target.closest("[data-ok]");
          if (ok) return this._confirmNow();
          const expand=e.target.closest("[data-group-expand]");
          if(expand&&this._dlg?.expanded){
            const key=expand.dataset.groupExpand;
            this._dlg.expanded.set(key,expand.getAttribute("aria-expanded")!=="true");
            this._armTimer();this._renderDlg();
            [...this._dlgEl.querySelectorAll("[data-group-expand]")].find(el=>el.dataset.groupExpand===key)?.focus({preventScroll:true});
            return;
          }
          const legacy=e.target.closest("[data-legacy-group]");
          if(legacy&&this._dialogTarget(legacy.dataset.legacyGroup,"generic")){
            const it=this._dialogItem(this._dlg.kind,legacy.dataset.legacyGroup,"generic");
            if(it.legacyToggle)h.callService("homeassistant",it.active?"turn_off":"turn_on",{entity_id:it.id});
            return;
          }
          const vac = e.target.closest("[data-vacuum]");
          if (vac && !vac.disabled && this._dialogTarget(vac.dataset.vacuum,"vacuum")) {
            if (["start","pause","stop","return_to_base","locate"].includes(vac.dataset.act)) h.callService("vacuum",vac.dataset.act,{entity_id:vac.dataset.vacuum});
            return;
          }
          const pin = e.target.closest("[data-pin]");
          if (pin) return this._pinKey(pin.dataset.pin);
          const more = e.target.closest("[data-more]");
          if (more) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: more.dataset.more }, bubbles: true, composed: true }));
          const lt = e.target.closest("[data-light-toggle]");
          if (lt&&!lt.disabled&&(lt.dataset.lightToggle?this._dialogTarget(lt.dataset.lightToggle,"light"):this._dlg?.kind==="light")) this._toggleLights(lt.dataset.lightToggle ? [lt.dataset.lightToggle] : this._list("light"));
          const lk = e.target.closest("[data-lock]");
          if (lk&&this._dialogTarget(lk.dataset.lock,"locks")) h.callService("lock", lk.dataset.act, { entity_id: lk.dataset.lock });
          const tg = e.target.closest("[data-toggle]");
          if (tg&&(this._dialogTarget(tg.dataset.toggle,"switches")||this._dialogTarget(tg.dataset.toggle,"power"))) h.callService("homeassistant", "toggle", { entity_id: tg.dataset.toggle });
          const cv = e.target.closest("[data-cover]");
          if (cv&&this._dialogTarget(cv.dataset.cover,"covers")) h.callService("cover", cv.dataset.act, { entity_id: cv.dataset.cover });
        });
        ov.addEventListener("keydown", e => {
          if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this._closeDlg(); }
          else if (this._dlg?.mode === "code" && (/^\d$/.test(e.key) || e.key === "Backspace")) { e.preventDefault(); e.stopPropagation(); this._pinKey(e.key); }
        });
        // Jede Bedienung im Dialog startet den Timer für das automatische Schließen neu
        ["pointerdown", "wheel", "touchmove"].forEach((t) => ov.addEventListener(t, () => this._armTimer(), { passive: true }));
        ov.addEventListener("pointerdown", e => {
          if (!e.target.matches("[data-light-level],[data-light-kelvin],[data-light-color],[data-light-saturation]")) return;
          this._draggingLight = true;
          clearTimeout(this._dlgTimer);
          if (e.pointerId != null) try { e.target.setPointerCapture(e.pointerId); } catch {}
        });
        const finishDrag = () => {
          if (!this._draggingLight) return;
          this._draggingLight = false;
          this._armTimer();
        };
        ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => ov.addEventListener(ev, finishDrag));
        const previewColor = (input, selectHue=false) => {
          const row=input.closest(".rsc-color");
          const hue=row.querySelector("[data-light-color]"),sat=row.querySelector("[data-light-saturation]");
          const h=Number(hue?.value??row.dataset.hue);
          let saturation=Number(sat?.value??row.dataset.saturation);
          if(selectHue&&saturation===0)saturation=100;
          row.dataset.hue=String(h);
          row.dataset.saturation=String(saturation);
          row.style.setProperty("--rsc-hue",String(h));
          row.style.setProperty("--rsc-sat",saturation+"%");
          if(hue)hue.nextElementSibling.textContent=h+"°";
          if(sat){sat.value=String(saturation);sat.nextElementSibling.textContent=saturation+"%";}
          return [h,saturation];
        };
        ov.addEventListener("input", e => {
          if (e.target.matches("[data-light-level]")) e.target.nextElementSibling.textContent = e.target.value + "%";
          if (e.target.matches("[data-light-kelvin]")) e.target.nextElementSibling.textContent = e.target.value + " K";
          if(e.target.matches("[data-light-color],[data-light-saturation]"))previewColor(e.target,e.target.matches("[data-light-color]"));
        });
        ov.addEventListener("change", e => {
          if (e.target.matches("[data-vac-fan]") && this._dialogTarget(e.target.dataset.vacFan,"vacuum")) {
            this._hass.callService("vacuum","set_fan_speed",{entity_id:e.target.dataset.vacFan,fan_speed:e.target.value});
            this._armTimer(); return;
          }
          if(e.target.matches("[data-light-color],[data-light-saturation]")){
            this._setLightColor(e.target.dataset.lightColor??e.target.dataset.lightSaturation,e.target.matches("[data-light-color]")?"hue":"saturation",previewColor(e.target,e.target.matches("[data-light-color]")));
            this._armTimer();return;
          }
          if(e.target.matches("[data-light-kelvin]")){this._setLightColor(e.target.dataset.lightKelvin,"kelvin",e.target.value);this._armTimer();return;}
          if (!e.target.matches("[data-light-level]")||!lightControls(this._cfg).light_show_brightness) return;
          const id = e.target.dataset.lightLevel;
          if(id?!this._dialogTarget(id,"light"):this._dlg?.kind!=="light")return;
          this._hass.callService("light", "turn_on", { entity_id: id ? [id] : this._list("light"), brightness_pct: Number(e.target.value) });
          this._armTimer();
        });
        document.body.appendChild(ov);
        this._dlgEl = ov;
        syncDialogNativeTheme(ov,this,this._cfg);
      }
      const html = `<div class="rsc-p" tabindex="-1"><div class="rsc-h"><span>${esc(title)}</span><button class="rsc-x" aria-label="${esc(t("rt.close"))}">×</button></div>${body}</div>`;
      if (this._dlgHtml === html) return; // nichts geändert: kein Neuaufbau
      if (!this._dlgStyle) {
        this._dlgStyle = document.createElement("style");
        this._dlgStyle.textContent = DLG_CSS;
        this._dlgEl.appendChild(this._dlgStyle);
      }
      const old = this._dlgEl.querySelector(".rsc-p");
      const keep = old ? old.scrollTop : 0;
      if (old) old.remove();
      this._dlgEl.insertAdjacentHTML("beforeend", html);
      this._dlgHtml = html;
      const np = this._dlgEl.querySelector(".rsc-p");
      applyDialogSurface(np,this._cfg);
      if (np && keep) np.scrollTop = keep;
      if (d.mode === "slide") this._bindSlide(np);
      if (d.mode === "code") np?.focus({preventScroll:true});
    }
  }

  /* ====================================================================== */
  /* Editor                                                                  */
  /* ====================================================================== */
  const DONATE_URL = "https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4";
  const MAIN_IDS = ["power", "light", "temp", "humidity", "co2", "openings", "locks", "switches", "covers", "batteries", "offline", "vacuum", "media", "presence"];
  const ICON_OF = {
    light: "mdi:lightbulb", power: "mdi:power", temp: "mdi:thermometer", humidity: "mdi:water-percent", co2: "mdi:molecule-co2",
    openings: "mdi:window-open-variant", locks: "mdi:lock", switches: "mdi:toggle-switch", covers: "mdi:window-shutter",
    batteries: "mdi:battery-alert", offline: "mdi:wifi-off", media: "mdi:play-circle", nowplaying: "mdi:play-circle-outline",
    presence: "mdi:account", vacuum: "mdi:robot-vacuum",
  };
  const ALARM_ICON_SHOWS = ["icon", "icon_big", "card_icon"];

  const find = (k) => ((I18N[LANG] || {})[k] !== undefined ? I18N[LANG][k] : (I18N.en || {})[k]);

  // Beschriftung eines Feldes: Alarm-/Button-Felder zuerst, dann allgemeine Felder, dann Endung (z. B. light_display -> display)
  function labelFor(name, kind) {
    let v;
    if (kind === "alarm" && (v = find(`a.${name}`))) return v;
    if (kind === "btn" && (v = find(`b.${name}`))) return v;
    if (kind === "submenu" && (v = find(`sub.${name}`))) return v;
    if ((v = find(`f.${name}`))) return v;
    const surface=name.match(/(?:^|_)design_(style|theme|blur|shadow|accent|start|end|angle|opacity|border)$/);
    if(surface)return find("surface."+surface[1])||name;
    for (const id of [...IDS, "bar"]) {
      if (name.startsWith(`${id}_`) && (v = find(`s.${name.slice(id.length + 1)}`))) return v;
    }
    return find(`s.${name}`) || name;
  }
  function helperFor(name, kind) {
    if (kind === "alarm" && name === "text") return find("h.alarm_text") || "";
    if (kind === "alarm" && name === "attribute") return find("h.alarm_attribute") || "";
    if (/_include$/.test(name)) return find("h.include") || "";
    if (/_exclude$/.test(name)) return find("h.exclude") || "";
    return find(`h.${name}`) || "";
  }

  /* ---------- Schemas ---------- */
  const ent = (dom, multi) => ({ entity: { ...(dom ? { domain: dom } : {}), ...(multi ? { multiple: true } : {}) } });
  const num0 = (min, max, extra = {}) => ({ number: { min, max, mode: "box", ...extra } });
  const dd = (options) => ({ select: { mode: "dropdown", options } });
  const opt = (prefix, values) => values.map((v) => ({ value: v, label: t(`${prefix}.${v}`) }));
  const sec = (title, icon, schema, expanded = false) => ({ name: "", type: "expandable", title, icon, expanded, schema });

  // Entitäten-Auswahl: Automatisch (Include/Exclude) oder Manuell (nur die gewählten)
  function entityFields(id, d, o = {}) {
    const f = [{ name: `${id}_source`, selector: dd(opt("src", ["auto", "manual"])) }];
    const domains=o.doms?[...new Set([...arr(o.doms),"group"])]:undefined;
    if ((d[`${id}_source`] || "auto") === "manual") f.push({ name: o.multi ? `${id}_entities` : `${id}_entity`, selector: ent(domains, !!o.multi) });
    else {
      f.push({ name: `${id}_include`, selector: ent(domains, true) });
      f.push({ name: `${id}_exclude`, selector: ent(domains, true) });
    }
    return f;
  }
  // Ältere Konfigurationen mit gewählten Entitäten ohne Angabe werden als "manuell" angezeigt
  function legacyOverlay(cfg) {
    const o = {};
    if (!cfg.name_width && cfg.name_span != null) o.name_width = "fixed";
    if (!cfg.power_confirm_mode && cfg.power_confirm) o.power_confirm_mode = "dialog";
    MAIN_IDS.forEach((id) => {
      const own = ownEntities(cfg, id);
      if (GROUPABLE.includes(id) && cfg[`${id}_entities`] == null && own.length) o[`${id}_entities`] = own;
      if (cfg[`${id}_source`]) return;
      if (own.length) o[`${id}_source`] = "manual";
    });
    return o;
  }

  const visAll = () => opt("vis", ["always", "active", "hidden"]);
  const visSimple = () => opt("vis", ["always", "hidden"]);

  function itemDefaults(p, id) {
    const d = {};
    d[`${p}display`] = DEFMODE[id] ? "icon_text" : "icon";
    d[`${p}text_mode`] = AVG_DEFAULT.includes(id) ? "average" : "value";
    d[`${p}visibility`] = DEFVIS[id] || "always";
    d[`${p}groups_expanded`] = false;
    if (["openings", "locks", "switches", "covers"].includes(id)) d[`${p}sort`] = SORT_DEFAULT[id] || "manual";
    return d;
  }
  function mainDefaults() {
    const d = {};
    MAIN_IDS.forEach((id) => {
      Object.assign(d, itemDefaults(`${id}_`, id));
      d[`${id}_source`] = "auto";
    });
    d.media_nowplaying_label = t("rt.nowplaying_label");
    d.dialog_timeout = 0;
    d.header_align = "right";
    d.name_width = "auto";
    d.name_span = 3;
    d.power_confirm_mode = "none";
    d.power_confirm_seconds = 3;
    Object.assign(d,LIGHT_CONTROLS);
    return d;
  }
  const surfaceDefaults=(p,inherit=false)=>({[p+"style"]:inherit?"inherit":"default",[p+"theme"]:inherit?"inherit":"default"});
  const designDefaults = () => ({ grid_align:"start", dialog_inherit_design:true, low_performance_mode:false, row_height:32,gap:6,gap_mode:"uniform",...surfaceDefaults("card_design_"),...surfaceDefaults("button_design_") });
  const designOverlay=c=>({gap_mode:c.gap_x!=null||c.gap_y!=null?"separate":"uniform",gap_x:c.gap_x??c.gap??6,gap_y:c.gap_y??c.gap??6});
  function saveDesign(c){
    const n={...c};
    if(n.gap_mode==="separate"){n.gap_x=n.gap_x??n.gap??6;n.gap_y=n.gap_y??n.gap??6;}
    else{delete n.gap_x;delete n.gap_y;}
    delete n.gap_mode;return n;
  }
  function surfaceFields(p,d,inherit=false){
    const style=d[p+"style"]||(inherit?"inherit":"default");
    const theme=d[p+"theme"]||(inherit?"inherit":"default");
    const fields=[{name:p+"style",selector:dd(opt("style",inherit?["inherit",...STYLE_PRESETS]:STYLE_PRESETS))},
      {name:p+"theme",selector:dd(opt("theme",inherit?["inherit",...STYLE_THEMES]:STYLE_THEMES))}];
    if(style==="default"&&theme==="default"||style==="inherit"&&theme==="inherit")return fields;
    fields.push({name:p+"opacity",selector:num0(0,100)});
    if(style==="glass"||style==="inherit")fields.push({name:p+"blur",selector:num0(0,30)});
    if(["shadow","accent_shadow","inherit"].includes(style))fields.push({name:p+"shadow",selector:num0(0,30)});
    if(["accent","accent_shadow","glass","inherit"].includes(style)){
      fields.push({name:p+"accent",selector:{text:{}}},{name:p+"border",selector:num0(0,4)});
    }
    if(style==="gradient"||style==="inherit")fields.push({name:p+"start",selector:{text:{}}},{name:p+"end",selector:{text:{}}},{name:p+"angle",selector:num0(0,360)});
    return fields;
  }

  const actionsSec = (p) =>
    sec(t("sec.actions"), "mdi:gesture-tap", [
      { name: `${p}tap_action`, selector: { ui_action: {} } },
      { name: `${p}double_tap_action`, selector: { ui_action: {} } },
      { name: `${p}hold_action`, selector: { ui_action: {} } },
    ]);

  // Aussehen: Darstellung, Text (nur wenn Text gewählt ist), Breite
  function sensorCandidates(h,c,id) {
    const own=ownEntities(c,id);
    if((c[id+"_source"]||(own.length?"manual":"auto"))==="manual")return [...new Set(own)];
    const exc=new Set(arr(c[id+"_exclude"])), S=h?.states||{};
    const all=h&&c.area?areaIds(h,c.area).filter(e=>!h.entities?.[e]?.entity_category):[];
    const dc={temp:"temperature",humidity:"humidity",co2:"carbon_dioxide"}[id];
    if(!SENSOR_GROUPS.includes(id)){
      let base=all.filter(e=>!exc.has(e)&&(id==="batteries"?["sensor","binary_sensor"].includes(domain(e))&&S[e]?.attributes?.device_class==="battery":domain(e)===(id==="covers"?"cover":id)));
      if(id==="light"){
        base.sort((a,b)=>(S[b]?.attributes?.entity_id?.length||0)-(S[a]?.attributes?.entity_id?.length||0));
        // Keep all eligible area lights available as individual display choices.
      }
      if(id==="batteries")base=(h&&c.area?areaIds(h,c.area):[]).filter(e=>!exc.has(e)&&["sensor","binary_sensor"].includes(domain(e))&&S[e]?.attributes?.device_class==="battery");
      return [...new Set([...base,...arr(c[id+"_include"])])].filter(e=>!exc.has(e));
    }
    const main=all.filter(e=>domain(e)==="sensor"&&S[e]?.attributes?.device_class===dc&&!exc.has(e));
    if(id!=="co2")main.push(...all.filter(e=>domain(e)==="climate"&&S[e]?.attributes?.[id==="temp"?"current_temperature":"current_humidity"]!=null&&!exc.has(e)));
    return [...new Set([...main,...arr(c[id+"_include"])])].filter(e=>!exc.has(e));
  }
  function lookSec(p, id, data, hass) {
    const disp = data[`${p}display`] || (DEFMODE[id] ? "icon_text" : "icon");
    const group=AVG_GROUPS.includes(id),canAverage=group||id==="btn";
    const mode = data[`${p}text_mode`] || (AVG_DEFAULT.includes(id)?"average":"value");
    const modes = opt("mode", canAverage?["average","value","title","entity","manual"]:["value","title","entity","manual"]);
    if(id==="vacuum")modes.find(x=>x.value==="average").label=t("mode.average_battery");
    if (id === "vacuum") modes.push(...opt("mode", ["battery","fan"]));
    if (WORDS.includes(id)) modes.push(...opt("mode", ["count_of", "count_on", "count_off"]));
    const f = [{ name: `${p}display`, selector: dd(opt("disp", ["icon", "icon_text", "text", "text_plain", "icon_text_plain"])) }];
    if (disp !== "icon") {
      f.push({ name: `${p}text_mode`, selector: dd(modes) });
      if(group&&mode==="value"){
        const ids=sensorCandidates(hass,data,id);
        const options=ids.map(e=>({value:e,label:hass?.states?.[e]?.attributes?.friendly_name?`${hass.states[e].attributes.friendly_name} (${e})`:e}));
        if(!AVG_DEFAULT.includes(id))options.unshift({value:"",label:t("mode.group_summary")});
        f.push({name:`${p}value_entity`,selector:dd(options)});
      }
      if(id==="btn"&&mode==="average")f.push({name:"average_entities",selector:ent(["sensor","number","input_number","counter"],true)});
      if (mode === "entity") f.push({ name: `${p}text_entity`, selector: ent() });
      if (mode === "manual") f.push({ name: `${p}text`, selector: { text: {} } });
    }
    f.push({ name: `${p}span`, selector: num0(1, 12) });
    // Dialog controls are functional settings, not button styling.
    f.push({name:p+"groups_expanded",selector:{boolean:{}}});
    return sec(t("sec.look"), "mdi:palette-outline", f);
  }

  const sortField = (id) => ({ name: `${id}_sort`, selector: dd(opt("sort", ["manual", "alpha", "state", "recent"])) });

  // Ein Element der Hauptliste: wichtige Felder, Aktionen, dann Aussehen
  function elementSec(id, icon, main, data, simpleVis = false, hass) {
    return sec(t(`el.${id}`), icon, [
      ...main,
      { name: `${id}_visibility`, selector: dd(simpleVis ? visSimple() : visAll()) },
      ...(id==="light"?[sec(t("sec.dialog"),"mdi:tune",Object.keys(LIGHT_CONTROLS).map(name=>({name,selector:{boolean:{}}})))]:[]),
      actionsSec(`${id}_`),
      lookSec(`${id}_`, id, data,hass),
    ]);
  }

  function mainSchema(d,hass) {
    const s = [];
    s.push(
      sec(
        t("sec.general"),
        "mdi:cog-outline",
        [
          { name: "area", selector: { area: {} } },
          { name: "name", selector: { text: {} } },
          { name: "name_hide", selector: { boolean: {} } },
          { name: "name_width", selector: dd(opt("namew", ["auto", "fixed"])) },
          ...(d.name_width === "fixed" ? [{ name: "name_span", selector: num0(1, 12) }] : []),
          { name: "icon", selector: { icon: {} } },
          { name: "icon_hide", selector: { boolean: {} } },
          { name: "header_align", selector: dd(opt("align", ["left", "center", "right"])) },
          { name: "dialog_timeout", selector: num0(0, 600) },
          sec(t("sec.bar"), "mdi:gesture-tap", [
            { name: "bar_tap_action", selector: { ui_action: {} } },
            { name: "bar_double_tap_action", selector: { ui_action: {} } },
            { name: "bar_hold_action", selector: { ui_action: {} } },
          ]),
          sec(t("sec.roomicon"), "mdi:sofa", [
            { name: "icon_tap_action", selector: { ui_action: {} } },
            { name: "icon_double_tap_action", selector: { ui_action: {} } },
            { name: "icon_hold_action", selector: { ui_action: {} } },
          ]),
        ],
        true
      )
    );
    s.push(elementSec("power", "mdi:power", [
      ...entityFields("power", d, { multi: true }),
      { name: "power_confirm_mode", selector: dd(opt("confirm", ["none", "dialog", "slide", "code", "hold"])) },
      ...(d.power_confirm_mode === "code" ? [{ name: "power_confirm_code", selector: { text: {} } }] : []),
      ...(d.power_confirm_mode === "hold" ? [{ name: "power_confirm_seconds", selector: num0(1, 30) }] : []),
    ], d, true));
    s.push(elementSec("light", "mdi:lightbulb", entityFields("light", d, { multi: true, doms: "light" }), d, false,hass));
    s.push(elementSec("temp", "mdi:thermometer", entityFields("temp", d, { multi: true, doms: ["sensor", "climate"] }), d, true,hass));
    s.push(elementSec("humidity", "mdi:water-percent", entityFields("humidity", d, { multi: true, doms: ["sensor", "climate"] }), d, true,hass));
    s.push(elementSec("co2", "mdi:molecule-co2", entityFields("co2", d, { multi: true, doms: "sensor" }), d, true,hass));
    s.push(elementSec("openings", "mdi:window-open-variant", [...entityFields("openings", d, { multi: true, doms: "binary_sensor" }), sortField("openings")], d));
    s.push(elementSec("locks", "mdi:lock", [...entityFields("locks", d, { multi: true, doms: "lock" }), sortField("locks")], d));
    s.push(elementSec("switches", "mdi:toggle-switch", [...entityFields("switches", d, { multi: true, doms: "switch" }), sortField("switches")], d));
    s.push(elementSec("covers", "mdi:window-shutter", [...entityFields("covers", d, { multi: true, doms: "cover" }), sortField("covers")], d, false,hass));
    s.push(elementSec("batteries", "mdi:battery-alert", [...entityFields("batteries", d, { multi: true, doms: ["sensor", "binary_sensor"] }), { name: "batteries_limit", selector: num0(1, 100) }], d, false,hass));
    s.push(elementSec("offline", "mdi:wifi-off", entityFields("offline", d, { multi: true }), d));
    s.push(elementSec("vacuum","mdi:robot-vacuum",entityFields("vacuum",d,{multi:true,doms:"vacuum"}),d,false,hass));
    s.push(
      elementSec(
        "media",
        "mdi:play-circle",
        [
          ...entityFields("media", d, { doms: "media_player" }),
          { name: "media_nowplaying", selector: { boolean: {} } },
          ...(d.media_nowplaying ? [{ name: "media_nowplaying_label", selector: { text: {} } }] : []),
        ],
        d
      )
    );
    s.push(elementSec("presence", "mdi:account", entityFields("presence", d, { multi: true, doms: ["binary_sensor", "person", "device_tracker"] }), d));
    return s;
  }
  const mainSig = (d) => {
    const o = legacyOverlay(d);
    return MAIN_IDS.map((id) => `${d[`${id}_display`] || ""}.${d[`${id}_text_mode`] || ""}.${d[`${id}_source`] || o[`${id}_source`] || ""}`).join("|") + `|${d.media_nowplaying ? 1 : 0}|${d.name_width || o.name_width || "auto"}|${d.power_confirm_mode || o.power_confirm_mode || "none"}`;
  };

  function buttonSchema(d) {
    return [
      { name: "icon", selector: { icon: {} } },
      { name: "entity", selector: ent() },
      { name: "color", selector: { ui_color: {} } },
      { name: "visibility", selector: dd(visAll()) },
      actionsSec(""),
      lookSec("", "btn", d),
    ];
  }
  const buttonSig = (d) => `${d.display || ""}.${d.text_mode || ""}`;

  function alarmSchema(d) {
    const trig = d.trigger || "true";
    const f = [
      { name: "entity", selector: ent() },
      // Die Attribut-Auswahl zeigt die Attribute der gewählten Entität (Schema wird bei Änderung neu aufgebaut)
      { name: "attribute", selector: d.entity ? { attribute: { entity_id: d.entity } } : { text: {} } },
      { name: "trigger", selector: dd(opt("trig", ["below", "above", "outside", "true", "false"])) },
    ];
    if (trig === "below" || trig === "above") f.push({ name: "value", selector: { number: { mode: "box", step: "any" } } });
    if (trig === "outside") f.push({ name: "", type: "grid", schema: [{ name: "from", selector: { number: { mode: "box", step: "any" } } }, { name: "to", selector: { number: { mode: "box", step: "any" } } }] });
    const appearance=[
      {name:"icon",selector:{icon:{}}},{name:"color",selector:{ui_color:{}}},
      {name:"effect",selector:dd(opt("effect",["pulse","static","frame"]))},
      {name:"show",selector:dd(opt("show",["icon","icon_big","card","card_icon","card_text","card_text_icon","text","text_icon"]))},
    ];
    if(String(d.show||"").includes("text"))appearance.push({name:"text",selector:{text:{multiline:true}}});
    if(d.effect==="frame")appearance.push({name:"frame_width",selector:num0(1,10)},{name:"frame_duration",selector:{number:{min:.5,max:20,step:.5,mode:"box"}}},{name:"frame_length",selector:num0(5,90)},{name:"frame_glow",selector:{boolean:{}}});
    appearance.push({name:"groups_expanded",selector:{boolean:{}}});
    f.push(actionsSec(""),sec(t("sec.look"),"mdi:palette-outline",appearance));
    return f;
  }
  const alarmSig = (d) => `${d.entity || ""}|${d.trigger || ""}|${d.show || ""}|${d.effect||""}`;
  const alarmDefaults = () => ({ trigger: "true", effect: "pulse", show: "icon", groups_expanded:false,frame_width:3,frame_duration:3,frame_length:22,frame_glow:false });

  function designSchema(d={}) {
    return [
      sec(t("sec.design"), "mdi:palette", [
        sec(t("sec.card_surface"),"mdi:card-outline",surfaceFields("card_design_",d)),
        sec(t("sec.button_surface"),"mdi:gesture-tap-button",surfaceFields("button_design_",d)),
        {name:"dialog_inherit_design",selector:{boolean:{}}},
        {
          name: "",
          type: "grid",
          schema: [
            { name: "column_width", selector: num0(0, 200) },
            { name: "gap_mode", selector: dd(opt("gapmode",["uniform","separate"])) },
            ...(d.gap_mode==="separate"?[{name:"gap_x",selector:num0(0,40)},{name:"gap_y",selector:num0(0,40)}]:[{name:"gap",selector:num0(0,40)}]),
            { name: "padding", selector: num0(0, 40) },
            { name: "radius", selector: num0(0, 60) },
          ],
        },

        sec(t("sec.more"), "mdi:ruler-square", [
          {
            name: "",
            type: "grid",
            schema: [
              { name: "row_height", selector: num0(20, 120) },
              { name: "icon_size", selector: num0(12, 48) },
              { name: "name_size", selector: num0(10, 32) },
              { name: "columns", selector: num0(0, 24) },
            ],
          },
          { name: "grid_align", selector: dd(opt("align", ["left", "center", "right"]).map((o, i) => ({ ...o, value: ["start", "center", "end"][i] }))) },
        ]),
        sec(t("sec.lightbar"),"mdi:lightbulb",[{name:"bar_opacity",selector:{number:{min:.05,max:1,step:.05,mode:"slider"}}},{name:"accent_fallback",selector:{text:{}}}]),
        sec(t("sec.performance"),"mdi:speedometer",[{name:"low_performance_mode",selector:{boolean:{}}}]),
      ]),
    ];
  }

  /* ---------- Hilfsfunktionen ---------- */
  function schemaKeys(schema, out = new Set()) {
    (schema || []).forEach((it) => {
      if (it.name) out.add(it.name);
      if (it.schema) schemaKeys(it.schema, out);
    });
    return out;
  }
  // Übernimmt nur die Felder dieses Formulars in die Konfiguration; Standardwerte werden nicht gespeichert
  function applyKeys(schema, value, defaults, target) {
    const out = { ...target }, keys=schemaKeys(schema);
    keys.forEach((k) => {
      const v = value[k];
      const empty = v === undefined || v === null || v === "" || (v === false && defaults[k] !== true) || (Array.isArray(v) && !v.length);
      if (empty || v === defaults[k]) delete out[k];
      else out[k] = v;
    });
    if (keys.has("name_width") && value.name_width === "auto") delete out.name_span;
    GROUPABLE.filter(id=>keys.has(`${id}_source`)).forEach(id => {
      const old = `${id}_entity`, next = `${id}_entities`;
      if (out[old] != null && out[next] == null && !keys.has(next)) out[next] = arr(out[old]);
      delete out[old];
    });
    if (keys.has("power_confirm_mode")) {
      delete out.power_confirm;
      if (value.power_confirm_mode !== "code") delete out.power_confirm_code;
      if (value.power_confirm_mode !== "hold") delete out.power_confirm_seconds;
    }
    // "Automatisch" ausdrücklich speichern, wenn noch eine manuelle Liste existiert (sonst gälte sie als ältere Konfiguration = manuell)
    keys.forEach((k) => {
      if (!k.endsWith("_source") || out[k]) return;
      const id = k.slice(0, -7);
      const stale = SINGLE.includes(id) ? arr(out[`${id}_entity`]) : arr(out[`${id}_entities`]);
      if (stale.length && value[k] === "auto") out[k] = "auto";
    });
    return out;
  }

  const ED_CSS = `
    .rsc-ed-p{display:block;margin:8px 0}
    .rsc-ed-b{padding:4px 12px 12px}
    .rsc-ed-btn{cursor:pointer;border:1px solid var(--divider-color,#8886);background:none;color:var(--primary-text-color);border-radius:999px;padding:8px 16px;font-size:14px;margin:6px 6px 0 0}
    .rsc-ed-btn[disabled]{opacity:.4;cursor:default}
    .rsc-ed-btn.del{color:var(--error-color,#f44336)}
    .rsc-ed-empty{color:var(--secondary-text-color);padding:8px 0;font-size:14px}
    .rsc-ol .item{display:flex;align-items:center;gap:8px;padding:6px 2px;border-bottom:1px solid var(--divider-color,#8883);background:var(--card-background-color)}
    .rsc-ol .handle{cursor:grab;color:var(--secondary-text-color);display:flex;touch-action:none}
    .rsc-ol .lbl{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .rsc-ol select{background:var(--card-background-color);color:var(--primary-text-color);border:1px solid var(--divider-color,#8886);border-radius:8px;padding:6px}
    .rsc-ol .mv{cursor:pointer;background:none;border:none;color:var(--primary-text-color);display:flex;padding:4px}
    .rsc-ol .mv[disabled]{opacity:.3;cursor:default}
    .rsc-ol .hint{color:var(--secondary-text-color);font-size:13px;padding:0 0 8px}
    .rsc-donate{display:flex;align-items:center;gap:12px;margin:16px 0 4px;padding:12px 14px;border-radius:12px;text-decoration:none;color:var(--primary-text-color);
      border:1px solid var(--divider-color,#8886);background:color-mix(in srgb,#ffc439 14%,transparent)}
    .rsc-donate ha-icon{color:#e0245e;flex:none}
    .rsc-donate small{color:var(--secondary-text-color)}
  `;

  class RoomPilotCardEditor extends HTMLElement {
    constructor() {
      super();
      this._itemForms = [];
    }

    setConfig(c) {
      const j = JSON.stringify(c || {});
      if (this._built && j === this._json) return;
      this._cfg = { ...(c || {}) };
      // Migrate the former combined color option without changing the saved behavior.
      if("light_color_control" in this._cfg){
        const controls=lightControls(this._cfg);
        for(const k of Object.keys(controls))if(controls[k]!==LIGHT_CONTROLS[k])this._cfg[k]=controls[k];else delete this._cfg[k];
        delete this._cfg.light_color_control;
      }
      for(const id of AVG_DEFAULT)if(this._cfg[id+"_text_mode"]==="value"&&!this._cfg[id+"_value_entity"])delete this._cfg[id+"_text_mode"];
      this._json = j;
      if (!this._built) this._build();
      else this._refreshAll();
    }
    set hass(h) {
      const old = LANG;
      this._hass = h;
      this._loadEditorRegistry(h);
      setLang(h && h.language);
      if (this._built && LANG !== old) {
        this._build(); // Sprache hat sich geändert: Editor neu aufbauen
        return;
      }
      [...(this._mainForms||[]), this._design, ...this._itemForms].forEach((f) => f && (f.hass = h));
      this._syncEditorChoices();
    }

    _choiceHass(){
      const h=this._hass;if(!h)return h;
      return {...h,entities:Object.keys(h.entities||{}).length?h.entities:this._editorRegistry,devices:Object.keys(h.devices||{}).length?h.devices:this._editorDevices};
    }
    _loadEditorRegistry(h){
      if(!h)return;
      const conn=h.connection||h.callWS;
      if(this._registryConn!==conn){this._registryConn=conn;this._editorRegistry=null;this._editorDevices=null;this._registryRequested=false;}
      if(this._registryRequested||(!h.callWS&&!h.connection?.sendMessagePromise))return;
      const needEntities=!Object.keys(h.entities||{}).length,needDevices=!Object.keys(h.devices||{}).length;
      if(!needEntities&&!needDevices)return;
      this._registryRequested=true;
      const ws=msg=>h.callWS?h.callWS(msg):h.connection.sendMessagePromise(msg);
      const safe=fn=>Promise.resolve().then(fn).catch(()=>null);
      Promise.all([
        needEntities?safe(()=>ws({type:"config/entity_registry/list_for_display"})):null,
        needDevices?safe(()=>ws({type:"config/device_registry/list"})):null
      ]).then(([reg,dev])=>{
        if(this._registryConn!==conn)return;
        if(reg?.entities)this._editorRegistry=Object.fromEntries(reg.entities.filter(e=>e.ei).map(e=>[e.ei,{area_id:e.ai,device_id:e.di,hidden:!!e.hb,entity_category:e.ec!=null?(reg.entity_categories?.[e.ec]||"diagnostic"):undefined}]));
        if(Array.isArray(dev))this._editorDevices=Object.fromEntries(dev.map(d=>[d.id,d]));
        this._syncEditorChoices();
      });
    }
    _syncEditorChoices(){
      if(!this._built||!this._cfg||!this._mainForms)return;
      const h=this._choiceHass();
      const key=JSON.stringify(AVG_GROUPS.filter(id=>this._cfg[id+"_text_mode"]==="value").map(id=>[id,sensorCandidates(h,this._cfg,id)]));
      if(key===this._editorChoiceKey)return;
      this._editorChoiceKey=key;
      this._schemaMemo=null;
      this._mainForms.forEach(f=>f._refresh());
    }
    _emit() {
      this._cfg.type = this._cfg.type || "custom:roompilot-card";
      this._json = JSON.stringify(this._cfg);
      this._refreshDesignPreview();
      this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._cfg }, bubbles: true, composed: true }));
    }

    _panel(title, icon, outlined = true) {
      const el = document.createElement("ha-expansion-panel");
      el.outlined = outlined;
      el.header = title;
      const hd = document.createElement("div");
      hd.slot = "header";
      hd.style.cssText = "display:flex;align-items:center;gap:8px";
      if (icon) {
        const ic = document.createElement("ha-icon");
        ic.setAttribute("icon", icon);
        hd.appendChild(ic);
      }
      hd.appendChild(document.createTextNode(title));
      el.appendChild(hd);
      el.classList.add("rsc-ed-p");
      const body = document.createElement("div");
      body.className = "rsc-ed-b";
      el.appendChild(body);
      return { el, body };
    }

    _btn(text, fn, cls = "") {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `rsc-ed-btn ${cls}`;
      b.textContent = text;
      b.addEventListener("click", fn);
      return b;
    }

    // Formular, das nur seine eigenen Felder in die Konfiguration schreibt
    _mkForm({ schema, kind, defaults, get, set, sig, overlay = () => ({}) }) {
      const f = document.createElement("ha-form");
      f.computeLabel = (s) => labelFor(s.name, kind);
      f.computeHelper = (s) => helperFor(s.name, kind);
      // Schema und Anzeige richten sich nach der Konfiguration inkl. Overlay (z. B. ältere Konfigurationen = "manuell")
      let lastCfg,lastView;
      const view = (cfg) => {if(cfg!==lastCfg){lastCfg=cfg;lastView={...overlay(cfg),...cfg};}return lastView;};
      let cur = sig(view(get()));
      f.hass = this._hass;
      f.schema = schema(view(get()));
      f.data = { ...defaults, ...overlay(get()), ...get() };
      f.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const next = applyKeys(f.schema, ev.detail.value, defaults, get());
        set(next);
        const saved=get();
        f.data = { ...defaults, ...overlay(saved), ...saved };
        const ns = sig(view(saved));
        if (ns !== cur) {
          cur = ns;
          f.schema = schema(view(saved));
        }
        this._emit();
        this._orderSoon();
      });
      f._refresh = () => {
        const cfg=get(),ns=sig(view(cfg)),changed=ns!==cur;
        if(changed){cur=ns;f.schema=schema(view(cfg));}
        const data={...defaults,...overlay(cfg),...cfg};
        if(changed||[...schemaKeys(f.schema)].some(k=>JSON.stringify(f.data?.[k])!==JSON.stringify(data[k])))f.data=data;
      };
      return f;
    }

    _build() {
      this._built = true;
      setLang(this._hass && this._hass.language);
      this._itemForms = [];
      this._listKeys={};
      this.innerHTML = "";
      const st = document.createElement("style");
      st.textContent = ED_CSS;
      this.appendChild(st);

      this._mainForms=[];
      this._elementPanels={};
      this._submenuBodies={};
      this._buildMainPanels();

      this._pBtn = this._panel(t("sec.buttons"), "mdi:gesture-tap-button");
      this._pAlarm = this._panel(t("sec.alarms"), "mdi:alert-outline");
      this._pOrder = this._panel(t("sec.order"), "mdi:sort");
      this.appendChild(this._pBtn.el);
      this.appendChild(this._pAlarm.el);
      this.appendChild(this._pOrder.el);

      this._design = this._mkForm({ schema: designSchema, kind: "main", defaults: designDefaults(), get: () => this._cfg, set: (n) => (this._cfg = saveDesign(n)), overlay:designOverlay, sig: d=>JSON.stringify([d.card_design_style,d.card_design_theme,d.button_design_style,d.button_design_theme,d.gap_mode]) });
      this.insertBefore(this._design,this._elementsPanel.el);
      this._buildDesignPreview();

      const donate = document.createElement("a");
      donate.className = "rsc-donate";
      donate.href = DONATE_URL;
      donate.target = "_blank";
      donate.rel = "noopener noreferrer";
      donate.innerHTML = `<ha-icon icon="mdi:heart"></ha-icon><span><b>${esc(t("ed.donate"))}</b><br><small>${esc(t("ed.donate_sub"))}</small></span>`;
      this.appendChild(donate);

      this._renderList("buttons");
      this._renderList("alarms");
      this._renderOrder();
    }

    _buildDesignPreview(){
      const panel=this._panel(t("sec.preview"),"mdi:eye-outline");
      panel.el.expanded=true;
      const preview=document.createElement("div");preview.className="rsc-design-preview";preview.setAttribute("aria-label",t("sec.preview"));preview.inert=true;
      panel.body.appendChild(preview);this._preview=preview;this._previewKey=null;
      this.insertBefore(panel.el,this._design);this._refreshDesignPreview();
    }
    _refreshDesignPreview(){
      if(!this._preview)return;
      const c=this._cfg,cardStyle=styleConfig(c,"card_design_"),buttonStyle=styleConfig(c,"button_design_");
      const key=JSON.stringify([cardStyle,buttonStyle,inheritDialogDesign(c),c.low_performance_mode,c.radius,c.row_height,c.icon_size,c.name_size,c.gap,c.gap_x,c.gap_y,c.padding,c.bar_opacity,LANG,c.name,c.area]);
      if(this._previewKey===key)return;this._previewKey=key;
      // A shared CSS sample, no Home Assistant subscriptions or callable actions.
      const root=this._preview.shadowRoot||this._preview.attachShadow({mode:"open"});
      root.innerHTML=`<style>${CSS}
${DLG_CSS}
      :host{display:block}.grid{display:flex;flex-wrap:wrap;column-gap:var(--gapx);row-gap:var(--gapy);align-items:center}.cell{flex:none}.preview-head{display:flex;width:100%;align-items:center;gap:8px;font-size:var(--nsize);font-weight:600}.preview-head ha-icon{--mdc-icon-size:var(--isize)}ha-card{display:block;border:1px solid var(--divider-color,#8883)}ha-card:not([data-surface-style]){background:var(--ha-card-background,var(--card-background-color,#fff))}
      </style><ha-card><div class="bar"><div class="fill"></div><div class="grid"><div class="preview-head"><ha-icon icon="mdi:home"></ha-icon><span></span></div></div></div></ha-card>`;
      this._preview.toggleAttribute("data-low-performance",c.low_performance_mode===true);
      const card=root.querySelector("ha-card"),grid=root.querySelector(".grid");
      root.querySelector(".preview-head span").textContent=c.name||this._hass?.areas?.[c.area]?.name||t("sec.preview");
      card.style.borderRadius=num(c.radius,16)+"px";
      for(const [k,v] of Object.entries({rowh:num(c.row_height,32),gapx:num(c.gap_x,num(c.gap,6)),gapy:num(c.gap_y,num(c.gap,6)),pad:Math.max(4,num(c.padding,10)),isize:num(c.icon_size,22),nsize:num(c.name_size,15)}))grid.style.setProperty("--"+k,v+"px");
      const fill=root.querySelector(".fill");fill.style.transform="scaleX(.65)";fill.style.backgroundColor="rgba(255,183,77,"+clamp(num(c.bar_opacity,.35),0,1)+")";
      applySurface(card,cardStyle,c.low_performance_mode===true,true);
      const sample=[["mdi:lightbulb","65 %"],["mdi:thermometer","21.5 °C"],["mdi:water-percent","48 %"],["mdi:molecule-co2","820 ppm"],["mdi:toggle-switch","2"],["mdi:window-shutter","70 %"],["mdi:gesture-tap",""]];
      sample.forEach(([icon,text],i)=>{
        const el=document.createElement("div");el.className="cell";const ic=document.createElement("ha-icon");ic.setAttribute("icon",icon);el.appendChild(ic);const span=document.createElement("span");span.className="t";span.textContent=text;el.appendChild(span);
        applySurface(el,buttonStyle,c.low_performance_mode===true);grid.appendChild(el);
      });
      const stage=document.createElement("div");
      stage.style.cssText="position:relative;margin-top:12px;padding:12px;display:grid;place-items:center;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:12px;background:repeating-linear-gradient(45deg,transparent 0 18px,#8883 18px 22px,transparent 22px 40px),linear-gradient(120deg,var(--card-background-color,#fff) 5%,color-mix(in srgb,var(--primary-color,#03a9f4) 45%,var(--card-background-color,#fff)) 55%,var(--card-background-color,#fff))";
      stage.innerHTML=`<div class="rsc-p" style="position:relative;max-height:none"><div class="rsc-h"><span>${esc(t("dlg.light"))}</span><button class="rsc-x" aria-label="${esc(t("rt.close"))}">×</button></div><div class="rsc-r"><ha-icon icon="mdi:lightbulb"></ha-icon><span class="rsc-n">${esc(t("rt.all_lights"))}</span><span class="rsc-s">65 %</span><button class="rsc-b on">${esc(t("rt.on"))}</button><button class="rsc-group-arrow" aria-expanded="true">⌄</button></div><div class="rsc-dim"><input type="range" min="0" max="100" value="65" tabindex="-1"><span>65 %</span></div><div class="rsc-group-children"><div class="rsc-r"><ha-icon icon="mdi:lightbulb-outline"></ha-icon><span class="rsc-n">${esc(t("el.light"))}</span><span class="rsc-s">${esc(t("rt.off"))}</span><button class="rsc-b">${esc(t("rt.off"))}</button></div></div></div>`;
      root.append(stage);
      applyDialogSurface(stage.querySelector(".rsc-p"),c);
    }
    _refreshAll() {
      this._schemaMemo=null;
      this._mainForms.forEach(f=>f._refresh());
      this._design._refresh();
      this._refreshDesignPreview();
      this._renderList("buttons");
      this._renderList("alarms");
      this._refreshMainSubmenus();
      this._renderOrder();
    }

    _mainForm(schema,body){
      const f=this._mkForm({schema,kind:"main",defaults:mainDefaults(),get:()=>this._cfg,set:n=>{
        const previous=this._cfg;
        for(const id of AVG_GROUPS){
          const key=id+"_value_entity", mode=id+"_text_mode";
          if(previous.area===n.area&&!["source","include","exclude","entity","entities","text_mode","value_entity"].some(k=>JSON.stringify(previous[id+"_"+k])!==JSON.stringify(n[id+"_"+k])))continue;
          if(n[mode]==="value"){
            const ids=sensorCandidates(this._choiceHass(),n,id);
            if(!ids.includes(n[key])){
              if(ids.length&&AVG_DEFAULT.includes(id))n[key]=ids[0];else delete n[key];
            }
          }else delete n[key];
        }
        this._cfg=n;
        for(const peer of this._mainForms)if(peer!==f)peer._refresh();
      },sig:d=>JSON.stringify(schema(d)),overlay:legacyOverlay});
      this._mainForms.push(f);body.appendChild(f);return f;
    }
    _elementSubmenu(body,id){
      const panel=this._panel(t("sec.submenus"),"mdi:chevron-down");
      panel.el.dataset.submenuEditor=id;
      this._submenuBodies[id]=panel.body;body.appendChild(panel.el);
      this._refreshElementSubmenu(id);
    }
    _refreshElementSubmenu(id){
      this._renderSubmenuList(this._submenuBodies[id],()=>arr(this._cfg[id+"_submenu"]),items=>{
        const next={...this._cfg};if(items.length)next[id+"_submenu"]=items;else delete next[id+"_submenu"];this._cfg=next;
      },"main-submenus");
    }
    _refreshMainSubmenus(){Object.keys(this._submenuBodies).forEach(id=>this._refreshElementSubmenu(id));}
    _buildMainPanels(){
      this._schemaMemo=null;
      const getSchema=d=>{
        // All forms see the same effective config. Share the expensive full schema for that config.
        const key=JSON.stringify(d);
        if(this._schemaMemo?.key!==key)this._schemaMemo={key,value:mainSchema(d,this._choiceHass())};
        return this._schemaMemo.value;
      };
      const initial=getSchema({...legacyOverlay(this._cfg),...this._cfg});
      const general=this._panel(t("sec.general"),"mdi:cog-outline");
      general.el.expanded=true;
      this._mainForm(d=>getSchema(d)[0].schema.filter(x=>x.type!=="expandable"),general.body);
      const bar=this._panel(t("sec.bar"),"mdi:gesture-tap");
      this._mainForm(d=>getSchema(d)[0].schema.find(x=>x.title===t("sec.bar")).schema,bar.body);general.body.appendChild(bar.el);
      const icon=this._panel(t("sec.roomicon"),"mdi:sofa");
      this._mainForm(d=>getSchema(d)[0].schema.find(x=>x.title===t("sec.roomicon")).schema,icon.body);this._elementSubmenu(icon.body,"icon");general.body.appendChild(icon.el);
      const name=this._panel(t("f.name"),"mdi:format-title");this._elementSubmenu(name.body,"name");general.body.appendChild(name.el);
      this.appendChild(general.el);
      const elements=this._panel(t("sec.elements"),"mdi:layers");this._elementsPanel=elements;this.appendChild(elements.el);
      const groups={};
      const grouped={temp:"climate",humidity:"climate",co2:"climate",batteries:"monitoring",offline:"monitoring"};
      MAIN_IDS.forEach((id,i)=>{
        const schema=d=>getSchema(d)[i+1].schema;
        const panel=this._panel(initial[i+1].title,initial[i+1].icon);
        panel.el.dataset.elementEditor=id;this._elementPanels[id]=panel;
        this._mainForm(d=>schema(d).filter(x=>x.type!=="expandable"),panel.body);
        if(id==="light")this._mainForm(d=>schema(d).filter(x=>x.title===t("sec.dialog")),panel.body);
        this._mainForm(d=>schema(d).filter(x=>x.type==="expandable"&&x.title===t("sec.actions")),panel.body);
        this._elementSubmenu(panel.body,id);
        this._mainForm(d=>schema(d).filter(x=>x.type==="expandable"&&x.title===t("sec.look")),panel.body);
        if(id==="media"){const np=this._panel(t("order.nowplaying"),"mdi:play-circle-outline");this._elementSubmenu(np.body,"nowplaying");panel.body.appendChild(np.el);}
        const group=grouped[id];
        if(group){if(!groups[group]){groups[group]=this._panel(t(group==="climate"?"sec.climate":"sec.monitoring"),group==="climate"?"mdi:thermometer":"mdi:monitor-dashboard");elements.body.appendChild(groups[group].el);}groups[group].body.appendChild(panel.el);}
        else elements.body.appendChild(panel.el);
      });
    }
    _renderSubmenuList(body,get,set,scope) {
      const render = () => {
        const key=JSON.stringify(get().slice(0,5));
        if(body._rscListKey===key)return;body._rscListKey=key;
        const old = [...body.querySelectorAll("ha-form")];
        this._itemForms = this._itemForms.filter(f=>!old.includes(f));
        body.innerHTML="";
        const list=get().slice(0,5);
        list.forEach((item,i)=>{
          const sub=this._panel(t("ed.submenu_n",{n:i+1}),"mdi:gesture-tap-button");
          const form=this._mkForm({schema:()=>[
            {name:"icon",selector:{icon:{}}},{name:"label",selector:{text:{}}},{name:"entity",selector:ent()},
            {name:"active_state",selector:{text:{}}},{name:"color",selector:{ui_color:{}}},{name:"action",selector:{ui_action:{}}}
          ],kind:"submenu",defaults:{},get:()=>get()[i]||{},set:n=>{const items=get().slice(0,5);items[i]=n;set(items);},sig:()=>""});
          form._list=scope;this._itemForms.push(form);sub.body.appendChild(form);
          sub.body.appendChild(this._btn(t("ed.del_submenu"),()=>{const items=get().slice(0,5);items.splice(i,1);set(items);this._emit();render();},"del"));
          body.appendChild(sub.el);
        });
        const add=this._btn(t("ed.add_submenu"),()=>{const items=get().slice(0,5);if(items.length>=5)return;items.push({icon:"mdi:gesture-tap"});set(items);this._emit();render();});
        add.disabled=list.length>=5;body.appendChild(add);
      };render();
    }

    /* ---------- Listen: Zusatz-Buttons und Alarme (max. 5, aufklappbar, mit Hinzufügen) ---------- */
    _renderList(key) {
      const isBtn = key === "buttons";
      const panel = isBtn ? this._pBtn : this._pAlarm;
      const prefix = isBtn ? "btn" : "alarm";
      const listKey=JSON.stringify(arr(this._cfg[key]));
      if(this._listKeys?.[key]===listKey)return;
      (this._listKeys||={})[key]=listKey;
      const removed=new Set(panel.body.querySelectorAll("ha-form"));
      panel.body.innerHTML = "";
      this._itemForms = this._itemForms.filter((f) => f._list !== key && !removed.has(f));
      const list = arr(this._cfg[key]);
      if (!list.length) {
        const e = document.createElement("div");
        e.className = "rsc-ed-empty";
        e.textContent = t(isBtn ? "ed.no_button" : "ed.no_alarm");
        panel.body.appendChild(e);
      }
      list.forEach((item, i) => {
        const sub = this._panel(t(isBtn ? "ed.button_n" : "ed.alarm_n", { n: i + 1 }), isBtn ? "mdi:gesture-tap-button" : "mdi:alert-outline");
        const form = this._mkForm({
          schema: isBtn ? d=>buttonSchema(d).filter(x=>x.title!==t("sec.look")) : alarmSchema,
          kind: isBtn ? "btn" : "alarm",
          defaults: isBtn ? itemDefaults("", "btn") : alarmDefaults(),
          get: () => arr(this._cfg[key])[i] || {},
          set: (n) => {
            const l = [...arr(this._cfg[key])];
            l[i] = n;
            this._cfg = { ...this._cfg, [key]: l };
          },
          sig: isBtn ? buttonSig : alarmSig,
        });
        form._list = key;
        this._itemForms.push(form);
        sub.body.appendChild(form);
        const subPanel=this._panel(t("sec.submenus"),"mdi:chevron-down");
        this._renderSubmenuList(subPanel.body,()=>arr(arr(this._cfg[key])[i]?.submenu),items=>{
          const l=[...arr(this._cfg[key])], next={...l[i]};if(items.length)next.submenu=items;else delete next.submenu;l[i]=next;this._cfg={...this._cfg,[key]:l};
        },key);
        sub.body.appendChild(subPanel.el);
        if(isBtn){
          const appearance=this._mkForm({schema:d=>buttonSchema(d).filter(x=>x.title===t("sec.look")),kind:"btn",defaults:itemDefaults("","btn"),get:()=>arr(this._cfg[key])[i]||{},set:n=>{const l=[...arr(this._cfg[key])];l[i]=n;this._cfg={...this._cfg,[key]:l};},sig:buttonSig});
          appearance._list=key;this._itemForms.push(appearance);sub.body.appendChild(appearance);
        }
        sub.body.appendChild(
          this._btn(t(isBtn ? "ed.del_button" : "ed.del_alarm"), () => {
            const l = [...arr(this._cfg[key])];
            l.splice(i, 1);
            const next = { ...this._cfg };
            if (l.length) next[key] = l;
            else delete next[key];
            this._cfg = this._remapLayout(next, prefix, i);
            this._emit();
            this._renderList(key);
            this._renderOrder();
          }, "del")
        );
        panel.body.appendChild(sub.el);
      });
      const add = this._btn(t(isBtn ? "ed.add_button" : "ed.add_alarm"), () => {
        const l = [...arr(this._cfg[key])];
        if (l.length >= 5) return;
        l.push(isBtn ? { icon: "mdi:gesture-tap" } : { icon: "mdi:alert" });
        this._cfg = { ...this._cfg, [key]: l };
        this._emit();
        this._renderList(key);
        this._renderOrder();
      });
      if (list.length >= 5) add.disabled = true;
      panel.body.appendChild(add);
      if(!isBtn){const shared=this._panel(t("ed.alarmtext_submenu"),"mdi:alert-outline");this._elementSubmenu(shared.body,"alarmtext");panel.body.appendChild(shared.el);}
    }

    // Nach dem Löschen eines Eintrags die Verweise in der Reihenfolge nachziehen
    _remapLayout(cfg, prefix, idx) {
      const n = idx + 1;
      const map = (id) => {
        const m = new RegExp(`^${prefix}(\\d)$`).exec(id);
        if (!m) return id;
        const k = +m[1];
        if (k === n) return null;
        return k > n ? `${prefix}${k - 1}` : id;
      };
      const out = { ...cfg };
      if (out.layout_order) out.layout_order = out.layout_order.map(map).filter(Boolean);
      if (out.layout_rows) {
        const r = {};
        Object.keys(out.layout_rows).forEach((id) => {
          const nid = map(id);
          if (nid) r[nid] = out.layout_rows[id];
        });
        if (Object.keys(r).length) out.layout_rows = r;
        else delete out.layout_rows;
      }
      return out;
    }

    /* ---------- Reihenfolge und Zeilen ---------- */
    _orderSoon() {
      clearTimeout(this._ot);
      this._ot = setTimeout(() => this._renderOrder(), 200);
    }

    _orderTitle(id) {
      const b = /^btn(\d)$/.exec(id);
      if (b) return t("ed.button_n", { n: b[1] });
      const a = /^alarm(\d)$/.exec(id);
      if (a) return t("ed.alarm_n", { n: a[1] });
      if (id === "nowplaying") return t("order.nowplaying");
      return t(`el.${id}`);
    }
    _orderIcon(id) {
      const b = /^btn(\d)$/.exec(id);
      if (b) return arr(this._cfg.buttons)[+b[1] - 1]?.icon || "mdi:gesture-tap-button";
      const a = /^alarm(\d)$/.exec(id);
      if (a) return arr(this._cfg.alarms)[+a[1] - 1]?.icon || "mdi:alert";
      return ICON_OF[id] || "mdi:circle-small";
    }
    _orderIds() {
      const c = this._cfg;
      const avail = FLOW.filter((id) => {
        const b = /^btn(\d)$/.exec(id);
        if (b) return +b[1] <= arr(c.buttons).length;
        const a = /^alarm(\d)$/.exec(id);
        if (a) {
          const it = arr(c.alarms)[+a[1] - 1];
          return !!it && ALARM_ICON_SHOWS.includes(it.show || "icon");
        }
        return true; // inkl. "Now playing"
      });
      const ord = arr(c.layout_order).filter((id) => avail.includes(id));
      return [...ord, ...avail.filter((id) => !ord.includes(id))];
    }

    _setOrder(seq, rows) {
      const next = { ...this._cfg };
      const def = FLOW.filter((id) => seq.includes(id));
      if (seq.join() === def.join()) delete next.layout_order;
      else next.layout_order = seq;
      const r = {};
      Object.keys(rows).forEach((id) => rows[id] >= 1 && (r[id] = rows[id]));
      if (Object.keys(r).length) next.layout_rows = r;
      else delete next.layout_rows;
      this._cfg = next;
      this._emit();
      this._renderOrder();
    }

    _renderOrder() {
      const body = this._pOrder.body,seq=this._orderIds(),rows={...(this._cfg.layout_rows||{})};
      const key=JSON.stringify(seq.map(id=>[id,rows[id]||0,this._orderIcon(id),this._orderTitle(id)]));
      if(this._orderBody===body&&this._orderRenderKey===key)return;
      this._orderBody=body;this._orderRenderKey=key;
      body.innerHTML="";
      const hint = document.createElement("div");
      hint.className = "rsc-ol";
      hint.innerHTML = `<div class="hint">${esc(t("ed.order_hint"))}</div>`;
      const list = document.createElement("div");
      list.className = "list";
      seq.forEach((id, idx) => {
        const row = document.createElement("div");
        row.className = "item";
        row.dataset.id = id;
        const handle = document.createElement("span");
        handle.className = "handle";
        handle.innerHTML = `<ha-icon icon="mdi:drag"></ha-icon>`;
        const ic = document.createElement("ha-icon");
        ic.setAttribute("icon", this._orderIcon(id));
        const lbl = document.createElement("span");
        lbl.className = "lbl";
        lbl.textContent = this._orderTitle(id);
        const sel = document.createElement("select");
        [["0", t("row.auto")], ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => [String(n), t("row.n", { n })])].forEach(([v, text]) => {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = text;
          sel.appendChild(o);
        });
        sel.value = String(rows[id] >= 1 ? rows[id] : 0);
        sel.addEventListener("change", () => {
          const r = { ...(this._cfg.layout_rows || {}) };
          if (+sel.value >= 1) r[id] = +sel.value;
          else delete r[id];
          this._setOrder(seq, r);
        });
        const mv = (dir, icon) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "mv";
          b.innerHTML = `<ha-icon icon="${icon}"></ha-icon>`;
          const to = idx + dir;
          if (to < 0 || to >= seq.length) b.disabled = true;
          b.addEventListener("click", () => {
            const s = seq.slice();
            [s[idx], s[to]] = [s[to], s[idx]];
            this._setOrder(s, { ...(this._cfg.layout_rows || {}) });
          });
          return b;
        };
        row.append(handle, ic, lbl, sel, mv(-1, "mdi:arrow-up"), mv(1, "mdi:arrow-down"));
        list.appendChild(row);
      });
      let host = list;
      if (customElements.get("ha-sortable")) {
        const sortable = document.createElement("ha-sortable");
        sortable.handleSelector = ".handle";
        sortable.addEventListener("item-moved", (e) => {
          e.stopPropagation();
          const { oldIndex, newIndex } = e.detail;
          const s = seq.slice();
          s.splice(newIndex, 0, s.splice(oldIndex, 1)[0]);
          this._setOrder(s, { ...(this._cfg.layout_rows || {}) });
        });
        sortable.appendChild(list);
        host = sortable;
      }
      const wrap = document.createElement("div");
      wrap.className = "rsc-ol";
      wrap.append(host);
      body.append(hint, wrap);
    }
  }

  /* ---------- Registrierung ---------- */
  if (!customElements.get("roompilot-card")) customElements.define("roompilot-card", RoomPilotCard);
  if (!customElements.get("roompilot-card-editor")) customElements.define("roompilot-card-editor", RoomPilotCardEditor);
  // Alter Name aus Vorversionen: bestehende Dashboards mit "custom:room-strip-card" funktionieren weiter
  if (!customElements.get("room-strip-card")) customElements.define("room-strip-card", class extends RoomPilotCard {});

  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "roompilot-card",
    name: "RoomPilot",
    // Beschreibung im Karten-Auswahldialog in der Sprache von Home Assistant (Sprache wird beim Öffnen gelesen)
    get description() {
      const ha = document.querySelector("home-assistant");
      if (ha && ha.hass && ha.hass.language) setLang(ha.hass.language);
      return t("card.desc");
    },
    preview: false,
  });
  console.info(`%c ROOMPILOT %c v${VERSION} `, "color:#fff;background:#ff9800;font-weight:700", "color:#ff9800;background:#222");
})();
