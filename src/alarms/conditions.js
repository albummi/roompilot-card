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

