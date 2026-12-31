/*
 * RoomPilot v1.1.0-dev
 * Raumkarte für Home Assistant: Licht-Balken, Sensoren, Fenster/Türen, Schlösser, Schalter, Rollos,
 * Batterien, Offline-Geräte, Mediaplayer, Personen, Alarme, Ein/Aus-Button und 5 freie Buttons in einem Raster.
 * Komplett über den GUI-Editor konfigurierbar. Eine Datei, keine Abhängigkeiten.
 *
 * Inspiriert von navroom-card (smarthomebutbetter), status-card (xBourner) und button-card (RomRider).
 */
(() => {
  const VERSION = "1.1.0-dev";

  /* ---------- Elemente ---------- */
  const ELS = ["icon", "name", "power", "light", "temp", "humidity", "co2", "openings", "locks", "switches", "covers", "batteries", "offline", "vacuum", "media", "nowplaying", "presence"];
  for (let i = 1; i <= 5; i++) ELS.push(`btn${i}`);
  for (let i = 1; i <= 5; i++) ELS.push(`alarm${i}`);
  ELS.push("alarmtext");
  const IDS = ELS;
  // Standard-Reihenfolge unter der Kopfzeile (Icon, Name, Ein/Aus sind fest in Zeile 1)
  const FLOW = ["nowplaying", "light", "temp", "humidity", "co2", "openings", "locks", "switches", "covers", "batteries", "offline", "vacuum", "media", "presence", "btn1", "btn2", "btn3", "btn4", "btn5", "alarm1", "alarm2", "alarm3", "alarm4", "alarm5"];
  const SENSOR_GROUPS = ["temp","humidity","co2"];
  const AVG_DEFAULT = ["light",...SENSOR_GROUPS];
  const AVG_GROUPS = [...AVG_DEFAULT,"covers","batteries","vacuum"];
  const GROUPABLE = ["light", ...SENSOR_GROUPS];
  const SINGLE = ["media"];
  const ownEntities = (c, id) => arr(SINGLE.includes(id) ? c[`${id}_entity`] : c[`${id}_entities`] ?? (GROUPABLE.includes(id) ? c[`${id}_entity`] : undefined));
  const LISTS = ["openings", "locks", "switches", "covers", "batteries", "offline", "vacuum"];
  const ACTIVE = ["on", "playing", "cleaning", "open", "unlocked", "heat", "cool", "home", "active", "returning"];
  const BAD = ["unavailable", "unknown"];
  // Standardwerte (der Editor zeigt sie vorausgefüllt an und speichert sie nicht)
  const DEFMODE = { vacuum: "value", light: "value", temp: "value", humidity: "value", co2: "value", openings: "value", locks: "value", presence: "value" };
  const DEFVIS = { batteries: "active", offline: "active" };
  const DEFTHR = { co2: { warn: 1000, alarm: 1500 } };
  const WORDS = ["vacuum", "light", "power", "switches", "openings", "locks", "covers", "batteries", "offline", "presence"]; // Wörter für Anzahl-Texte stehen in den Sprachdateien (word.<id>.on / .off)
  const SORT_DEFAULT = { openings: "state", locks: "state", switches: "manual", covers: "manual" };
  const TRUE_V = ["on", "true", "open", "home", "playing", "unlocked", "detected", "active"];
  const FALSE_V = ["off", "false", "closed", "not_home", "locked", "clear", "idle", "inactive"];

  const DIM = "var(--secondary-text-color)";
  const ERR = "var(--error-color,#f44336)";
  const OK = "var(--success-color,#4caf50)";
  const WARN = "var(--warning-color,#ffa600)";
  const INFO = "var(--info-color,#2196f3)";

  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const num = (v, d) => {
    const n = Number(v);
    return v !== undefined && v !== null && v !== "" && Number.isFinite(n) ? n : d;
  };
  const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const domain = (id) => id.split(".")[0];
  const groupMembers = st => [...new Set((Array.isArray(st?.attributes?.entity_id)?st.attributes.entity_id:[]).filter(id=>typeof id==="string"&&/^[a-z0-9_]+\.[a-z0-9_]+$/i.test(id)&&id!==st.entity_id))];
