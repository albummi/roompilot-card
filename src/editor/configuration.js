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

