  /* ---------- Sprachen ---------- */
  // Wird beim Bauen (tools/build.py) aus translations/*.json eingesetzt: { de: {...}, en: {...}, es: {...}, it: {...} }
  const I18N = /*__I18N__*/ {};
  let LANG = "en";
  const setLang = (l) => {
    const k = String(l || "en").toLowerCase().slice(0, 2);
    LANG = I18N[k] ? k : "en";
  };
  const t = (key, vars) => {
    let s = (I18N[LANG] || {})[key];
    if (s === undefined) s = (I18N.en || {})[key];
    if (s === undefined) return key;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m)) : s;
  };
  const ago = (ts) => {
    const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return t("ago.now");
    if (m < 60) return t("ago.min", { n: m });
    const h = Math.round(m / 60);
    if (h < 48) return t("ago.hour", { n: h });
    return t("ago.day", { n: Math.round(h / 24) });
  };
  const battIcon = (level, unavail) => {
    if (unavail) return "mdi:battery-unknown";
    if (level >= 95) return "mdi:battery";
    if (level < 5) return "mdi:battery-outline";
    return `mdi:battery-${Math.round(level / 10) * 10}`;
  };

