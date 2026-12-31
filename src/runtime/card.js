  /* ====================================================================== */
  class RoomPilotCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._els = {};
      this._built = false;
      this._disc = {};
      this._dlg = null;
      this._dlgEl = null;
      this._subOwner = null;
      this._accent = "var(--primary-color)";
      this._prev = {};
      this._ro =
        typeof ResizeObserver === "function"
          ? new ResizeObserver((entries) => {
              const w = entries[entries.length - 1]?.contentRect?.width;
              if (w > 0 && w !== this._w) { this._w = w; this._onResize(); }
              if(this._frame?.classList.contains("on"))this._sizeAlarmFrame();
            })
          : null;
    }

    static getConfigElement() {
      return document.createElement("roompilot-card-editor");
    }
    static getStubConfig(hass) {
      const area = hass?.areas ? Object.keys(hass.areas)[0] : "";
      return { type: "custom:roompilot-card", area: area || "" };
    }

    // Listen aus dem Editor (buttons, alarms) werden zu flachen Schlüsseln (btn1_icon, alarm1_entity, ...)
    _normalize(config) {
      const c = { ...config, dialog_inherit_design:inheritDialogDesign(config) };
      arr(c.buttons).slice(0, 5).forEach((b, i) => Object.keys(b || {}).forEach((k) => (c[`btn${i + 1}_${k}`] = b[k])));
      arr(c.alarms).slice(0, 5).forEach((b, i) => Object.keys(b || {}).forEach((k) => (c[`alarm${i + 1}_${k}`] = b[k])));
      return c;
    }

    setConfig(config) {
      if (!config) throw new Error(t("rt.invalid"));
      const next=this._normalize(config),key=JSON.stringify(next);
      if(this._built&&key===this._configKey&&!this._dlg&&!this._subOwner&&!this._powerHold)return;
      this._cancelPowerHold?.();
      this._closeDlg();
      this._cfg = next;
      this._configKey=key;
      this.toggleAttribute("data-low-performance",this._cfg.low_performance_mode === true);
      this._subCache = {};
      if(this._marqueeRaf) cancelAnimationFrame(this._marqueeRaf);
      this._marqueeRaf=null;
      this._build();
      this._force = true;
      this._watch = null;
      this._discKey = null;
      this._discDevices = null;
      this._cc = {};
      if (this._hass) this.hass = this._hass;
    }

    getCardSize() {
      return 3;
    }
    getGridOptions() {
      return { columns: 12, rows: "auto", min_columns: 3 };
    }
    getLayoutOptions() {
      return { grid_columns: 4, grid_rows: "auto" }; // ältere Sections-API
    }

    connectedCallback() {
      clearTimeout(this._dcTimer);
      if (this._ro && this._bar) {
        this._ro.disconnect();
        this._ro.observe(this._bar);
      }
    }
    disconnectedCallback() {
      this._cancelPowerHold?.();
      this._closeSubmenu();
      if(this._marqueeRaf) cancelAnimationFrame(this._marqueeRaf);
      this._marqueeRaf=null;
      if (this._ro) this._ro.disconnect();
      // Dialog nicht sofort schließen: HA baut Ansichten gelegentlich um (z. B. bei kleinen Displays)
      clearTimeout(this._dcTimer);
      this._dcTimer = setTimeout(() => {
        if (!this.isConnected) this._closeDlg();
      }, 3000);
    }

