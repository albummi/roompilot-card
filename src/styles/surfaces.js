  // Style presets are independent of layout and entity state (FlexButton-inspired).
  const STYLE_PRESETS=["default","glass","shadow","gradient","accent","accent_shadow"];
  const STYLE_THEMES=["default","ios","minimal","neon","dark","warm"];
  const STYLE_PALETTES={ios:["rgba(180,200,230,.16)","rgba(255,255,255,.5)"],minimal:["rgba(128,128,128,.08)","rgba(128,128,128,.25)"],neon:["rgba(82,40,130,.2)","#a779ff"],dark:["#232832","#434b5b"],warm:["rgba(230,160,80,.18)","#e7b77b"]};
  const STYLE_KEYS=["style","theme","blur","shadow","accent","start","end","angle","opacity","border"];
  const styleConfig=(c,p)=>Object.fromEntries(STYLE_KEYS.filter(k=>c[p+k]!=null&&c[p+k]!=="").map(k=>[k,c[p+k]]));
  function applySurface(el,d,low,card=false){
    const style=STYLE_PRESETS.includes(d.style)?d.style:"default",theme=STYLE_THEMES.includes(d.theme)?d.theme:"default";
    if(style==="default"&&theme==="default")return;
    const palette=STYLE_PALETTES[theme]||[];
    const color=(v,f)=>typeof v==="string"&&v.length<=120&&globalThis.CSS?.supports("color",v)?v:f;
    el.dataset.surfaceStyle=style;el.dataset.surfaceTheme=theme;
    const values={fill:palette[0]||(style==="glass"?"color-mix(in srgb,var(--primary-text-color) 20%,transparent)":card?"var(--ha-card-background,var(--card-background-color,#fff))":"color-mix(in srgb,var(--primary-text-color) 8%,transparent)"),accent:color(d.accent,palette[1]||"var(--primary-color,#6a9de8)"),start:color(d.start,"#7851b8"),end:color(d.end,"#2167a9"),angle:clamp(num(d.angle,135),0,360)+"deg",blur:(low?0:clamp(num(d.blur,12),0,30))+"px",shadow:(low?0:clamp(num(d.shadow,12),0,30))+"px",opacity:clamp(num(d.opacity,100),0,100)+"%",border:clamp(num(d.border,2),0,4)+"px"};
    for(const [k,v] of Object.entries(values))el.style.setProperty("--rp-surface-"+k,v);
  }

  // Dialoge übernehmen die Kartenoberfläche, nicht den separaten Button-Stil.
  const inheritDialogDesign=c=>c.dialog_inherit_design!==false;
  function applyDialogSurface(el,c){
    if(!el||!inheritDialogDesign(c))return;
    applySurface(el,styleConfig(c,"card_design_"),c.low_performance_mode===true,true);
    if(!el.dataset.surfaceStyle)return;
    el.setAttribute("data-rp-dialog","");
    el.toggleAttribute("data-rp-dialog-low",c.low_performance_mode===true);
    if(el.dataset.surfaceStyle==="gradient"){
      // Bei hellen benutzerdefinierten Hex-Verläufen dunkle neutrale Texte verwenden.
      const d=styleConfig(c,"card_design_"),luminance=value=>{
        const m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
        if(!m)return null;
        const h=m[1].length===3?[...m[1]].map(x=>x+x).join(""):m[1];
        const channels=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
        return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
      };
      const a=luminance(d.start||"#7851b8"),b=luminance(d.end||"#2167a9");
      if(a!==null&&b!==null&&Math.min(a,b)>.36){
        el.style.setProperty("--rp-dialog-gradient-text","#17202d");
        el.style.setProperty("--rp-dialog-gradient-secondary","#344152");
        el.style.setProperty("--rp-dialog-gradient-divider","#17202d45");
      }
    }
  }
  const DIALOG_NATIVE_VARS=["--card-background-color","--ha-card-background","--primary-text-color","--secondary-text-color","--divider-color","--primary-color","--text-primary-color","--error-color","--ha-card-border-radius","--paper-font-body1_-_font-family"];
  function syncDialogNativeTheme(overlay,owner,c){
    if(!overlay||!inheritDialogDesign(c))return;
    const computed=getComputedStyle(owner);
    for(const key of DIALOG_NATIVE_VARS){
      const value=computed.getPropertyValue(key).trim();
      if(value)overlay.style.setProperty(key,value);else overlay.style.removeProperty(key);
    }
    const design=styleConfig(c,"card_design_");
    overlay.toggleAttribute("data-rp-dialog-glass",design.style==="glass");
    overlay.toggleAttribute("data-rp-dialog-themed",(STYLE_PRESETS.includes(design.style)&&design.style!=="default")||(STYLE_THEMES.includes(design.theme)&&design.theme!=="default"));
  }
  const DIALOG_SURFACE_CSS = `
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog]{
      --rp-dialog-base:var(--ha-card-background,var(--card-background-color,#fff));
      --rp-dialog-tint:color-mix(in srgb,var(--rp-surface-fill) var(--rp-surface-opacity),transparent);
      background:var(--rp-dialog-base);
      background:linear-gradient(var(--rp-dialog-tint),var(--rp-dialog-tint)),var(--rp-dialog-base);
      color:var(--primary-text-color,#222);
      border-color:color-mix(in srgb,var(--rp-surface-accent) 40%,var(--divider-color,#8883));
    }
    .rsc-p[data-rp-dialog][data-surface-style=default]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--rp-surface-accent) 40%,transparent)}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-theme=dark]{
      --rp-dialog-base:#232832;--primary-text-color:#f1f3f8;--secondary-text-color:#c4cbd7;
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog]:not([data-surface-theme=default]){
      --divider-color:color-mix(in srgb,var(--rp-surface-accent) 35%,transparent);
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass]{
      --rp-dialog-tint:color-mix(in srgb,var(--rp-surface-fill) min(30%,var(--rp-surface-opacity)),transparent);
      background:color-mix(in srgb,var(--rp-dialog-base) 82%,transparent);
      background:linear-gradient(145deg,#ffffff22,transparent 70%),linear-gradient(var(--rp-dialog-tint),var(--rp-dialog-tint)),color-mix(in srgb,var(--rp-dialog-base) 65%,transparent);
      -webkit-backdrop-filter:blur(var(--rp-surface-blur));backdrop-filter:blur(var(--rp-surface-blur));
      box-shadow:inset 0 1px 0 #ffffff66,inset 0 0 0 max(1px,var(--rp-surface-border)) color-mix(in srgb,var(--rp-surface-accent) 45%,transparent);
    }
    @supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
      :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass]{
        background:linear-gradient(145deg,#ffffff22,transparent 70%),linear-gradient(var(--rp-dialog-tint),var(--rp-dialog-tint)),color-mix(in srgb,var(--rp-dialog-base) 85%,transparent);
      }
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=shadow]{
      box-shadow:inset 0 1px 2px #ffffff38,0 6px var(--rp-surface-shadow) color-mix(in srgb,var(--primary-text-color,#222) 26%,#0007);
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=gradient]{
      background:linear-gradient(var(--rp-surface-angle),color-mix(in srgb,var(--rp-surface-start) var(--rp-surface-opacity),transparent),color-mix(in srgb,var(--rp-surface-end) var(--rp-surface-opacity),transparent)),var(--rp-dialog-base);
      --primary-text-color:var(--rp-dialog-gradient-text,#fff);--secondary-text-color:var(--rp-dialog-gradient-secondary,#f0f0f0);--divider-color:var(--rp-dialog-gradient-divider,#ffffff45);color:var(--primary-text-color);
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=accent]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent)}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=accent_shadow]{
      box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent),0 0 var(--rp-surface-shadow) color-mix(in srgb,var(--rp-surface-accent) 65%,transparent);
    }
    .rsc-ov[data-rp-dialog-themed]{padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
    .rsc-ov[data-rp-dialog-glass]{background:rgba(0,0,0,.32)}
    .rsc-p[data-rp-dialog] .rsc-light-all{background:inherit}
    .rsc-p[data-rp-dialog] .rsc-vac-fan select{background:var(--rp-dialog-base)}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-rp-dialog-low]{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-rp-dialog-low][data-surface-style=glass]{
      background:linear-gradient(145deg,#ffffff22,transparent 70%),linear-gradient(var(--rp-dialog-tint),var(--rp-dialog-tint)),color-mix(in srgb,var(--rp-dialog-base) 85%,transparent);
    }
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-rp-dialog-low][data-surface-style=shadow]{box-shadow:inset 0 1px 0 #ffffff38,0 2px 3px #0005!important}
    :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-rp-dialog-low][data-surface-style=accent_shadow]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent),0 0 2px var(--rp-surface-accent)!important}
    @supports not (background:color-mix(in srgb,black,white)){
      :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass]{
        background:rgba(255,255,255,.85);--primary-text-color:#222;--secondary-text-color:#555;color:var(--primary-text-color);
      }
      :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass][data-surface-theme=dark]{
        background:rgba(35,40,50,.85);--primary-text-color:#f1f3f8;--secondary-text-color:#c4cbd7;
      }
      @media(prefers-color-scheme:dark){
        :is(.rsc-p,.rsc-inline-menu)[data-rp-dialog][data-surface-style=glass]{
          background:rgba(35,40,50,.85);--primary-text-color:#f1f3f8;--secondary-text-color:#c4cbd7;
        }
      }
    }
  `;
