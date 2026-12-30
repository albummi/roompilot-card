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
