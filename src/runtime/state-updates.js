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

