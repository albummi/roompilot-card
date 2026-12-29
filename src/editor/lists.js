    _renderSubmenuList(body,get,set,scope) {
      const render = () => {
        const key=JSON.stringify(get().slice(0,5));
        if(body._rscListKey===key)return;body._rscListKey=key;
        const old = [...body.querySelectorAll("ha-form")];
        this._itemForms = this._itemForms.filter(f=>!old.includes(f));
        body.innerHTML="";
        const list=get().slice(0,5);
        list.forEach((item,i)=>{
          const sub=this._panel(t("ed.submenu_n",{n:i+1}),"mdi:gesture-tap-button");
          const form=this._mkForm({schema:()=>[
            {name:"icon",selector:{icon:{}}},{name:"label",selector:{text:{}}},{name:"entity",selector:ent()},
            {name:"active_state",selector:{text:{}}},{name:"color",selector:{ui_color:{}}},{name:"action",selector:{ui_action:{}}}
          ],kind:"submenu",defaults:{},get:()=>get()[i]||{},set:n=>{const items=get().slice(0,5);items[i]=n;set(items);},sig:()=>""});
          form._list=scope;this._itemForms.push(form);sub.body.appendChild(form);
          sub.body.appendChild(this._btn(t("ed.del_submenu"),()=>{const items=get().slice(0,5);items.splice(i,1);set(items);this._emit();render();},"del"));
          body.appendChild(sub.el);
        });
        const add=this._btn(t("ed.add_submenu"),()=>{const items=get().slice(0,5);if(items.length>=5)return;items.push({icon:"mdi:gesture-tap"});set(items);this._emit();render();});
        add.disabled=list.length>=5;body.appendChild(add);
      };render();
    }

    /* ---------- Listen: Zusatz-Buttons und Alarme (max. 5, aufklappbar, mit Hinzufügen) ---------- */
    _renderList(key) {
      const isBtn = key === "buttons";
      const panel = isBtn ? this._pBtn : this._pAlarm;
      const prefix = isBtn ? "btn" : "alarm";
      const listKey=JSON.stringify(arr(this._cfg[key]));
      if(this._listKeys?.[key]===listKey)return;
      (this._listKeys||={})[key]=listKey;
      const removed=new Set(panel.body.querySelectorAll("ha-form"));
      panel.body.innerHTML = "";
      this._itemForms = this._itemForms.filter((f) => f._list !== key && !removed.has(f));
      const list = arr(this._cfg[key]);
      if (!list.length) {
        const e = document.createElement("div");
        e.className = "rsc-ed-empty";
        e.textContent = t(isBtn ? "ed.no_button" : "ed.no_alarm");
        panel.body.appendChild(e);
      }
      list.forEach((item, i) => {
        const sub = this._panel(t(isBtn ? "ed.button_n" : "ed.alarm_n", { n: i + 1 }), isBtn ? "mdi:gesture-tap-button" : "mdi:alert-outline");
        const form = this._mkForm({
          schema: isBtn ? d=>buttonSchema(d).filter(x=>x.title!==t("sec.look")) : alarmSchema,
          kind: isBtn ? "btn" : "alarm",
          defaults: isBtn ? itemDefaults("", "btn") : alarmDefaults(),
          get: () => arr(this._cfg[key])[i] || {},
          set: (n) => {
            const l = [...arr(this._cfg[key])];
            l[i] = n;
            this._cfg = { ...this._cfg, [key]: l };
          },
          sig: isBtn ? buttonSig : alarmSig,
        });
        form._list = key;
        this._itemForms.push(form);
        sub.body.appendChild(form);
        const subPanel=this._panel(t("sec.submenus"),"mdi:chevron-down");
        this._renderSubmenuList(subPanel.body,()=>arr(arr(this._cfg[key])[i]?.submenu),items=>{
          const l=[...arr(this._cfg[key])], next={...l[i]};if(items.length)next.submenu=items;else delete next.submenu;l[i]=next;this._cfg={...this._cfg,[key]:l};
        },key);
        sub.body.appendChild(subPanel.el);
        if(isBtn){
          const appearance=this._mkForm({schema:d=>buttonSchema(d).filter(x=>x.title===t("sec.look")),kind:"btn",defaults:itemDefaults("","btn"),get:()=>arr(this._cfg[key])[i]||{},set:n=>{const l=[...arr(this._cfg[key])];l[i]=n;this._cfg={...this._cfg,[key]:l};},sig:buttonSig});
          appearance._list=key;this._itemForms.push(appearance);sub.body.appendChild(appearance);
        }
        sub.body.appendChild(
          this._btn(t(isBtn ? "ed.del_button" : "ed.del_alarm"), () => {
            const l = [...arr(this._cfg[key])];
            l.splice(i, 1);
            const next = { ...this._cfg };
            if (l.length) next[key] = l;
            else delete next[key];
            this._cfg = this._remapLayout(next, prefix, i);
            this._emit();
            this._renderList(key);
            this._renderOrder();
          }, "del")
        );
        panel.body.appendChild(sub.el);
      });
      const add = this._btn(t(isBtn ? "ed.add_button" : "ed.add_alarm"), () => {
        const l = [...arr(this._cfg[key])];
        if (l.length >= 5) return;
        l.push(isBtn ? { icon: "mdi:gesture-tap" } : { icon: "mdi:alert" });
        this._cfg = { ...this._cfg, [key]: l };
        this._emit();
        this._renderList(key);
        this._renderOrder();
      });
      if (list.length >= 5) add.disabled = true;
      panel.body.appendChild(add);
      if(!isBtn){const shared=this._panel(t("ed.alarmtext_submenu"),"mdi:alert-outline");this._elementSubmenu(shared.body,"alarmtext");panel.body.appendChild(shared.el);}
    }

    // Nach dem Löschen eines Eintrags die Verweise in der Reihenfolge nachziehen
    _remapLayout(cfg, prefix, idx) {
      const n = idx + 1;
      const map = (id) => {
        const m = new RegExp(`^${prefix}(\\d)$`).exec(id);
        if (!m) return id;
        const k = +m[1];
        if (k === n) return null;
        return k > n ? `${prefix}${k - 1}` : id;
      };
      const out = { ...cfg };
      if (out.layout_order) out.layout_order = out.layout_order.map(map).filter(Boolean);
      if (out.layout_rows) {
        const r = {};
        Object.keys(out.layout_rows).forEach((id) => {
          const nid = map(id);
          if (nid) r[nid] = out.layout_rows[id];
        });
        if (Object.keys(r).length) out.layout_rows = r;
        else delete out.layout_rows;
      }
      return out;
    }

