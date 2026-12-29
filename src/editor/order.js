    /* ---------- Reihenfolge und Zeilen ---------- */
    _orderSoon() {
      clearTimeout(this._ot);
      this._ot = setTimeout(() => this._renderOrder(), 200);
    }

    _orderTitle(id) {
      const b = /^btn(\d)$/.exec(id);
      if (b) return t("ed.button_n", { n: b[1] });
      const a = /^alarm(\d)$/.exec(id);
      if (a) return t("ed.alarm_n", { n: a[1] });
      if (id === "nowplaying") return t("order.nowplaying");
      return t(`el.${id}`);
    }
    _orderIcon(id) {
      const b = /^btn(\d)$/.exec(id);
      if (b) return arr(this._cfg.buttons)[+b[1] - 1]?.icon || "mdi:gesture-tap-button";
      const a = /^alarm(\d)$/.exec(id);
      if (a) return arr(this._cfg.alarms)[+a[1] - 1]?.icon || "mdi:alert";
      return ICON_OF[id] || "mdi:circle-small";
    }
    _orderIds() {
      const c = this._cfg;
      const avail = FLOW.filter((id) => {
        const b = /^btn(\d)$/.exec(id);
        if (b) return +b[1] <= arr(c.buttons).length;
        const a = /^alarm(\d)$/.exec(id);
        if (a) {
          const it = arr(c.alarms)[+a[1] - 1];
          return !!it && ALARM_ICON_SHOWS.includes(it.show || "icon");
        }
        return true; // inkl. "Now playing"
      });
      const ord = arr(c.layout_order).filter((id) => avail.includes(id));
      return [...ord, ...avail.filter((id) => !ord.includes(id))];
    }

    _setOrder(seq, rows) {
      const next = { ...this._cfg };
      const def = FLOW.filter((id) => seq.includes(id));
      if (seq.join() === def.join()) delete next.layout_order;
      else next.layout_order = seq;
      const r = {};
      Object.keys(rows).forEach((id) => rows[id] >= 1 && (r[id] = rows[id]));
      if (Object.keys(r).length) next.layout_rows = r;
      else delete next.layout_rows;
      this._cfg = next;
      this._emit();
      this._renderOrder();
    }

    _renderOrder() {
      const body = this._pOrder.body,seq=this._orderIds(),rows={...(this._cfg.layout_rows||{})};
      const key=JSON.stringify(seq.map(id=>[id,rows[id]||0,this._orderIcon(id),this._orderTitle(id)]));
      if(this._orderBody===body&&this._orderRenderKey===key)return;
      this._orderBody=body;this._orderRenderKey=key;
      body.innerHTML="";
      const hint = document.createElement("div");
      hint.className = "rsc-ol";
      hint.innerHTML = `<div class="hint">${esc(t("ed.order_hint"))}</div>`;
      const list = document.createElement("div");
      list.className = "list";
      seq.forEach((id, idx) => {
        const row = document.createElement("div");
        row.className = "item";
        row.dataset.id = id;
        const handle = document.createElement("span");
        handle.className = "handle";
        handle.innerHTML = `<ha-icon icon="mdi:drag"></ha-icon>`;
        const ic = document.createElement("ha-icon");
        ic.setAttribute("icon", this._orderIcon(id));
        const lbl = document.createElement("span");
        lbl.className = "lbl";
        lbl.textContent = this._orderTitle(id);
        const sel = document.createElement("select");
        [["0", t("row.auto")], ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => [String(n), t("row.n", { n })])].forEach(([v, text]) => {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = text;
          sel.appendChild(o);
        });
        sel.value = String(rows[id] >= 1 ? rows[id] : 0);
        sel.addEventListener("change", () => {
          const r = { ...(this._cfg.layout_rows || {}) };
          if (+sel.value >= 1) r[id] = +sel.value;
          else delete r[id];
          this._setOrder(seq, r);
        });
        const mv = (dir, icon) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "mv";
          b.innerHTML = `<ha-icon icon="${icon}"></ha-icon>`;
          const to = idx + dir;
          if (to < 0 || to >= seq.length) b.disabled = true;
          b.addEventListener("click", () => {
            const s = seq.slice();
            [s[idx], s[to]] = [s[to], s[idx]];
            this._setOrder(s, { ...(this._cfg.layout_rows || {}) });
          });
          return b;
        };
        row.append(handle, ic, lbl, sel, mv(-1, "mdi:arrow-up"), mv(1, "mdi:arrow-down"));
        list.appendChild(row);
      });
      let host = list;
      if (customElements.get("ha-sortable")) {
        const sortable = document.createElement("ha-sortable");
        sortable.handleSelector = ".handle";
        sortable.addEventListener("item-moved", (e) => {
          e.stopPropagation();
          const { oldIndex, newIndex } = e.detail;
          const s = seq.slice();
          s.splice(newIndex, 0, s.splice(oldIndex, 1)[0]);
          this._setOrder(s, { ...(this._cfg.layout_rows || {}) });
        });
        sortable.appendChild(list);
        host = sortable;
      }
      const wrap = document.createElement("div");
      wrap.className = "rsc-ol";
      wrap.append(host);
      body.append(hint, wrap);
    }
  }

