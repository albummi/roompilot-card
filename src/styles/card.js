  const CSS = `
    :host{display:block}
    ha-card{overflow:hidden;position:relative}
    .bar{position:relative;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
    .fill{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:0 50%;transform:scaleX(0);will-change:transform;pointer-events:none;transition:transform .3s ease,background-color .3s ease}
    .alarm-card{position:absolute;inset:0;pointer-events:none;opacity:0;background:var(--alarm-c,red);transition:opacity .3s}
    .alarm-card.on{opacity:.35}
    .alarm-card.on.pulse{animation:rsc-flash 1.2s ease-in-out infinite}
    .rsc-alarm-frame{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;display:none;overflow:visible}
    .rsc-alarm-frame.on{display:block}
    .rsc-alarm-frame rect{fill:none;stroke:var(--frame-color,var(--error-color,#f44336));stroke-width:var(--frame-width,3px);vector-effect:non-scaling-stroke}
    .rsc-alarm-frame .track{opacity:.26}
    .rsc-alarm-frame .runner{stroke-linecap:round;animation:rsc-frame-run var(--frame-duration,3s) linear infinite}
    .rsc-alarm-frame.glow .runner{filter:drop-shadow(0 0 3px var(--frame-color,var(--error-color,#f44336)))}
    @keyframes rsc-frame-run{to{stroke-dashoffset:-100}}
    :host([data-low-performance]) .rsc-alarm-frame .track{opacity:1}
    :host([data-low-performance]) .rsc-alarm-frame .runner{display:none;animation:none;filter:none}
    @media(prefers-reduced-motion:reduce){.rsc-alarm-frame .track{opacity:1}.rsc-alarm-frame .runner{display:none;animation:none;filter:none}}
    @keyframes rsc-flash{0%,100%{opacity:.08}50%{opacity:.5}}
    @keyframes rsc-pulse{0%,100%{opacity:1}50%{opacity:.25}}
    .grid{position:relative;display:grid;grid-auto-flow:row;gap:var(--gapy) var(--gapx);padding:var(--pad);
      align-items:stretch;justify-items:start;pointer-events:none;column-gap:0}
    .cell{contain:layout;pointer-events:auto;display:flex;align-items:center;justify-content:flex-start;gap:4px;max-width:100%;
      box-sizing:border-box;overflow:hidden;height:var(--rowh);min-width:0;padding:0 8px;
      border-radius:999px;cursor:pointer;
      background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}
    .cell ha-icon{--mdc-icon-size:var(--isize);color:var(--c,var(--secondary-text-color));flex:none;display:flex;width:var(--mdc-icon-size);height:var(--mdc-icon-size);min-width:var(--mdc-icon-size);min-height:var(--mdc-icon-size);max-width:none;max-height:none}
    .cell .t{font-size:12px;font-weight:500;color:var(--primary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
    .cell .t:empty{display:none}
    .cell:not(.name):not(.power):not(.wide):not(:has(.t:not(:empty))){justify-content:center}
    .cell.textonly:not(.name):not(.power):not(.wide){justify-content:flex-start}
    .cell.textonly ha-icon{display:none}
    .cell.pulse ha-icon{animation:rsc-pulse 1.2s ease-in-out infinite}
    .cell.icon{padding:0}
    .cell.name{background:none;cursor:inherit;justify-self:start;justify-content:flex-start;padding:0 4px;overflow:hidden;pointer-events:auto}
    .cell.name ha-icon{display:none}
    .cell.name .t{font-size:var(--nsize);font-weight:600;overflow:hidden;text-overflow:ellipsis}
    .cell.hidden{display:none}
    .cell.has-submenu{padding-right:3px;gap:4px}
    .cell.has-submenu:not(.power):not(.wide):not(.name){padding-left:6px;justify-content:flex-start}
    .rsc-sub-arrow{flex:0 0 24px;min-width:24px;height:100%;border:0;border-left:1px solid var(--divider-color,#8883);background:none;color:var(--primary-text-color);font-size:16px;display:grid;place-items:center;cursor:pointer;pointer-events:auto;touch-action:manipulation;padding:0}
    .cell.has-submenu .t{flex:0 1 auto;min-width:0}
    .cell.has-submenu.name{justify-self:start;max-width:100%}
    .rsc-sub-arrow svg{display:block;width:16px;height:16px}
    .cell.has-submenu.power{gap:2px}
    .cell.has-submenu .rsc-sub-arrow span{transition:transform .18s ease}
    .cell.has-submenu .rsc-sub-arrow[aria-expanded=true] span{transform:rotate(180deg)}
    .cell.has-submenu:has(.rsc-sub-arrow[aria-expanded=true]){background:color-mix(in srgb,var(--primary-color,#03a9f4) 15%,transparent)}
    .rsc-sub-arrow:focus-visible,.rsc-sub-item:focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:-2px}
    .rsc-inline-menu{grid-column:1/-1;min-width:0;width:100%;max-width:440px;box-sizing:border-box;pointer-events:auto;position:relative;align-self:start;justify-self:start;padding:8px;border:1px solid var(--divider-color,#8883);border-radius:18px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);box-shadow:0 4px 14px #0002;animation:rsc-menu-in .18s ease-out;cursor:default}
    .rsc-inline-menu[data-align=end]{justify-self:end}.rsc-inline-menu[data-align=center]{justify-self:center}
    .rsc-sub-heading{display:flex;align-items:center;gap:8px;padding:2px 6px 6px;font-size:12px;font-weight:650;color:var(--secondary-text-color,#777)}
    .rsc-sub-item{display:flex;align-items:center;width:100%;box-sizing:border-box;min-height:44px;gap:8px;padding:8px 10px;margin:4px 0;border-radius:999px;border:1px solid var(--divider-color,#8883);background:color-mix(in srgb,var(--primary-text-color,#777) 5%,transparent);color:var(--primary-text-color,#222);text-align:left;cursor:pointer;font:inherit;font-size:13px;touch-action:manipulation}
    .rsc-sub-item ha-icon{color:var(--sub-c);flex:none;--mdc-icon-size:20px;display:flex}
    .rsc-sub-item.active{border-color:var(--sub-c);background:color-mix(in srgb,var(--sub-c) 15%,transparent)}
    .rsc-sub-label{flex:1;overflow-wrap:anywhere;min-width:0}.rsc-sub-value{color:var(--secondary-text-color,#777);font-size:12px;text-align:right;max-width:45%;overflow-wrap:anywhere}
    @keyframes rsc-menu-in{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
    @media(prefers-reduced-motion:reduce){.rsc-inline-menu{animation:none}.rsc-sub-arrow span{transition:none}}
    .cell.plain{background:none;justify-content:flex-start;padding:0 4px}
    .cell.plain .t{font-size:13px;font-weight:600}
    .cell.power{background:none;padding:0;gap:8px;justify-content:flex-end;overflow:visible;pointer-events:none}
    .cell.power .t,.cell.power .pbtn{pointer-events:auto;cursor:pointer}
    .cell.power .t{flex:0 1 auto;min-width:0;text-align:right}
    .cell.power .pbtn{flex:none;display:flex;align-items:center;justify-content:center;height:100%;aspect-ratio:1;border-radius:50%;background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}
    .cell.power.textonly .pbtn{display:none}
    .cell.power .pbtn{position:relative;touch-action:none}
    .pbtn.rsc-holding::after{content:"";position:absolute;inset:-3px;border-radius:50%;background:conic-gradient(var(--primary-color,#03a9f4) var(--hold-progress,0%),transparent 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 0);mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 0);pointer-events:none}
    .cell.wide{justify-content:flex-start;padding:0 12px}
    .cell.wide .t{flex:1;min-width:0;overflow:hidden;font-size:13px}
    .cell.big{height:auto}
    .cell.big ha-icon{--mdc-icon-size:calc(var(--isize) * 1.9)}
    .cell.alarmtext{background:color-mix(in srgb,var(--c,red) 28%,transparent)}
    .cell.alarmtext .t{font-weight:600}
    .cell.alarmtext.pulse{animation:rsc-pulse 1.2s ease-in-out infinite}
    .mq{display:inline-block;white-space:nowrap}
    .mq.run{animation:rsc-marq var(--dur,8s) linear infinite alternate}
    @supports not (background: color-mix(in srgb, red 10%, transparent)){
      .cell:not(.name):not(.power):not(.plain){background:rgba(127,127,127,.16)}
      .cell.power .pbtn{background:rgba(127,127,127,.16)}
      .cell.alarmtext{background:rgba(244,67,54,.28)}
    }
    @keyframes rsc-marq{0%,12%{transform:translateX(0)}88%,100%{transform:translateX(calc(var(--d) * -1))}}

    /* Inset outlines do not consume chip width. Separate card background preserves the light fill. */
    ha-card[data-surface-style],.cell[data-surface-style]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style]{
      --rp-tint:color-mix(in srgb,var(--rp-surface-fill) var(--rp-surface-opacity),transparent);
      background:var(--rp-tint,var(--rp-surface-fill));
    }
    [data-surface-style=glass]{--rp-tint:color-mix(in srgb,var(--rp-surface-fill) 55%,transparent)}
    ha-card[data-surface-style=glass],.cell[data-surface-style=glass]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=glass]{
      background:linear-gradient(145deg,color-mix(in srgb,var(--primary-text-color) 18%,transparent),transparent 70%),color-mix(in srgb,var(--rp-surface-fill) var(--rp-surface-opacity),transparent);
      backdrop-filter:blur(var(--rp-surface-blur));-webkit-backdrop-filter:blur(var(--rp-surface-blur));box-shadow:inset 0 1px 0 #ffffff66,inset 0 0 0 1px color-mix(in srgb,var(--primary-text-color) 25%,transparent)
    }
    ha-card[data-surface-style=gradient],.cell[data-surface-style=gradient]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=gradient]{
      background:linear-gradient(var(--rp-surface-angle),color-mix(in srgb,var(--rp-surface-start) var(--rp-surface-opacity),transparent),color-mix(in srgb,var(--rp-surface-end) var(--rp-surface-opacity),transparent))
    }
    ha-card[data-surface-style=shadow],.cell[data-surface-style=shadow]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=shadow]{box-shadow:inset 0 2px 3px #ffffff55,inset 0 -4px var(--rp-surface-shadow) #0007,0 2px 4px #0005}
    ha-card[data-surface-style=accent],.cell[data-surface-style=accent]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=accent]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent)}
    ha-card[data-surface-style=accent_shadow],.cell[data-surface-style=accent_shadow]:not(.plain):not(.name):not(.power):not(.alarmtext),.pbtn[data-surface-style=accent_shadow]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent),inset 0 0 var(--rp-surface-shadow) color-mix(in srgb,var(--rp-surface-accent) 75%,transparent),0 0 4px color-mix(in srgb,var(--rp-surface-accent) 55%,transparent)}
    :host([data-low-performance]) [data-surface-style]{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    :host([data-low-performance]) [data-surface-style=shadow]{box-shadow:none!important}
    :host([data-low-performance]) [data-surface-style=accent_shadow]{box-shadow:inset 0 0 0 var(--rp-surface-border) var(--rp-surface-accent)!important}
    /* Optional low-cost rendering: keep state colors and all functional controls. */
    :host([data-low-performance]) .fill{transition:none;will-change:auto}
    :host([data-low-performance]) .alarm-card,:host([data-low-performance]) .pulse,
    :host([data-low-performance]) .pulse ha-icon,:host([data-low-performance]) .mq,
    :host([data-low-performance]) .rsc-inline-menu{animation:none!important;transition:none!important}
    :host([data-low-performance]) .rsc-sub-arrow span{transition:none}
    :host([data-low-performance]) .rsc-inline-menu{box-shadow:none}
    :host([data-low-performance]) .mq{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;transform:none}
  
    ${DIALOG_SURFACE_CSS}
  `;

