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

