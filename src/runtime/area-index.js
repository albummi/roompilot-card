  // Entitäten pro Bereich einmal je Registry-Stand berechnen und für alle Karten wiederverwenden
  const AREA_IDX = new WeakMap();
  function areaIds(h, area) {
    if (!h.entities || typeof h.entities !== "object") return [];
    let cached = AREA_IDX.get(h.entities);
    let idx = cached?.devices === h.devices ? cached?.idx : undefined;
    if (!idx) {
      idx = new Map();
      Object.keys(h.entities).forEach((id) => {
        const reg = h.entities[id];
        if (!reg || reg.hidden || reg.hidden_by || reg.disabled_by) return;
        const a = reg.area_id || (reg.device_id && h.devices?.[reg.device_id]?.area_id);
        if (!a) return;
        if (!idx.has(a)) idx.set(a, []);
        idx.get(a).push(id);
      });
      AREA_IDX.set(h.entities, {devices:h.devices,idx});
    }
    return (idx.get(area) || []).filter(id=>h.states?.[id]);
  }

