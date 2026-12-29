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

