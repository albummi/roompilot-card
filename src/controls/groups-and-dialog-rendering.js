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

