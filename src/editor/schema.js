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
    Object.assign(d,surfaceDefaults(p+"design_",true));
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
  const designDefaults = () => ({ grid_align:"start", low_performance_mode:false, row_height:32,gap:6,gap_mode:"uniform",...surfaceDefaults("card_design_"),...surfaceDefaults("button_design_") });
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
    f.push(sec(t("sec.surface"),"mdi:palette",surfaceFields(p+"design_",data,true)));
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
  const buttonSig = (d) => `${d.display || ""}.${d.text_mode || ""}.${d.design_style||""}.${d.design_theme||""}`;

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
    appearance.push({name:"groups_expanded",selector:{boolean:{}}},sec(t("sec.surface"),"mdi:palette",surfaceFields("design_",d,true)));
    f.push(actionsSec(""),sec(t("sec.look"),"mdi:palette-outline",appearance));
    return f;
  }
  const alarmSig = (d) => `${d.entity || ""}|${d.trigger || ""}|${d.show || ""}|${d.effect||""}|${d.design_style||""}|${d.design_theme||""}`;
  const alarmDefaults = () => ({ trigger: "true", effect: "pulse", show: "icon", groups_expanded:false,frame_width:3,frame_duration:3,frame_length:22,frame_glow:false,...surfaceDefaults("design_",true) });

  function designSchema(d={}) {
    return [
      sec(t("sec.design"), "mdi:palette", [
        sec(t("sec.card_surface"),"mdi:card-outline",surfaceFields("card_design_",d)),
        sec(t("sec.button_surface"),"mdi:gesture-tap-button",surfaceFields("button_design_",d)),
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

