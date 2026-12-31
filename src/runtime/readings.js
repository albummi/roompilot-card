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

