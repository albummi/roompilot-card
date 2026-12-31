    /* ---------- Dialoge ---------- */
    _armTimer() {
      clearTimeout(this._dlgTimer);
      const sec = num(this._cfg.dialog_timeout, 0);
      if (sec > 0 && !this._draggingLight) this._dlgTimer = setTimeout(() => this._closeDlg(), sec * 1000);
    }
    _armSubmenuTimer() {
      clearTimeout(this._subTimer);
      const sec = num(this._cfg.dialog_timeout,0);
      if (sec > 0) this._subTimer = setTimeout(()=>this._closeSubmenu(),sec*1000);
    }
    _openSubmenu(id) {
      if (this._subOwner === id) return this._closeSubmenu();
      this._closeDlg();
      const owner = this._els[id]?.el;
      if (!owner || owner.classList.contains("hidden") || !this._submenu(id).length) return;
      this._subOwner = id;
      const arrow = owner.querySelector(".rsc-sub-arrow");
      arrow?.setAttribute("aria-expanded","true");
      const panel = document.createElement("div");
      panel.className = "rsc-inline-menu";
      applyDialogSurface(panel,this._cfg);
      panel.id = "rsc-inline-"+id;
      panel.setAttribute("role","group");
      this._subPanel = panel;
      owner.after(panel);
      for (const ev of ["pointerdown","pointerup","pointercancel","dblclick"]) panel.addEventListener(ev,e=>{e.stopPropagation();this._armSubmenuTimer();});
      panel.addEventListener("click", e=>{
        e.stopPropagation();
        const entry=e.target.closest("[data-sub-entry]");
        if (!entry) return;
        const item=this._submenu(id)[Number(entry.dataset.subEntry)];
        this._closeSubmenu();
        if (item) this._run(item.action || (item.entity ? {action:"more-info"} : null),id,item.entity || null);
      });
      this._subOutside = e=>{
        const path=e.composedPath();
        if (!path.includes(panel) && !path.includes(arrow)) this._closeSubmenu();
      };
      this._subKey = e=>{
        if(e.key==="Escape"){e.preventDefault();this._closeSubmenu();arrow?.focus({preventScroll:true});}
      };
      document.addEventListener("click",this._subOutside,true);
      document.addEventListener("keydown",this._subKey);
      this._armSubmenuTimer();
      this._renderSubmenu();
      this._lk=null;
      this._layout();
    }
    _renderSubmenu() {
      const panel=this._subPanel,id=this._subOwner;
      if(!panel||!id)return;
      const title=this._submenuTitle(id),entries=this._submenu(id);
      if(!this._subRows){
        const heading=document.createElement("div");
        heading.className="rsc-sub-heading";panel.append(heading);this._subHeading=heading;
        this._subRows=entries.map((entry,i)=>{
          const button=document.createElement("button"),icon=document.createElement("ha-icon"),label=document.createElement("span");
          button.type="button";button.className="rsc-sub-item";button.dataset.subEntry=String(i);
          label.className="rsc-sub-label";button.append(icon,label);panel.append(button);
          return {button,icon,label,value:null,color:null};
        });
      }
      if(this._subHeading.textContent!==title){this._subHeading.textContent=title;panel.setAttribute("aria-label",title);}
      for(let i=0;i<entries.length;i++){
        const entry=entries[i],row=this._subRows[i],st=this._hass.states[entry.entity];
        const active=!!st&&!BAD.includes(st.state)&&(entry.active_state!=null&&entry.active_state!==""?String(st.state)===String(entry.active_state):ACTIVE.includes(st.state));
        const label=entry.label||st?.attributes?.friendly_name||entry.entity||t("ed.submenu_n",{n:i+1});
        const icon=entry.icon||st?.attributes?.icon||"mdi:gesture-tap",color=active?cssColor(entry.color)||INFO:DIM;
        if(row.button.classList.contains("active")!==active)row.button.classList.toggle("active",active);
        if(row.color!==color){row.color=color;row.button.style.setProperty("--sub-c",color);}
        if(row.icon.icon!==icon)row.icon.icon=icon;
        if(row.label.textContent!==label)row.label.textContent=label;
        if(st){
          if(!row.value){row.value=document.createElement("span");row.value.className="rsc-sub-value";row.button.append(row.value);}
          const value=this._fmt(st);
          if(row.value.textContent!==value)row.value.textContent=value;
        }else if(row.value){row.value.remove();row.value=null;}
      }
    }
    _closeSubmenu() {
      clearTimeout(this._subTimer);
      if(this._subOutside)document.removeEventListener("click",this._subOutside,true);
      if(this._subKey)document.removeEventListener("keydown",this._subKey);
      this._subOutside=this._subKey=null;
      if(!this._subOwner)return;
      this._els[this._subOwner]?.el.querySelector(".rsc-sub-arrow")?.setAttribute("aria-expanded","false");
      this._subPanel?.remove();
      this._subOwner=this._subPanel=this._subRows=this._subHeading=null;
      this._lk=null;
      if(this._built && this._grid)this._layout();
    }
    _submenuTitle(id) {
      if (/^btn\d$/.test(id)) return t("ed.button_n",{n:id.slice(3)});
      if (/^alarm\d$/.test(id)) return t("ed.alarm_n",{n:id.slice(5)});
      if (id === "icon") return t("sec.roomicon");
      if (id === "name") return t("f.name");
      if (id === "alarmtext") return t("sec.alarms");
      if (id === "nowplaying") return t("order.nowplaying");
      return t(`el.${id}`);
    }
    _openDlg(kind) {
      this._closeSubmenu();
      this._dlg = { kind, expanded:new Map() };
      this._openedAt = Date.now();
      this._armTimer();
      this._renderDlg();
    }
    _openConfirm(text, fn, mode = "dialog") {
      this._closeSubmenu();
      this._dlg = { kind: "confirm", text, fn, mode, pin: "" };
      this._openedAt = Date.now();
      this._armTimer();
      this._renderDlg();
    }
    _closeDlg() {
      clearTimeout(this._dlgTimer);
      this._closeSubmenu();
      if (this._dlgEl) this._dlgEl.remove();
      this._dlgEl = null;
      this._draggingLight = false;
      this._dlgStyle = null;
      this._dlgHtml = null;
      this._dlgMemberStates=null;
      this._dlgRowKinds=null;
      this._dlg = null;
    }

    _confirmNow() {
      const fn = this._dlg?.fn;
      this._closeDlg();
      if (fn) fn();
    }

    _pinKey(key) {
      const d = this._dlg;
      if (!d || d.kind !== "confirm" || d.mode !== "code") return;
      if (key === "Escape") return this._closeDlg();
      const code = String(this._cfg.power_confirm_code);
      const dots = this._dlgEl.querySelector(".rsc-pin-dots");
      const error = this._dlgEl.querySelector(".rsc-pin-error");
      if (key === "Backspace") d.pin = d.pin.slice(0, -1);
      else if (/^\d$/.test(key) && d.pin.length < code.length) d.pin += key;
      else return;
      error.textContent = "";
      dots.classList.remove("rsc-wrong");
      if (d.pin.length === code.length) {
        if (d.pin === code) return this._confirmNow();
        d.pin = "";
        error.textContent = t("rt.code_wrong");
        // Neustart der Schüttelanimation ohne erzwungenes Layout.
        requestAnimationFrame(() => { if (dots.isConnected) dots.classList.add("rsc-wrong"); });
      }
      [...dots.children].forEach((el, i) => el.classList.toggle("filled", i < d.pin.length));
      this._armTimer();
    }

    _bindSlide(panel) {
      const track = panel.querySelector(".rsc-slide");
      if (!track) return;
      const grip = track.querySelector(".rsc-slide-grip");
      let pointer = null, origin = 0, travel = 1, progress = 0;
      const draw = () => {
        track.style.setProperty("--slide-x", progress * travel + "px");
        track.style.setProperty("--slide-progress", String(progress));
        track.style.setProperty("--slide-label", String(1 - progress));
      };
      grip.addEventListener("pointerdown", e => {
        if (pointer !== null || e.button !== 0) return;
        e.preventDefault();
        pointer = e.pointerId;
        origin = e.clientX;
        travel = Math.max(1, track.clientWidth - grip.offsetWidth - 8);
        progress = 0;
        track.classList.add("dragging");
        try { grip.setPointerCapture(pointer); } catch {}
        clearTimeout(this._dlgTimer);
      });
      grip.addEventListener("pointermove", e => {
        if (e.pointerId !== pointer) return;
        progress = clamp((e.clientX - origin) / travel, 0, 1);
        draw();
      });
      const finish = (e, confirm) => {
        if (pointer === null || e.pointerId !== pointer) return;
        pointer = null;
        if (confirm && progress >= .9) return this._confirmNow();
        track.classList.remove("dragging");
        progress = 0;
        draw();
        this._armTimer();
      };
      grip.addEventListener("pointerup", e => finish(e, true));
      for (const event of ["pointercancel", "lostpointercapture"]) grip.addEventListener(event, e => finish(e, false));
      grip.addEventListener("contextmenu", e => e.preventDefault());
    }

