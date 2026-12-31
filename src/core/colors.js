  /* ---------- Farben ---------- */
  function hs2rgb(h, s) {
    s /= 100;
    const k = (n) => (n + h / 60) % 6;
    const f = (n) => 1 - s * Math.max(0, Math.min(k(n), 4 - k(n), 1));
    return [Math.round(255 * f(5)), Math.round(255 * f(3)), Math.round(255 * f(1))];
  }
  const LIGHT_CONTROLS={light_show_brightness:true,light_show_color:false,light_show_saturation:false,light_show_color_temperature:false};
  function lightControls(c) {
    const result={...LIGHT_CONTROLS};
    if(c.light_color_control===true)for(const k of Object.keys(result))if(k!=="light_show_brightness")result[k]=true;
    for(const k of Object.keys(result))if(typeof c[k]==="boolean")result[k]=c[k];
    return result;
  }
  function rgb2hs(rgb) {
    const [r,g,b]=rgb.map(v=>clamp(num(v,255),0,255)/255);
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    let h=0;
    if(d)h=max===r?60*((g-b)/d):max===g?60*((b-r)/d+2):60*((r-g)/d+4);
    return [Math.round((h+360)%360)%360,Math.round(max?100*d/max:0)];
  }
  function k2rgb(kelvin) {
    const t = clamp(kelvin, 1000, 40000) / 100;
    let r, g, b;
    if (t <= 66) {
      r = 255;
      g = 99.4708025861 * Math.log(t) - 161.1195681661;
    } else {
      r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
      g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    }
    if (t >= 66) b = 255;
    else if (t <= 19) b = 0;
    else b = 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    return [r, g, b].map((v) => Math.round(clamp(v, 0, 255)));
  }
  function lightRGB(st, fallback) {
    const a = st?.attributes || {};
    if (Array.isArray(a.rgb_color)) return a.rgb_color.slice(0, 3);
    if (Array.isArray(a.hs_color)) return hs2rgb(a.hs_color[0], a.hs_color[1]);
    if (a.color_temp_kelvin) return k2rgb(a.color_temp_kelvin);
    if (a.color_temp) return k2rgb(1000000 / a.color_temp);
    return fallback;
  }
  function cssColor(v) {
    if (!v) return "";
    if (/^(#|rgb|hsl|var\()/i.test(v)) return v;
    return `var(--${v}-color, ${v})`;
  }

