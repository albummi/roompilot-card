    _build() {
      this._built = true;
      setLang(this._hass && this._hass.language);
      this._itemForms = [];
      this._listKeys={};
      this.innerHTML = "";
      const st = document.createElement("style");
      st.textContent = ED_CSS;
      this.appendChild(st);

      this._mainForms=[];
      this._elementPanels={};
      this._submenuBodies={};
      this._buildMainPanels();

      this._pBtn = this._panel(t("sec.buttons"), "mdi:gesture-tap-button");
      this._pAlarm = this._panel(t("sec.alarms"), "mdi:alert-outline");
      this._pOrder = this._panel(t("sec.order"), "mdi:sort");
      this.appendChild(this._pBtn.el);
      this.appendChild(this._pAlarm.el);
      this.appendChild(this._pOrder.el);

      this._design = this._mkForm({ schema: designSchema, kind: "main", defaults: designDefaults(), get: () => this._cfg, set: (n) => (this._cfg = saveDesign(n)), overlay:designOverlay, sig: d=>JSON.stringify([d.card_design_style,d.card_design_theme,d.button_design_style,d.button_design_theme,d.gap_mode]) });
      this.insertBefore(this._design,this._elementsPanel.el);
      this._buildDesignPreview();

      const donate = document.createElement("a");
      donate.className = "rsc-donate";
      donate.href = DONATE_URL;
      donate.target = "_blank";
      donate.rel = "noopener noreferrer";
      donate.innerHTML = `<ha-icon icon="mdi:heart"></ha-icon><span><b>${esc(t("ed.donate"))}</b><br><small>${esc(t("ed.donate_sub"))}</small></span>`;
      this.appendChild(donate);

      this._renderList("buttons");
      this._renderList("alarms");
      this._renderOrder();
    }

    _buildDesignPreview(){
      const panel=this._panel(t("sec.preview"),"mdi:eye-outline");
      panel.el.expanded=true;
      const preview=document.createElement("div");preview.className="rsc-design-preview";preview.setAttribute("aria-label",t("sec.preview"));preview.inert=true;
      panel.body.appendChild(preview);this._preview=preview;this._previewKey=null;
      this.insertBefore(panel.el,this._design);this._refreshDesignPreview();
    }
    _refreshDesignPreview(){
      if(!this._preview)return;
      const c=this._cfg,cardStyle=styleConfig(c,"card_design_"),buttonStyle=styleConfig(c,"button_design_");
      const key=JSON.stringify([cardStyle,buttonStyle,inheritDialogDesign(c),c.low_performance_mode,c.radius,c.row_height,c.icon_size,c.name_size,c.gap,c.gap_x,c.gap_y,c.padding,c.bar_opacity,LANG,c.name,c.area]);
      if(this._previewKey===key)return;this._previewKey=key;
      // A shared CSS sample, no Home Assistant subscriptions or callable actions.
      const root=this._preview.shadowRoot||this._preview.attachShadow({mode:"open"});
      root.innerHTML=`<style>${CSS}
${DLG_CSS}
      :host{display:block}.grid{display:flex;flex-wrap:wrap;column-gap:var(--gapx);row-gap:var(--gapy);align-items:center}.cell{flex:none}.preview-head{display:flex;width:100%;align-items:center;gap:8px;font-size:var(--nsize);font-weight:600}.preview-head ha-icon{--mdc-icon-size:var(--isize)}ha-card{display:block;border:1px solid var(--divider-color,#8883)}ha-card:not([data-surface-style]){background:var(--ha-card-background,var(--card-background-color,#fff))}
      </style><ha-card><div class="bar"><div class="fill"></div><div class="grid"><div class="preview-head"><ha-icon icon="mdi:home"></ha-icon><span></span></div></div></div></ha-card>`;
      this._preview.toggleAttribute("data-low-performance",c.low_performance_mode===true);
      const card=root.querySelector("ha-card"),grid=root.querySelector(".grid");
      root.querySelector(".preview-head span").textContent=c.name||this._hass?.areas?.[c.area]?.name||t("sec.preview");
      card.style.borderRadius=num(c.radius,16)+"px";
      for(const [k,v] of Object.entries({rowh:num(c.row_height,32),gapx:num(c.gap_x,num(c.gap,6)),gapy:num(c.gap_y,num(c.gap,6)),pad:Math.max(4,num(c.padding,10)),isize:num(c.icon_size,22),nsize:num(c.name_size,15)}))grid.style.setProperty("--"+k,v+"px");
      const fill=root.querySelector(".fill");fill.style.transform="scaleX(.65)";fill.style.backgroundColor="rgba(255,183,77,"+clamp(num(c.bar_opacity,.35),0,1)+")";
      applySurface(card,cardStyle,c.low_performance_mode===true,true);
      const sample=[["mdi:lightbulb","65 %"],["mdi:thermometer","21.5 °C"],["mdi:water-percent","48 %"],["mdi:molecule-co2","820 ppm"],["mdi:toggle-switch","2"],["mdi:window-shutter","70 %"],["mdi:gesture-tap",""]];
      sample.forEach(([icon,text],i)=>{
        const el=document.createElement("div");el.className="cell";const ic=document.createElement("ha-icon");ic.setAttribute("icon",icon);el.appendChild(ic);const span=document.createElement("span");span.className="t";span.textContent=text;el.appendChild(span);
        applySurface(el,buttonStyle,c.low_performance_mode===true);grid.appendChild(el);
      });
      const stage=document.createElement("div");
      stage.style.cssText="position:relative;margin-top:12px;padding:12px;display:grid;place-items:center;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:12px;background:repeating-linear-gradient(45deg,transparent 0 18px,#8883 18px 22px,transparent 22px 40px),linear-gradient(120deg,var(--card-background-color,#fff) 5%,color-mix(in srgb,var(--primary-color,#03a9f4) 45%,var(--card-background-color,#fff)) 55%,var(--card-background-color,#fff))";
      stage.innerHTML=`<div class="rsc-p" style="position:relative;max-height:none"><div class="rsc-h"><span>${esc(t("dlg.light"))}</span><button class="rsc-x" aria-label="${esc(t("rt.close"))}">×</button></div><div class="rsc-r"><ha-icon icon="mdi:lightbulb"></ha-icon><span class="rsc-n">${esc(t("rt.all_lights"))}</span><span class="rsc-s">65 %</span><button class="rsc-b on">${esc(t("rt.on"))}</button><button class="rsc-group-arrow" aria-expanded="true">⌄</button></div><div class="rsc-dim"><input type="range" min="0" max="100" value="65" tabindex="-1"><span>65 %</span></div><div class="rsc-group-children"><div class="rsc-r"><ha-icon icon="mdi:lightbulb-outline"></ha-icon><span class="rsc-n">${esc(t("el.light"))}</span><span class="rsc-s">${esc(t("rt.off"))}</span><button class="rsc-b">${esc(t("rt.off"))}</button></div></div></div>`;
      root.append(stage);
      applyDialogSurface(stage.querySelector(".rsc-p"),c);
    }
