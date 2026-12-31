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

