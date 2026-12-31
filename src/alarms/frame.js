    // Lazy SVG creation: ordinary cards never allocate an animated surface.
    _setAlarmFrame(alarm){
      if(!alarm){if(this._frame)this._frame.classList.remove("on");return;}
      if(!this._frame){
        const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
        svg.classList.add("rsc-alarm-frame");svg.setAttribute("aria-hidden","true");
        for(const cls of ["track","runner"]){
          const rect=document.createElementNS(ns,"rect");rect.classList.add(cls);rect.setAttribute("pathLength","100");svg.appendChild(rect);
        }
        this.shadowRoot.querySelector("ha-card").appendChild(svg);this._frame=svg;
      }
      const key=JSON.stringify(alarm);
      if(this._frameKey!==key){
        this._frameKey=key;
        for(const [k,v] of Object.entries({color:alarm.color,width:alarm.width+"px",duration:alarm.duration+"s"}))this._frame.style.setProperty("--frame-"+k,v);
        this._frame.classList.toggle("glow",alarm.glow);
        this._frame.lastElementChild.setAttribute("stroke-dasharray",alarm.length+" "+(100-alarm.length));
      }
      const wasOn=this._frame.classList.contains("on");this._frame.classList.add("on");if(!wasOn||this._frameGeometryKey!==key){this._frameGeometryKey=key;this._sizeAlarmFrame();}
    }
    _sizeAlarmFrame(){
      if(!this._frame?.classList.contains("on"))return;
      const card=this._frame.parentElement,w=card.clientWidth,h=card.clientHeight;
      if(w<=0||h<=0)return;
      const a=JSON.parse(this._frameKey),inset=a.width/2+.5;
      const radius=Math.max(0,parseFloat(getComputedStyle(card).borderTopLeftRadius)||0);
      const key=[w,h,inset,radius].join("|");if(this._frameSizeKey===key)return;this._frameSizeKey=key;
      this._frame.setAttribute("viewBox","0 0 "+w+" "+h);
      for(const rect of this._frame.children)for(const [k,v] of Object.entries({x:inset,y:inset,width:Math.max(0,w-2*inset),height:Math.max(0,h-2*inset),rx:Math.max(0,radius-inset)}))rect.setAttribute(k,String(v));
    }

