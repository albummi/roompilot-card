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

