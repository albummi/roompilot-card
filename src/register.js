  /* ---------- Registrierung ---------- */
  if (!customElements.get("roompilot-card")) customElements.define("roompilot-card", RoomPilotCard);
  if (!customElements.get("roompilot-card-editor")) customElements.define("roompilot-card-editor", RoomPilotCardEditor);
  // Alter Name aus Vorversionen: bestehende Dashboards mit "custom:room-strip-card" funktionieren weiter
  if (!customElements.get("room-strip-card")) customElements.define("room-strip-card", class extends RoomPilotCard {});

  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "roompilot-card",
    name: "RoomPilot",
    // Beschreibung im Karten-Auswahldialog in der Sprache von Home Assistant (Sprache wird beim Öffnen gelesen)
    get description() {
      const ha = document.querySelector("home-assistant");
      if (ha && ha.hass && ha.hass.language) setLang(ha.hass.language);
      return t("card.desc");
    },
    preview: false,
  });
  console.info(`%c ROOMPILOT %c v${VERSION} `, "color:#fff;background:#ff9800;font-weight:700", "color:#ff9800;background:#222");
})();
