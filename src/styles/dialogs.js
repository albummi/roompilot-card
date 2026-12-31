  const DLG_CSS = `
    .rsc-ov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box}
    .rsc-p{background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);border-radius:var(--ha-card-border-radius,16px);
      width:min(440px,100%);max-height:calc(100% - 8px);overflow:auto;padding:14px;box-sizing:border-box;font-family:var(--paper-font-body1_-_font-family,inherit)}
    .rsc-h{display:flex;align-items:center;justify-content:space-between;font-size:18px;font-weight:600;margin-bottom:6px}
    .rsc-x{cursor:pointer;background:none;border:none;color:inherit;font-size:24px;line-height:1;padding:4px 10px}
    .rsc-r{display:flex;align-items:center;gap:10px;padding:9px 2px;border-top:1px solid var(--divider-color,#8883)}
    .rsc-r:first-of-type{border-top:none}
    .rsc-r ha-icon{flex:none}
    .rsc-group-arrow{display:grid;place-items:center;flex:0 0 32px;width:32px;min-height:36px;border:0;border-left:1px solid var(--divider-color,#8883);background:none;color:inherit;cursor:pointer;padding:0;touch-action:manipulation}
    .rsc-group-arrow svg{width:20px;height:20px;transition:transform .15s}
    .rsc-group-arrow[aria-expanded=true] svg{transform:rotate(180deg)}
    .rsc-group-children{margin:0 0 6px 6px;padding-left:9px;border-left:2px solid var(--divider-color,#8883);min-width:0}
    .rsc-group-children .rsc-dim{padding-left:4px}
    .rsc-low .rsc-group-arrow svg{transition:none}
    .rsc-n{flex:1;min-width:0;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .rsc-s{font-size:13px;color:var(--secondary-text-color,#777);white-space:nowrap}
    .rsc-b{cursor:pointer;border:1px solid var(--divider-color,#8886);background:none;color:inherit;border-radius:999px;padding:6px 12px;font-size:13px;min-height:34px}
    .rsc-b.on{background:var(--primary-color,#03a9f4);border-color:transparent;color:var(--text-primary-color,#fff)}
    .rsc-ok{background:var(--primary-color,#03a9f4);border-color:transparent;color:var(--text-primary-color,#fff)}
    .rsc-cv{display:flex;gap:4px}
    .rsc-cv .rsc-b{padding:4px 8px;min-width:36px}
    .rsc-cv ha-icon{--mdc-icon-size:18px;display:flex}
    .rsc-bar{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}
    .rsc-e{padding:12px 2px;color:var(--secondary-text-color,#777)}
    .rsc-vac-row{padding:6px 0 14px;border-bottom:1px solid var(--divider-color,#8883)}.rsc-vac-controls{display:flex;flex-wrap:wrap;gap:6px}.rsc-vac-controls button{display:flex;align-items:center;gap:5px;min-height:44px}.rsc-vac-controls ha-icon{--mdc-icon-size:18px}.rsc-vac-fan{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}.rsc-vac-fan select{min-height:42px;max-width:65%;color:inherit;background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#8886);border-radius:8px;padding:6px}
    .rsc-light-row{padding:4px 0;border-bottom:1px solid var(--divider-color,#8883)}
    .rsc-light-row .rsc-r{border:0}
    .rsc-light-all{position:sticky;top:-14px;background:var(--card-background-color,#fff);z-index:1}
    .rsc-dim{display:flex;align-items:center;gap:8px;font-size:12px;padding:2px 6px 10px 24px;color:var(--secondary-text-color,#777)}
    .rsc-dim input{flex:1;min-width:0;accent-color:var(--primary-color,#03a9f4);touch-action:none}
    .rsc-dim span:last-child{min-width:36px;text-align:right}
    .rsc-color{--rsc-hue:0;--rsc-sat:100%}
    .rsc-color .rsc-dim span:last-child{min-width:36px}
    .rsc-color input,.rsc-color-temp input{appearance:none;-webkit-appearance:none;height:28px;background:transparent;cursor:pointer;margin:0;touch-action:none}
    .rsc-color input::-webkit-slider-runnable-track,.rsc-color-temp input::-webkit-slider-runnable-track{height:12px;border-radius:999px;background:var(--rsc-track);border:1px solid #8885;box-sizing:border-box}
    .rsc-color input::-moz-range-track,.rsc-color-temp input::-moz-range-track{height:12px;border-radius:999px;background:var(--rsc-track);border:1px solid #8885;box-sizing:border-box}
    .rsc-color input::-webkit-slider-thumb,.rsc-color-temp input::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;border:3px solid white;border-radius:50%;background:var(--rsc-thumb,#eee);box-shadow:0 1px 4px #0008;margin-top:-7px}
    .rsc-color input::-moz-range-thumb,.rsc-color-temp input::-moz-range-thumb{width:18px;height:18px;border:3px solid white;border-radius:50%;background:var(--rsc-thumb,#eee);box-shadow:0 1px 4px #0008}
    .rsc-color input:focus-visible,.rsc-color-temp input:focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:2px;border-radius:8px}
    .rsc-color [data-light-color]{--rsc-track:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);--rsc-thumb:hsl(var(--rsc-hue),100%,50%)}
    .rsc-color [data-light-saturation]{--rsc-track:linear-gradient(to right,#fff,hsl(var(--rsc-hue),100%,50%));--rsc-thumb:hsl(var(--rsc-hue),var(--rsc-sat),calc(100% - var(--rsc-sat) / 2))}
    .rsc-color-temp input{--rsc-track:linear-gradient(to right,#ffac50,#fff1d6,#c6deff);--rsc-thumb:#fff1d6}
    .rsc-p:focus{outline:none}
    .rsc-ov.rsc-low .rsc-slide-label::after,.rsc-ov.rsc-low .rsc-wrong{animation:none!important}
    .rsc-ov.rsc-low .rsc-slide-fill,.rsc-ov.rsc-low .rsc-slide-grip,.rsc-ov.rsc-low .rsc-slide-label{transition:none}
    .rsc-slide{height:56px;position:relative;overflow:hidden;border-radius:999px;background:color-mix(in srgb,var(--primary-text-color,#777) 10%,transparent);touch-action:none;--slide-x:0px;--slide-progress:0;--slide-label:1}
    .rsc-slide-fill{position:absolute;inset:0;border-radius:999px;background:var(--primary-color,#03a9f4);opacity:.65;transform:scaleX(var(--slide-progress));transform-origin:left;transition:transform .22s}
    .rsc-slide-label{position:absolute;inset:0;display:grid;place-items:center;font-size:15px;font-weight:600;opacity:var(--slide-label);transition:opacity .22s;pointer-events:none}
    .rsc-slide-label::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 35%,#fff3 50%,transparent 65%);animation:rsc-slide-glow 3s ease-in-out infinite;pointer-events:none}
    @keyframes rsc-slide-glow{0%,30%{transform:translateX(-100%)}75%,100%{transform:translateX(100%)}}
    .rsc-slide-grip{position:absolute;left:4px;top:4px;display:grid;place-items:center;width:48px;height:48px;border:0;border-radius:50%;background:var(--primary-color,#03a9f4);color:var(--text-primary-color,#fff);transform:translateX(var(--slide-x));transition:transform .22s;touch-action:none;cursor:grab}
    .rsc-slide.dragging .rsc-slide-grip,.rsc-slide.dragging .rsc-slide-fill,.rsc-slide.dragging .rsc-slide-label{transition:none}
    .rsc-pin-label{text-align:center;font-size:15px;font-weight:600}
    .rsc-pin-dots{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin:12px 0 4px}
    .rsc-pin-dots span{width:12px;height:12px;border:2px solid currentColor;border-radius:50%;box-sizing:border-box}
    .rsc-pin-dots .filled{background:currentColor}
    .rsc-pin-error{height:22px;text-align:center;color:var(--error-color,#f44336);font-size:13px}
    .rsc-keypad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:290px;margin:auto}
    .rsc-keypad button{display:grid;place-items:center;height:50px;border:1px solid var(--divider-color,#8886);border-radius:16px;background:color-mix(in srgb,var(--primary-text-color,#888) 6%,transparent);color:inherit;font-size:22px;cursor:pointer}
    .rsc-keypad button:active{transform:scale(.96)}
    .rsc-wrong{animation:rsc-shake .35s ease}
    @keyframes rsc-shake{0%,100%{transform:translateX(0)}25%,75%{transform:translateX(-8px)}50%{transform:translateX(8px)}}
    @media(prefers-reduced-motion:reduce){.rsc-slide-label::after,.rsc-wrong{animation:none}}
  
    ${DIALOG_SURFACE_CSS}
  `;

