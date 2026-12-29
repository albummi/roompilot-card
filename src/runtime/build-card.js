    /* ---------- Aufbau ---------- */
    _build() {
      const c = this._cfg;
      const root = this.shadowRoot;
      root.innerHTML = `<style>${CSS}</style><ha-card><div class="bar"><div class="fill"></div><div class="alarm-card"></div><div class="grid"></div></div></ha-card>`;
      const card = root.querySelector("ha-card");
      this._frame=null;this._frameKey=null;this._frameSizeKey=null;this._frameGeometryKey=null;this._ac=undefined;
      applySurface(card,styleConfig(c,"card_design_"),c.low_performance_mode===true,true);
      const buttonDesign=styleConfig(c,"button_design_"),hasDefaultDesign=Object.keys(buttonDesign).length>0;
      this._bar = root.querySelector(".bar");
      this._fill = root.querySelector(".fill");
      this._fw = this._fc = undefined;
      this._alarmCard = root.querySelector(".alarm-card");
      this._w = 0;
      this._cols = this._calcCols();
      const grid = root.querySelector(".grid");
      this._grid = grid;
      grid.style.setProperty("--rowh", `${num(c.row_height, 32)}px`);
      grid.style.setProperty("--gapx", `${num(c.gap_x, num(c.gap, 6))}px`);
      grid.style.setProperty("--gapy", `${num(c.gap_y, num(c.gap, 6))}px`);
      grid.style.setProperty("--pad", `${this._pad()}px`);
      grid.style.setProperty("--isize", `${num(c.icon_size, 22)}px`);
      grid.style.setProperty("--nsize", `${num(c.name_size, 15)}px`);
      if (c.radius !== undefined && c.radius !== "") card.style.borderRadius = `${num(c.radius, 16)}px`;

      this._els = {};
      IDS.forEach((id) => {
        const el = document.createElement("div");
        const wide = id === "nowplaying" || id === "alarmtext";
        el.className = `cell ${id}${wide ? " wide" : ""} hidden`;
        el.innerHTML = wide
          ? `<ha-icon></ha-icon><span class="t"><span class="mq"></span></span>`
          : id === "power"
          ? `<span class="t"></span><span class="pbtn"><ha-icon></ha-icon></span>`
          : `<ha-icon></ha-icon><span class="t"></span>`;
        if(id!=="name"&&id!=="alarmtext"){
          const own=styleConfig(c,id+"_design_");
          if(own.style==="inherit")delete own.style;
          if(own.theme==="inherit")delete own.theme;
          if(hasDefaultDesign||Object.keys(own).length)applySurface(id==="power"?el.querySelector(".pbtn"):el,{...buttonDesign,...own},c.low_performance_mode===true);
        }
        grid.appendChild(el);
        this._els[id] = { el, ic: el.querySelector("ha-icon"), t: el.querySelector(".t"), mq: el.querySelector(".mq") };
        if (id === "power") {
          // Nur der runde Button schaltet (und fragt ggf. nach); ein Tipp auf den Text zeigt, was an und aus ist
          this._bind(el.querySelector(".pbtn"), "power");
          bindGestures(el.querySelector(".t"), { tap: () => this._openDlg("power") });
        } else if (id !== "name" && id !== "alarmtext") this._bind(el, id);
        if (this._submenu(id).length) this._attachSubmenu(el, id);
      });
      this._bind(this._bar, "bar");
      this._lk = null;
      this._layoutDirty = true;
      this._nameFont = null;
      this._measureFonts = null;
      this._measureCache = new Map();
      this._built = true;
      if (this.isConnected && this._ro) {
        this._ro.disconnect();
        this._ro.observe(this._bar);
      }
    }

    // Feste Spaltenbreite: Anzahl der Spalten ergibt sich aus der Kartenbreite (gleicher Abstand auf jedem Display)
    _colw() {
      return num(this._cfg.column_width, 44);
    }
    // Mindestens 4 px, damit Icons in den runden Ecken nicht abgeschnitten werden
    _pad() {
      return Math.max(4, num(this._cfg.padding, 10));
    }
    _calcCols() {
      const c = this._cfg;
      const colw = this._colw();
      if (colw <= 0) return clamp(Math.round(num(c.columns, 6)) || 6, 1, 12);
      const max = clamp(Math.round(num(c.columns, 0)) || 24, 1, 24);
      const w = this._w || this._bar?.clientWidth || 0;
      if (!w) return this._cols || Math.min(max, 6);
      const pad = this._pad();
      const gap = num(c.gap_x, num(c.gap, 6));
      return clamp(Math.floor((w - 2 * pad + gap) / (colw + gap)), 1, max);
    }
    _onResize() {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => {
        this._raf = null;
        if (!this._built || !this._hass) return;
        if (this._calcCols() !== this._cols || this._layoutWidth !== this._w) {
          this._lk = null;
          this._layout();
        }
      });
    }

