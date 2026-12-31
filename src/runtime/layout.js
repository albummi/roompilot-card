    /* ---------- Raster-Layout ---------- */
    // Zeile 1: Icon und Name links, Ein/Aus rechts. Alles andere ab Zeile 2 in der Reihenfolge aus dem Editor.
    _orderIds() {
      const o = arr(this._cfg.layout_order).filter((id) => FLOW.includes(id));
      return [...o, ...FLOW.filter((id) => !o.includes(id))];
    }

    _submenu(id) {
      const cache=this._subCache || (this._subCache={});
      return cache[id] || (cache[id]=arr(this._cfg?.[`${id}_submenu`]).filter(e=>e&&typeof e==="object").slice(0,5));
    }

    _attachSubmenu(el, id) {
      el.classList.add("has-submenu");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "rsc-sub-arrow";
      button.dataset.submenu = id;
      button.setAttribute("aria-label", t("rt.submenu"));
      button.setAttribute("aria-controls", "rsc-inline-"+id);
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = `<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>`;
      for (const ev of ["pointerdown", "pointerup", "pointercancel", "dblclick"]) button.addEventListener(ev, e => e.stopPropagation());
      button.addEventListener("click", e => { e.stopPropagation(); this._openSubmenu(id); });
      el.appendChild(button);
    }

    _nameMode() {
      return this._cfg.name_width || (this._cfg.name_span != null ? "fixed" : "auto");
    }

    _textPixels(id, text) {
      if(!text)return 0;
      if(!this._measureFonts){
        const family=getComputedStyle(this._els.temp.t).fontFamily||"sans-serif";
        this._measureFonts={regular:"500 12px "+family,plain:"600 13px "+family,name:"600 "+num(this._cfg.name_size,15)+"px "+family};
      }
      const mode=this._cfg[id+"_display"];
      const type=id==="name"?"name":mode==="text_plain"||mode==="icon_text_plain"?"plain":"regular";
      const key=type+"|"+text;
      if(this._measureCache.has(key))return this._measureCache.get(key);
      this._measureCanvas ||= document.createElement("canvas").getContext("2d");
      this._measureCanvas.font=this._measureFonts[type];
      const width=Math.ceil(this._measureCanvas.measureText(text).width)+1;
      if(this._measureCache.size>=256)this._measureCache.clear();
      this._measureCache.set(key,width);
      return width;
    }

    _chipSpec(id, text, unit, gap, limit) {
      const c=this._cfg,sub=this._submenu(id).length>0;
      const rowh=num(c.row_height,32), icon=num(c.icon_size,22);
      const disp=c[id+"_display"];
      const textOnly=!!text&&(disp==="text"||disp==="text_plain");
      const plain=disp==="text_plain"&&!!text||disp==="icon_text_plain";
      const explicit=c[id+"_span"]!=null&&c[id+"_span"]!=="";
      const spanWidth=n=>Math.max(1,Math.round(n*unit+(n-1)*gap));
      const textW=this._textPixels(id,text);
      let w,rs=1;
      if(id==="name"){
        w=this._nameMode()==="fixed"?spanWidth(Math.max(1,num(c.name_span,3))):textW+8+(sub?28:0);
      }else if(id==="icon"){
        w=Math.max(rowh,icon+2)+(sub?28:0);
      }else if(id==="power"){
        w=(textOnly?0:rowh)+(text?textW+(textOnly?0:8):0)+(sub?28:0);
        if(explicit)w=Math.max(w,spanWidth(num(c.power_span,1)));
      }else if(id==="nowplaying"||id==="alarmtext"){
        w=limit;
      }else if(id.startsWith("alarm")&&c[id+"_show"]==="icon_big"){
        rs=2;w=Math.max(rowh*2+gap,icon*1.9+16+(sub?28:0));
      }else if(explicit||this._colw()<=0){
        w=spanWidth(Math.max(1,num(c[id+"_span"],text?2:1)));
        if(sub)w=Math.max(w,24+icon+12);
      }else{
        const pad=plain?8:sub?9:16;
        w=Math.max(rowh,pad+(textOnly?0:icon)+(text?textW+(textOnly?0:4):0)+(sub?28:0));
      }
      return {w:clamp(Math.ceil(w),1,limit),rs};
    }

    _layout() {
      this._layoutDirty=false;
      this._cols=this._calcCols();
      const c=this._cfg,cols=this._cols,gap=Math.max(0,num(c.gap_x,num(c.gap,6)));
      const gapY=Math.max(0,num(c.gap_y,num(c.gap,6)));
      const raw=this._w||this._bar?.clientWidth||((this._colw()||44)*cols+gap*(cols-1)+2*this._pad());
      const width=Math.max(1,Math.floor(raw-2*this._pad()));
      const unit=this._colw()>0?Math.min(this._colw(),width):Math.max(1,(width-(cols-1)*gap)/cols);
      const capacity=this._colw()>0&&num(c.columns,0)>0?Math.min(width,Math.round(cols*unit+(cols-1)*gap)):width;
      const vis=IDS.filter(id=>!this._els[id].el.classList.contains("hidden"));
      const visible=new Set(vis),isV=id=>visible.has(id);
      const txtOf=id=>(this._els[id].mq||this._els[id].t).textContent;
      const specs={};
      vis.forEach(id=>specs[id]=this._chipSpec(id,txtOf(id),unit,gap,width));
      const key=width+"|"+capacity+"|"+vis.map(id=>id+":"+specs[id].w+":"+specs[id].rs).join(",")+"|"+(this._subOwner||"");
      this._layoutWidth=this._w;
      if(key===this._lk)return;
      this._lk=key;
      const pos={},rows=new Map();
      const rowOf=id=>clamp(Math.round(num(c.layout_rows?.[id],0)),0,40);
      const put=(id,r,x,w,rs=1)=>{
        pos[id]={r,x,w,rs};
        for(let y=r;y<r+rs;y++){
          if(!rows.has(y))rows.set(y,[]);
          rows.get(y).push(pos[id]);
        }
      };
      // Pack exact visible widths, maintaining the configured gap across every occupied row.
      const place=(id,start)=>{
        const rs=specs[id].rs,w=Math.min(capacity,specs[id].w);
        for(let r=start;r<start+300;r++){
          let intervals=[];
          for(let y=r;y<r+rs;y++)intervals.push(...(rows.get(y)||[]));
          intervals.sort((a,b)=>a.x-b.x);
          let x=0;
          for(const p of intervals){
            if(x+w+gap<=p.x)break;
            x=Math.max(x,p.x+p.w+gap);
          }
          if(x+w<=capacity+.01){put(id,r,x,w,rs);return;}
        }
      };
      // Header stays anchored: room icon/name left, power right, optional header elements in between.
      let left=0,right=width;
      if(isV("icon")){const w=specs.icon.w;put("icon",1,0,w);left=w+gap;}
      if(isV("power")){
        const w=specs.power.w;
        if(left+w<=width){put("power",1,width-w,w);right=width-w-gap;}
        else place("power",2);
      }
      const seq=this._orderIds().filter(isV);
      const hdr=seq.filter(id=>rowOf(id)===1&&specs[id].rs===1);
      const mid=Math.max(0,right-left);
      if(isV("name")){
        const w=Math.min(mid,specs.name.w);
        if(w>=Math.min(16,specs.name.w)){put("name",1,left,w);left+=w+gap;}
        else place("name",2);
      }
      const fitted=[];
      let avail=Math.max(0,right-left),used=0;
      const np=hdr.includes("nowplaying");
      const minNP=Math.min(70,avail);
      for(const id of hdr){
        if(id==="nowplaying")continue;
        const w=specs[id].w;
        if(used+w+(fitted.length?gap:0)+(np?minNP+gap:0)<=avail){used+=w+(fitted.length?gap:0);fitted.push(id);}
      }
      const npW=np?avail-used-(fitted.length?gap:0):0;
      const npFit=np&&npW>=Math.min(40,minNP)&&npW>0;
      const align=c.header_align||"right";
      let x=left+(npFit?0:align==="left"?0:align==="center"?Math.max(0,(avail-used)/2):Math.max(0,avail-used));
      for(const id of hdr.filter(id=>fitted.includes(id)||(id==="nowplaying"&&npFit))){
        const w=id==="nowplaying"?npW:specs[id].w;
        put(id,1,x,w);x+=w+gap;
      }
      if(isV("alarmtext"))place("alarmtext",2);
      const rest=seq.filter(id=>!pos[id]);
      rest.filter(id=>rowOf(id)>=2).forEach(id=>place(id,rowOf(id)));
      rest.filter(id=>rowOf(id)<2).forEach(id=>place(id,2));
      // Body row alignment, with multi-row alarms kept at their original coordinates.
      const gridAlign=c.grid_align||"start";
      if(gridAlign!=="start"){
        const visited=new Set();
        for(const [r,items] of rows){
          if(r===1||items.some(p=>p.rs>1))continue;
          const end=Math.max(...items.map(p=>p.x+p.w));
          const shift=Math.max(0,width-end)*(gridAlign==="center"?.5:1);
          for(const p of items)if(!visited.has(p)){p.x+=shift;visited.add(p);}
        }
      }
      const usedRows=[...rows.keys()].sort((a,b)=>a-b),rm=new Map(usedRows.map((r,i)=>[r,i+1]));
      let subRow=0;
      const owner=pos[this._subOwner];
      if(this._subPanel&&owner){
        let boundary=rm.get(owner.r)+owner.rs-1;
        for(let changed=true;changed;){
          changed=false;
          for(const p of Object.values(pos)){
            const first=rm.get(p.r),last=first+p.rs-1;
            if(first<=boundary&&last>boundary){boundary=last;changed=true;}
          }
        }
        subRow=boundary+1;
        this._subPanel.style.gridRow=String(subRow);
        const mid=owner.x+owner.w/2;
        this._subPanel.dataset.align=mid>width*2/3?"end":mid<width/3?"start":"center";
      }
      const g=this._grid;
      g.style.gridTemplateColumns="minmax(0, 1fr)";
      g.style.justifyContent="stretch";
      g.style.gridTemplateRows=subRow?[...Array(subRow-1).fill("var(--rowh)"),"auto",...Array(Math.max(0,usedRows.length-subRow+1)).fill("var(--rowh)")].join(" "):`repeat(${Math.max(1,usedRows.length)}, var(--rowh))`;
      for(const id of vis){
        const p=pos[id];if(!p)continue;
        const el=this._els[id].el,r=rm.get(p.r);
        const row=`${r+(subRow&&r>=subRow?1:0)} / span ${p.rs}`,layoutKey=row+"|"+p.x+"|"+p.w;
        if(this._els[id]._layoutKey===layoutKey)continue;
        this._els[id]._layoutKey=layoutKey;
        el.style.gridColumn="1";el.style.gridRow=row;el.style.marginInlineStart=p.x+"px";el.style.width=p.w+"px";el.style.justifySelf="start";
        el.classList.toggle("big",p.rs>1);
      }
      this._queueMarquee();
      this._sizeAlarmFrame();
    }

    // Laufschrift für zu lange Texte (Now Playing, Alarmtext)
    _queueMarquee() {
      if(this._cfg.low_performance_mode===true || this._marqueeRaf || !this.isConnected) return;
      if(!["nowplaying","alarmtext"].some(id=>!this._els[id].el.classList.contains("hidden")))return;
      this._marqueeRaf=requestAnimationFrame(()=>{this._marqueeRaf=null;this._marquee();});
    }
    _marquee() {
      if(this._cfg.low_performance_mode===true)return;
      ["nowplaying", "alarmtext"].forEach((id) => {
        const e = this._els[id];
        if (!e.mq || e.el.classList.contains("hidden")) return;
        const key = `${e.mq.textContent}|${this._lk}|${this._w}`;
        if (e._mk === key) return;
        e._mk = key;
        const over = e.mq.scrollWidth - e.t.clientWidth;
        if (over > 2) {
          e.mq.style.setProperty("--d", `${over}px`);
          e.mq.style.setProperty("--dur", `${Math.max(6, over / 25)}s`);
          e.mq.classList.add("run");
        } else e.mq.classList.remove("run");
      });
    }

