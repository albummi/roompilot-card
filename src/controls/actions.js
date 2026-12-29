    /* ---------- Aktionen ---------- */
    _actionFor(id, kind) {
      const a = this._cfg[`${id}_${kind}_action`];
      if (a && a.action) return a.action === "none" ? null : a;
      const ent = this._entOf(id);
      if (kind === "tap") {
        if (id === "power") return { action: "__power" };
        if (LISTS.includes(id)) return { action: "__dlg", kind: id };
        const group = ["bar", "icon"].includes(id) ? "light" : id==="nowplaying"?"media":id;
        if (GROUPABLE.includes(group) && (this._list(group).length > 1 || (group==="light" && this._list(group).length===1))) return { action: "__dlg", kind: group };
        if((ent&&groupMembers(this._hass?.states[ent]).length)||(group==="presence"&&this._list(group).some(id=>groupMembers(this._hass?.states[id]).length)))return {action:"__dlg",kind:group};
        return ent ? { action: "more-info", entity: ent } : null;
      }
      if (kind === "double_tap" && id === "light" && ent) return { action: "__light_toggle" };
      return null;
    }

    _run(a, id, entityOverride) {
      if (!a || a.action === "none") return;
      const h = this._hass;
      const ent = a.entity || a.entity_id || (entityOverride !== undefined ? entityOverride : this._entOf(id));
      switch (a.action) {
        case "__power": {
          const ids = this._powerIds();
          if (!ids.length) return;
          const any = ids.some(i => h.states[i]?.state === "on");
          const doIt = () => this._hass.callService("homeassistant", any ? "turn_off" : "turn_on", { entity_id: ids });
          const mode = this._confirmMode();
          if (a.confirmed || mode === "none") doIt();
          else if (mode !== "hold") this._openConfirm(any ? t("rt.confirm_off") : t("rt.confirm_on"), doIt, mode);
          break;
        }
        case "__light_toggle":
          this._toggleLights(this._list("light"));
          break;
        case "__dlg":
          this._openDlg(a.kind);
          break;
        case "more-info":
          if (ent) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: ent }, bubbles: true, composed: true }));
          break;
        case "navigate":
          if (a.navigation_path) {
            if (a.navigation_replace) history.replaceState(history.state?.root ? { root: true } : null, "", a.navigation_path);
            else history.pushState(null, "", a.navigation_path);
            window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !!a.navigation_replace } }));
          }
          break;
        case "toggle":
          if (ent) h.callService("homeassistant", "toggle", { entity_id: ent });
          break;
        case "perform-action":
        case "call-service": {
          const sv = String(a.perform_action || a.service || "").split(".");
          if (sv.length === 2) h.callService(sv[0], sv[1], a.data || a.service_data || {}, a.target);
          break;
        }
        case "url":
          if (a.url_path) window.open(a.url_path, "_blank");
          break;
        case "fire-dom-event":
          this.dispatchEvent(new CustomEvent("ll-custom", { detail: a, bubbles: true, composed: true }));
          break;
        default:
          break;
      }
    }

