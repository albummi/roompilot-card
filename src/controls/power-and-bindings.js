    _confirmMode() {
      const mode = this._cfg.power_confirm_mode || (this._cfg.power_confirm ? "dialog" : "none");
      return mode === "code" && !/^\d+$/.test(String(this._cfg.power_confirm_code ?? "")) ? "dialog" : mode;
    }

    _bindPowerHold(el) {
      let pointer = null, frame = 0, start = 0;
      const duration = clamp(num(this._cfg.power_confirm_seconds, 3), 1, 30) * 1000;
      const reset = () => {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        pointer = null;
        el.style.setProperty("--hold-progress", "0%");
        el.classList.remove("rsc-holding");
      };
      this._cancelPowerHold = reset;
      const tick = now => {
        if (pointer === null) return;
        const progress = clamp((now - start) / duration, 0, 1);
        el.style.setProperty("--hold-progress", progress * 100 + "%");
        if (progress === 1) {
          reset();
          const action = this._actionFor("power", "tap");
          if (action) this._run({ ...action, confirmed: true }, "power");
        } else frame = requestAnimationFrame(tick);
      };
      el.addEventListener("pointerdown", e => {
        e.stopPropagation();
        if (pointer !== null || e.button !== 0) return;
        pointer = e.pointerId;
        try { el.setPointerCapture(pointer); } catch {}
        start = performance.now();
        el.classList.add("rsc-holding");
        frame = requestAnimationFrame(tick);
      });
      for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(event, e => {
        e.stopPropagation();
        if (pointer === e.pointerId) reset();
      });
      el.addEventListener("contextmenu", e => e.preventDefault());
    }

    _bind(el, id) {
      const c = this._cfg;
      if (id === "power" && this._confirmMode() === "hold") {
        this._bindPowerHold(el);
        return;
      }
      const dbl = c[`${id}_double_tap_action`]?.action;
      const hold = c[`${id}_hold_action`]?.action;
      bindGestures(el, {
        tap: () => this._run(this._actionFor(id, "tap"), id),
        dbl: (dbl ? dbl !== "none" : id === "light") ? () => this._run(this._actionFor(id, "double_tap"), id) : undefined,
        hold: hold && hold !== "none" ? () => this._run(this._actionFor(id, "hold"), id) : undefined,
      });
    }

