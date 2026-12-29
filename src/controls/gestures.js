  /* ---------- Gesten ---------- */
  function bindGestures(el, h) {
    let holdTimer = null;
    let held = false;
    let clickTimer = null;
    const cancel = () => clearTimeout(holdTimer);
    el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      held = false;
      cancel();
      if (h.hold) {
        holdTimer = setTimeout(() => {
          held = true;
          h.hold();
        }, 500);
      }
    });
    el.addEventListener("pointerup", (e) => {
      e.stopPropagation();
      cancel();
      if (held) return;
      if (h.dbl) {
        if (clickTimer) {
          clearTimeout(clickTimer);
          clickTimer = null;
          h.dbl();
        } else {
          clickTimer = setTimeout(() => {
            clickTimer = null;
            h.tap && h.tap();
          }, 250);
        }
      } else if (h.tap) {
        h.tap();
      }
    });
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("pointerleave", cancel);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

