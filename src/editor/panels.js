    _refreshAll() {
      this._schemaMemo=null;
      this._mainForms.forEach(f=>f._refresh());
      this._design._refresh();
      this._refreshDesignPreview();
      this._renderList("buttons");
      this._renderList("alarms");
      this._refreshMainSubmenus();
      this._renderOrder();
    }

    _mainForm(schema,body){
      const f=this._mkForm({schema,kind:"main",defaults:mainDefaults(),get:()=>this._cfg,set:n=>{
        const previous=this._cfg;
        for(const id of AVG_GROUPS){
          const key=id+"_value_entity", mode=id+"_text_mode";
          if(previous.area===n.area&&!["source","include","exclude","entity","entities","text_mode","value_entity"].some(k=>JSON.stringify(previous[id+"_"+k])!==JSON.stringify(n[id+"_"+k])))continue;
          if(n[mode]==="value"){
            const ids=sensorCandidates(this._choiceHass(),n,id);
            if(!ids.includes(n[key])){
              if(ids.length&&AVG_DEFAULT.includes(id))n[key]=ids[0];else delete n[key];
            }
          }else delete n[key];
        }
        this._cfg=n;
        for(const peer of this._mainForms)if(peer!==f)peer._refresh();
      },sig:d=>JSON.stringify(schema(d)),overlay:legacyOverlay});
      this._mainForms.push(f);body.appendChild(f);return f;
    }
    _elementSubmenu(body,id){
      const panel=this._panel(t("sec.submenus"),"mdi:chevron-down");
      panel.el.dataset.submenuEditor=id;
      this._submenuBodies[id]=panel.body;body.appendChild(panel.el);
      this._refreshElementSubmenu(id);
    }
    _refreshElementSubmenu(id){
      this._renderSubmenuList(this._submenuBodies[id],()=>arr(this._cfg[id+"_submenu"]),items=>{
        const next={...this._cfg};if(items.length)next[id+"_submenu"]=items;else delete next[id+"_submenu"];this._cfg=next;
      },"main-submenus");
    }
    _refreshMainSubmenus(){Object.keys(this._submenuBodies).forEach(id=>this._refreshElementSubmenu(id));}
    _buildMainPanels(){
      this._schemaMemo=null;
      const getSchema=d=>{
        // All forms see the same effective config. Share the expensive full schema for that config.
        const key=JSON.stringify(d);
        if(this._schemaMemo?.key!==key)this._schemaMemo={key,value:mainSchema(d,this._choiceHass())};
        return this._schemaMemo.value;
      };
      const initial=getSchema({...legacyOverlay(this._cfg),...this._cfg});
      const general=this._panel(t("sec.general"),"mdi:cog-outline");
      general.el.expanded=true;
      this._mainForm(d=>getSchema(d)[0].schema.filter(x=>x.type!=="expandable"),general.body);
      const bar=this._panel(t("sec.bar"),"mdi:gesture-tap");
      this._mainForm(d=>getSchema(d)[0].schema.find(x=>x.title===t("sec.bar")).schema,bar.body);general.body.appendChild(bar.el);
      const icon=this._panel(t("sec.roomicon"),"mdi:sofa");
      this._mainForm(d=>getSchema(d)[0].schema.find(x=>x.title===t("sec.roomicon")).schema,icon.body);this._elementSubmenu(icon.body,"icon");general.body.appendChild(icon.el);
      const name=this._panel(t("f.name"),"mdi:format-title");this._elementSubmenu(name.body,"name");general.body.appendChild(name.el);
      this.appendChild(general.el);
      const elements=this._panel(t("sec.elements"),"mdi:layers");this._elementsPanel=elements;this.appendChild(elements.el);
      const groups={};
      const grouped={temp:"climate",humidity:"climate",co2:"climate",batteries:"monitoring",offline:"monitoring"};
      MAIN_IDS.forEach((id,i)=>{
        const schema=d=>getSchema(d)[i+1].schema;
        const panel=this._panel(initial[i+1].title,initial[i+1].icon);
        panel.el.dataset.elementEditor=id;this._elementPanels[id]=panel;
        this._mainForm(d=>schema(d).filter(x=>x.type!=="expandable"),panel.body);
        if(id==="light")this._mainForm(d=>schema(d).filter(x=>x.title===t("sec.dialog")),panel.body);
        this._mainForm(d=>schema(d).filter(x=>x.type==="expandable"&&x.title===t("sec.actions")),panel.body);
        this._elementSubmenu(panel.body,id);
        this._mainForm(d=>schema(d).filter(x=>x.type==="expandable"&&x.title===t("sec.look")),panel.body);
        if(id==="media"){const np=this._panel(t("order.nowplaying"),"mdi:play-circle-outline");this._elementSubmenu(np.body,"nowplaying");panel.body.appendChild(np.el);}
        const group=grouped[id];
        if(group){if(!groups[group]){groups[group]=this._panel(t(group==="climate"?"sec.climate":"sec.monitoring"),group==="climate"?"mdi:thermometer":"mdi:monitor-dashboard");elements.body.appendChild(groups[group].el);}groups[group].body.appendChild(panel.el);}
        else elements.body.appendChild(panel.el);
      });
    }
