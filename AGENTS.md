# AGENTS.md – RoomPilot (1.1.0 Entwicklung; veröffentlichte Basis 1.0.1)

Diese Datei beschreibt **alles**, was ein Entwickler oder KI-Agent wissen muss, um RoomPilot ohne Vorkenntnisse weiterzuentwickeln oder exakt neu zu bauen: Ziel, Anforderungen, getroffene Entscheidungen, Aufbau, Verhalten, Tests und offene Punkte. Sie ist die maßgebliche Quelle. Bei Widersprüchen zwischen Code und dieser Datei gilt: erst klären, dann beides angleichen.

---

## 1. Worum es geht

RoomPilot ist eine **Home-Assistant-Lovelace-Custom-Card** (`custom:roompilot-card`) für eine Raum-Übersicht: ein Streifen pro Raum, dessen Hintergrund sich wie ein Balken in der Farbe und Helligkeit des Raumlichts füllt, mit Icons für Sensoren, Fenster/Türen, Schlösser, Schalter, Rollos, Batterien, Offline-Geräte, Mediaplayer, Personen, Alarme und eigene Buttons.

- Eine einzige ausgelieferte JavaScript-Datei (`roompilot-card.js`), **keine Laufzeit-Abhängigkeiten**, Vanilla-JS mit Shadow-DOM (kein Lit). Die Quelle ist in geordnete Funktionsfragmente aufgeteilt, siehe Abschnitt 1.1.0.
- Komplett über den **GUI-Editor** einstellbar (kein YAML nötig).
- Ersetzt die frühere selbstgebaute `custom:button-card`-Raumkarte des Nutzers.
- Veröffentlichung: GitHub-Repo `albummi/roompilot-card`, installierbar über **HACS** (Kategorie *Dashboard*/plugin), MIT-Lizenz, Spendenlink PayPal.
- Frühere Namen: `room-strip-card` (Alias bleibt registriert, siehe 5.14). Der Nutzer heißt mit Nachnamen Klos, GitHub-Nutzer `albummi`.

### Inspiration (muss im Code-Kopf und README stehen)
navroom-card (smarthomebutbetter), status-card (xBourner), button-card (RomRider). Es wurde **kein Code kopiert**, nur Ideen (Bereichs-Erkennung, Lichtfarbe, Status-Dialoge, Templates).

### Arbeitsweise mit dem Nutzer
- Der Nutzer spricht Deutsch. Antworten auf Deutsch. Code-Kommentare deutsch, README/Doku englisch.
- **Liefere bei Funktionsänderungen immer die fertige `roompilot-card.js`** (gebaut) und nichts Unbestelltes. Zu jeder Funktionsänderung gehören Build, Regressionstests, Manual, README, CHANGELOG, Übersetzungen und aktuelle Marketing-Materialien; keine unabhängigen Nebenprojekte.
- Recherche-Ergebnisse (z. B. Produktvergleiche) bevorzugt der Nutzer als Tabelle.
- Nach Änderungen: bauen (`python tools/build.py`), Syntax prüfen (`node --check roompilot-card.js`), testen, dann die Datei übergeben. Ehrlich sagen, was nur im Mock getestet wurde und was nicht im echten Home Assistant.

---

## 2. Anforderungen (vom Nutzer gestellt, alle umgesetzt, sofern nicht unter "Offen")

### Neu in 1.0.0
- Vacuum: ein Sammelchip für ausgewählte Entitäten, automatisch/Include/Exclude oder manuell; Priorität error, cleaning, returning, paused, docked, idle; Akku/Fan als Text, nur aktiv = cleaning/returning/error. Einzelsteuerung für unterstützte Dienste.
- Untermenüs: max. fünf Einträge je Element, Button oder Alarm; eigener Pfeil, Live-Werte, exakter Aktivzustand optional, normale Aktion unverändert. `<element>_submenu`, `buttons[i].submenu`, `alarms[i].submenu`. Keine Verschachtelung. Responsives aufklappbares Inline-Menü unter der zugehörigen Rasterzeile, ohne Overlay; weitere Zeilen verschieben sich. Nur ein Menü je Karte, normaler Tipp unverändert. Normale Gruppenliste bleibt am Haupt-Tipp.
- Handbuch: vollständige Beschreibung jeder Funktion mit eigenständig verwendbaren YAML-Beispielen, responsiver Website mit Burger-Menü, Suchfeld im Inhaltsverzeichnis, aktiver Abschnittsmarkierung und Kopieren der Beispiele. Markdown ist die Quelle; HTML mit `python tools/build_docs.py` generieren.


### 2.1 Inhalt der Karte
1. **Balken**: füllt sich von links nach rechts mit der Helligkeit des Lichts (50 % Helligkeit = 50 % Breite), Farbe = Mittelwert der Farben eingeschalteter Lampen (`rgb_color`, sonst `hs_color`, sonst `color_temp_kelvin`/`color_temp`, sonst `accent_fallback`, Standard `255,183,77`). Helligkeit = Mittelwert vorhandener Helligkeitswerte eingeschalteter Lampen (ohne Werte 100 %, alle aus 0 %).
2. **Temperatur, Luftfeuchte, CO2** sichtbar und klickbar: Mittelwert gültiger ausgewählter Sensoren, bei mehreren oder einer aufklappbaren Gruppe Liste mit Einzelwerten, bei einem gewöhnlichen Sensor more-info. Temperatur und Luftfeuchte auch aus **`climate`**-Entitäten (Attribute `current_temperature`/`current_humidity`), damit more-info die Thermostat-Regelung zeigt.
3. **Fenster/Türen**: nur **ein Sammel-Icon** (offen/zu, mit Anzahl offener), keine Liste auf der Karte; Klick öffnet einen **Mini-Dialog** mit Liste, offene zuerst.
4. **Schlösser**: ein Sammel-Icon (alle verriegelt / alle entriegelt / einige), Dialog mit Verriegeln/Entriegeln-Buttons.
5. **Schalter** (Area automatisch oder definierte Liste): Icon, Dialog mit schaltbaren Schaltern (Vorbild status-card).
6. **Rollos**: Icon (alle zu / mind. eines offen), Dialog mit Auf/Stopp/Zu.
7. **Batterien**: nur sichtbar, wenn eine Batterie unter dem Limit (Standard 10 %) oder nicht verfügbar ist; Dialog nach Füllstand sortiert (0 bis 100 %), nicht verfügbare gekennzeichnet und zuerst.
8. **Offline-Geräte**: nur sichtbar, wenn ein Gerät der Area (oder der Liste) offline ist; Dialog nach zuletzt gesehen.
9. **Mediaplayer**: aus/idle Standardfarbe, spielt blau, pausiert eigenes Icon. Optional **Now Playing**-Zeile (siehe 5.9).
10. **Personen**: Anzahl aktiver Präsenzsensoren und `person.*` mit Zustand `home`.
11. **Ein/Aus-Button**: schaltet frei wählbare Entitäten gemeinsam, optional mit `power_confirm_mode`: none, dialog, slide, code, hold, **nur der runde Button schaltet**; ein Tipp auf den Text daneben öffnet eine Liste, was an/aus ist.
12. **Zusatz-Buttons** (max. 5): Icon, optionale Entität (Farbe folgt dem Zustand), frei wählbare Aktion; `_entOf` löst `btnN_entity` für more-info und toggle korrekt auf.
13. **Alarme** (max. 5): siehe 5.10.
14. Aktionen überall: Tippen, Doppeltippen, Halten. Standard: Tippen = more-info; Licht: Doppeltippen = schalten; Klick auf Karte/Balken und auf Raum-Icon frei einstellbar. Popups: more-info als Standard, `navigate` und `browser_mod` (`perform-action` mit `browser_mod.popup` oder `fire-dom-event`) möglich.
15. Doppeltippen-Verzögerung 250 ms, Halten ab 500 ms.

### 2.2 Layout
- Zeile 1 ist **immer**: Raum-Icon (links), Name, vom Nutzer gewählte Icons, Ein/Aus-Button (rechts), dazwischen leer. Alles andere beginnt standardmäßig in **Zeile 2**; im Bereich "Reihenfolge" kann pro Icon die Zeile gewählt werden (Auto, 1 bis 8). Die Icons in Zeile 1 sind **links, mittig oder rechts** ausrichtbar (`header_align`, Standard rechts).
- **Immer gleicher Abstand** zwischen den Icons auf jedem Display: feste Spaltenbreite (`column_width`, Standard 44 px) und fester Abstand (`gap`, Standard 6 px); die **Anzahl der Spalten folgt der Kartenbreite**. Schmale, hohe Karte: Icons wandern in weitere Zeilen. Wenn die letzte Spalte belegt ist (Ein/Aus rechts), füllen die Spalten die ganze Breite (Button bündig rechts, Abstände bleiben fest).
- `name_width: auto` (Standard) misst den Namen per Canvas und reserviert zuerst die nötigen Spalten; übrige Zeile-1-Icons wandern in Zeile 2. `fixed` reserviert `name_span` (Standard 3). Ein altes `name_span` ohne Modus gilt als fixed. Now Playing und Ausrichtungen bleiben erhalten.
- Leere Zeilen werden entfernt. Elemente, die nicht sichtbar sind, belegen keinen Platz.
- Reihenfolge per Ziehen (ha-sortable) oder Pfeil-Buttons, Eintrag je Icon: Zeile. Gilt auch für Alarme und Zusatz-Buttons.
- Innenabstand mindestens 4 px (sonst schneiden die runden Ecken Icons an).

### 2.3 Darstellung pro Element
- `display`: **Nur Icon**, **Icon und Text**, **Nur Text**, **Nur Text ohne Hintergrund**, **Icon und Text ohne Hintergrund** (ohne Hintergrund = Text direkt auf der Karte, wie der Raumname).
- Textinhalt (`text_mode`): Wert/Status, Name der Entität, Zustand einer anderen Entität, manueller Text, Anzahl (aktiv von gesamt "2/3 an", Anzahl aktiv "2 an", Anzahl inaktiv "1 aus"; Wörter je Element aus den Sprachdateien).
- Sichtbarkeit (`visibility`): immer, nur wenn aktiv, ausblenden. "Aktiv" heißt: Fenster offen, Schloss entriegelt, Schalter an, Rollo offen, Batterie schwach, Gerät offline, Person anwesend, Licht an, Mediaplayer nicht aus/idle.
- Schwellwerte pro Element gibt es **nicht mehr**. Farben laufen über Alarme. Nur die eingebaute CO2-Färbung (gelb ab 1000, rot ab 1500 ppm) bleibt.

### 2.4 Entitäten-Auswahl (je Elementgruppe)
- **Automatisch** (Standard): Entitäten aus der Area + Feld **Include** (zusätzliche Entitäten) − Feld **Exclude** (Entitäten aus der Area, die nicht angezeigt werden sollen).
- **Manuell**: nur die angegebene Entitätenliste (eine Entität nur bei media). Der Editor zeigt in Automatisch die Felder Include/Exclude, in Manuell nur die Entitätenliste.
- Ältere Konfigurationen ohne `_source`, aber mit `_entity(ies)`, gelten als Manuell. `light_entity`, `temp_entity`, `humidity_entity`, `co2_entity` werden weiterhin gelesen und im Editor in `*_entities` migriert. Automatisch: Licht bevorzugt eine native Gruppenentität, ansonsten alle Bereichslampen, Sensoren bevorzugter Bereichssensor + Include − Exclude, Power automatisch alle Lichtkandidaten.

### 2.5 Editor
- Alles per GUI. Aktuelle Reihenfolge: Allgemein (Raum, Name, Icon, Kartenaktionen, Dialog-Timeout), Live-Designvorschau, Aussehen (Karte, Standard-Buttons, Maße/Abstände, Lichtbalken, Performance), Elemente (Raumklima und Geräteüberwachung als Untergruppen), Zusatz-Buttons, Alarme, Reihenfolge und Zeilen, Spenden-Block.
- Pro Element: Entitäten-Auswahl, Anzeige (Sichtbarkeit), **Aktionen** (vor Aussehen), **Aussehen** (Darstellung, Text, Breite).
- **Felder sind mit dem Standardwert vorausgefüllt**, Standardwerte werden **nicht** in die Konfiguration geschrieben. Textfelder erscheinen nur, wenn Text gewählt ist; "Entität für den Text" nur bei "Zustand einer anderen Entität", "Manueller Text" nur bei manuell.
- `name_span` nur bei `name_width: fixed`; `power_confirm_code` nur bei `code`, `power_confirm_seconds` nur bei `hold` (1–30, Standard 3). `power_confirm: true` wird zu dialog. PIN nur gegen versehentliches Tippen, Klartext in Konfiguration; ungültig/leer → Dialog.
- Zusatz-Buttons und Alarme: aufklappbare Listen, anfangs leer, "Hinzufügen" bis max. 5, jeweils löschbar.
- Alarm-Attribut: Auswahl der Attribute der gewählten Entität (Selektor `attribute`).
- Panels haben Icons.
- Spendenlink unten im Editor.

### 2.6 Dialoge
- Eigener Mini-Dialog (an `document.body` gehängt), automatisch schließen nach `dialog_timeout` Sekunden (jede Bedienung startet den Timer neu).
- Muss auf kleinen Displays (480x480) sichtbar bleiben: nach dem Öffnen werden Klicks 450 ms ignoriert (das auslösende Click-Ereignis darf ihn nicht sofort schließen); beim Entfernen der Karte aus dem DOM wird der Dialog erst nach 3 s geschlossen (HA baut Ansichten gelegentlich um).

### 2.7 Sprachen
- Texte im Editor **und** in den Popups kommen ausschließlich aus Sprachdateien: **de, en, es, it** (`translations/*.json`, eine Datei je Sprache, flache Schlüssel, identische Schlüsselmenge). Sprache = `hass.language` (erste zwei Buchstaben), Rückfall Englisch, Rückfall auf den Schlüsselnamen.
- Im Code darf **kein** sichtbarer Text hartkodiert sein (außer Icon-Namen und Entity-IDs). Prüfskript: siehe 8.

### 2.8 Veröffentlichung und Material
Gewünscht (Auftrag des Nutzers) und Stand:

| Material | Stand |
|---|---|
| `roompilot-card.js` (gebaut), `src/`, `translations/`, `tools/` | fertig |
| README (englisch), CHANGELOG, LICENSE, CONTRIBUTING, `.github/` (FUNDING, Workflows, Issue-Vorlagen), `hacs.json` | vorhanden |
| Screenshots (englisch): Karte, Dialoge, Editor-Nachbau, 2 Marketing-Bilder (1200×630) in `docs/screenshots/` | vorhanden (aus der Test-Umgebung, siehe 2.9) |
| `AGENTS.md` (diese Datei) | aktuell |
| `AGENTS-MiniView.md` (Spezifikation der Mini-Card) | **noch zu erstellen** |
| Doku-Website `docs/index.html` (ausführlich, mit Screenshots und Spenden-Button, GitHub Pages aus `/docs`) | aus `docs/manual.md` gebaut (`tools/build_docs.py`) |
| Facebook-Beiträge (Deutsch und Englisch, mit Marketing-Bildern) | Entwürfe in `docs/marketing/`, Bilder mit `tools/marketing_campaign.py` |
| Repo-Beschreibung (Kurztext für GitHub/HACS) | **noch zu schreiben** |

- PayPal-Spendenlink: `https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4` (README, Doku-Website, `.github/FUNDING.yml`, Editor unten).
- Die Doku muss am Ende **alle** Funktionen beschreiben (Abschnitt 2 dieser Datei ist die vollständige Liste).

### 2.9 Offen / geplant
- **Mini-Card** (`roompilot-mini-card`), eigene Spezifikation folgt in `AGENTS-MiniView.md`.
- Vacuum (#5) und Untermenüs (#6) sind Bestandteil von 1.0.0. Branch basiert auf 0.9.0. Echte Gerätetests bleiben offen.
- Echte Screenshots aus einem laufenden Home Assistant. Die vorhandenen stammen aus der Test-Umgebung (`tools/harness.html`), die Editor-Bilder sind eine vereinfachte Darstellung von `ha-form`.
- Im echten Home Assistant prüfen: Drag-and-drop in "Reihenfolge" (`ha-sortable`), Nachladen der Attribut-Auswahl nach Entitätswechsel, mindestens benötigte Home-Assistant-Version, Verhalten auf dem Sonoff NSPanel Pro (Gen 2).
- Optional (empfohlen für Wanddisplays): einstellbare Doppeltipp-Zeit (siehe 8, Licht-Element wartet 250 ms).

---

## 3. Repository

```
roompilot-card/
├── roompilot-card.js            GEBAUTE Datei (HACS lädt diese). Nie von Hand ändern.
├── src/{core,runtime,controls,alarms,editor,styles}/  Quellfragmente; manifest.json bestimmt Reihenfolge
├── src/register.js            Registrierung; i18n-Platzhalter in core/i18n.js
├── translations/{en,de,es,it}.json   eine Datei je Sprache (identische Schlüssel in allen Sprachen)
├── hacs.json                    {"name":"RoomPilot","render_readme":true,"filename":"roompilot-card.js"}
├── README.md  AGENTS.md  CHANGELOG.md  CONTRIBUTING.md  LICENSE  .gitignore
├── .github/FUNDING.yml  .github/workflows/{validate,release}.yml  .github/ISSUE_TEMPLATE/*
├── docs/screenshots/*.png       Screenshots (englisch); docs/manual.md, docs/index.html, issues/, releases/, marketing/
└── tools/build.py  run.py  bench.py  perf_frames.py  harness.html  mdi-icons.js  README.md
```

- **Build**: `python tools/build.py` fügt die Fragmente in Manifest-Reihenfolge zusammen und ersetzt `/*__I18N__*/ {}` durch alle Sprachdateien (kompaktes JSON) und schreibt `roompilot-card.js`. Bricht ab, wenn eine Sprachdatei andere Schlüssel hat als `en.json`.
- **CI** (`validate.yml`): HACS-Aktion, Build, `node --check`, `git diff --exit-code roompilot-card.js` (die gebaute Datei muss eingecheckt und aktuell sein). `release.yml`: bei veröffentlichtem stabilen Release mit Tag `v*` die gebaute `roompilot-card.js` als Asset anhängen. Kein Release ohne Nutzerfreigabe.
- **HACS-Anforderungen**: Datei `roompilot-card.js` im Repo-Root, Repo-Name `roompilot-card`, `hacs.json` im Root, README, Repo-Beschreibung und Topics (`home-assistant`, `hacs`, `lovelace`, `lovelace-card`), Releases/Tags.
- Test-Dateien (`tools/`) gehören ins Repo. Die Python-Skripte brauchen `pip install playwright && playwright install chromium`.

---

## 4. Technischer Überblick

Eine IIFE `(() => { ... })()` mit: Konstanten/Hilfsfunktionen, i18n, CSS, `RoomPilotCard` (HTMLElement), `RoomPilotCardEditor` (HTMLElement), Registrierung.

### 4.1 Konstanten (Auszug)
- `ELS`/`IDS`: `icon, name, power, light, temp, humidity, co2, openings, locks, switches, covers, batteries, offline, media, nowplaying, presence, btn1..5, alarm1..5, alarmtext`.
- `FLOW`: Reihenfolge unter der Kopfzeile: `nowplaying, light, temp, humidity, co2, openings, locks, switches, covers, batteries, offline, media, presence, btn1..5, alarm1..5`.
- `GROUPABLE = [light,temp,humidity,co2]`, `SINGLE = [media]` (eine Entität), `LISTS = [openings,locks,switches,covers,batteries,offline]`, `WORDS` (Elemente mit Anzahl-Wörtern).
- Standards: `DEFMODE` (Elemente mit Standard-Text "value": light, temp, humidity, co2, openings, locks, presence), `DEFVIS` (batteries, offline = `active`), `DEFTHR` (co2 1000/1500), `SORT_DEFAULT` (openings/locks `state`, switches/covers `manual`).
- Farben als CSS-Variablen mit Rückfall (`--error-color`, `--warning-color`, `--success-color`, `--info-color`, `--secondary-text-color`).

### 4.2 Konfigurations-Normalisierung
Listen `buttons:` und `alarms:` aus dem Editor werden in `_normalize()` zu **flachen Schlüsseln** (`btn1_icon`, `alarm1_entity`, ...). Der restliche Code liest nur flache Schlüssel. Alte flache Schreibweise funktioniert weiter.

### 4.3 Datenfluss
`set hass(h)`:
1. `setLang(h.language)`.
2. `_discover()`: Entitäten der Area bestimmen. Ergebnis wird je `hass.entities`-Referenz in einer `WeakMap` (`areaIds`) geteilt (einmal pro Registry-Stand, nicht je Karte). Gibt `true` zurück, wenn neu berechnet.
3. Wenn neu: `_buildWatch()` (Liste aller relevanten Entity-IDs: Auswahl, Text-Entitäten, Alarm-Entitäten, im Alarmtext genannte Entitäten, Geräte-Entitäten für Offline).
4. **Frühausstieg**: nur wenn sich ein State-Objekt einer beobachteten Entität gegenüber `_prev` geändert hat (Referenzvergleich), oder `_force` gesetzt ist, geht es weiter.
5. `_update()` schreibt die DOM-Werte, `_layout()` platziert, `_marquee()` (rAF), ggf. `_renderDlg()`.

`setConfig()` baut den Shadow-DOM neu (`_build`), setzt `_force`, `_watch=null`, `_discKey=null`, leert `_cc` (Kandidaten-Cache).

### 4.4 Entitäten-Auswahl (`_cands`)
`_cands(id)`, gecacht in `this._cc`:
- `source = cfg[id_source] || (eigene Entitäten vorhanden ? "manual" : "auto")`.
- manual: `ownEntities` liest plural, mit Rückfall auf alte singular-Schlüssel; media bleibt singular.
- auto: Basis = `_disc[id]` minus Exclude; Licht bevorzugt eine Gruppenentität (`entity_id`-Liste), sonst alle Bereichslampen; Sensoren bevorzugter Bereichssensor; Power = alle Lichtkandidaten. Include ergänzt, Exclude entfernt. Media bevorzugt Include. `_ent(id)` = erstes Element, `_list(id)` = alle. `_buildWatch` beobachtet alle Kandidaten der Gruppen.
- Offline hat Sonderlogik in `_collect("offline")`: auto = Geräte der Area, bei denen **alle** Entitäten `unavailable` sind (Gerät ausgeschlossen, wenn eine seiner Entitäten in `exclude` steht) plus `include`-Entitäten, die `unavailable` sind; manual = nur `offline_entities`.
- Entdeckung (`_discover`): Light bevorzugt Gruppen (meiste `entity_id`-Attribute). temp: Sensor `device_class temperature`, sonst `climate` mit `current_temperature`. humidity analog. co2: `carbon_dioxide`. openings: `binary_sensor` mit `door|window|opening|garage_door`. locks, switches (Domain `switch`), covers, media_player. batteries: `device_class battery` (sensor und binary_sensor, auch Diagnose-Entitäten). presence: `binary_sensor` `occupancy|presence`. Entitäten mit `hidden` werden ignoriert; Diagnose-Entitäten (`entity_category`) nur für Batterien/Offline-Geräte.

### 4.5 Darstellung eines Elements (`_set(id, icon, value, color, n, info)`)
- Icon nur setzen, wenn geändert; Text über `_text(id, value, info)`; Farbe als `--c` nur bei Änderung.
- `disp = cfg[id_display] || (DEFMODE[id] ? "icon_text" : "icon")`.
  - `icon`: kein Text. `icon_text`: beides mit Hintergrund. `text`: Klasse `textonly` (Icon versteckt, Hintergrund bleibt). `text_plain`: `textonly` + `plain` (kein Hintergrund). `icon_text_plain`: `plain`, Icon sichtbar.
- Text-Modi siehe 2.3; Anzahl-Modi brauchen `info = {active,total}`.
- `_vis(id)`/`_show(id, present, active)`: `visibility` oder altes `_hide`; Standard `DEFVIS[id] || "always"`.

### 4.6 Raster-Layout (`_layout`, `_spec`, `_calcCols`)
- Breite kommt aus einem **ResizeObserver** (`this._w`, kein `clientWidth` bei jedem Update, das war der größte Performance-Gewinn). `_calcCols`: `floor((w - 2*pad + gap) / (colw + gap))`, begrenzt durch `columns` (max, 0 = 24). `column_width: 0` = alte gleichmäßige Aufteilung (`columns`, Standard 6, max. 12).
- Cache-Schlüssel: Spaltenzahl + sichtbare IDs + ob Text vorhanden + Raumname und bei auto die beobachtete Breite; nur bei Änderung wird neu platziert. `_nameColumns` misst den Namen mit Canvas (Schrift gecacht), keine wiederholten Layout-Lesezugriffe.
- Platzierung auf einem Belegungsraster (`occ`, Set aus "Zeile,Spalte"). `slot(r0, span, rowspan)` sucht ab Zeile `r0` den ersten freien Platz.
- `_spec(id, hasText)`: Breite = `<id>_span`, sonst 2 wenn Text, sonst 1; `nowplaying`/`alarmtext` = alle Spalten; Alarm mit `show: icon_big` = 2x2 Zellen (`rs=2`, Klasse `big`).
- **Kopfzeile**: Icon (Spalte 1), Ein/Aus (letzte Spalten, Breite `_spec`), Name ab Spalte 2 bis vor Ein/Aus. Elemente mit `layout_rows[id] == 1` (nur `rs==1`) werden dazwischen gesetzt: zuerst Name (`auto`: gemessene Breite, `fixed`: `name_span`, Standard 3), dann passende Icons greedy; Icons behalten ihre Spanne. Ausrichtung der Icons: `header_align` (links direkt hinter dem Namen, mittig, rechts vor Ein/Aus). `nowplaying` in Zeile 1 füllt den Rest. Was nicht passt, wandert in den normalen Fluss.
- `alarmtext` immer in Zeile 2 über die volle Breite.
- Rest: erst Elemente mit fester Zeile (`>= 2`), dann der Reihe nach ab Zeile 2 (`layout_order`, sonst `FLOW`).
- Leere Zeilen werden verdichtet (`rm`-Abbildung). Spalten werden auf `usedC` gekürzt. Grid-Template: ist die letzte Spalte belegt: `repeat(n, minmax(0,1fr))` (füllt die Breite), sonst `minmax(0, colw px)` mit `justify-content: grid_align`.

### 4.7 CSS-Kniffe
- Zellen füllen ihre Rasterfläche (`align/justify-items: stretch`), Höhe `--rowh` (Standard 32 px). Jede Zelle hat `contain: layout` (eigene Layout-Grenze: ein neuer Text berechnet nicht das ganze Raster neu).
- **Balken** (`.fill`): immer 100 % breit, Füllstand über `transform: scaleX(helligkeit/100)` mit `transform-origin: 0 50%`, `will-change: transform`, Übergang `.3s`; die Farbe über `background-color`. Grund: Breite zu animieren löst bei jeder Helligkeitsänderung ein Layout aus (Messung: ca. 190 → 30 Layouts bei 30 Updates).
- Ein/Aus-Zelle: Text links, runder Button (`.pbtn`) rechts; nur diese zwei Kinder haben `pointer-events:auto`.
- `color-mix` mit `@supports`-Rückfall; `.plain` ohne Hintergrund; Laufschrift `.mq` (`@keyframes rsc-marq`, Weg `--d`, Dauer `--dur`, nur wenn der Text breiter ist als die Zelle, Neumessung nur bei Text-/Breitenänderung).
- Alarm-Puls und Laufschrift animieren nur `opacity`/`transform` (läuft im Grafikchip, kostet kaum CPU).

### 4.8 Aktionen (`_actionFor`, `_run`)
Standard-Tippen: Ein/Aus → `__power`; Listen-Elemente sowie Gruppen mit mehr als einer Entität → Dialog (Licht auch über Balken/Raum-Icon); alles andere → more-info der Elementenentität. Licht-Doppeltippen → `__light_toggle` mit `light.turn_on/off` für die Liste. Explizites `none` deaktiviert die Doppeltipp-Wartezeit. Unterstützt: `more-info` (Event `hass-more-info`), `navigate` (`history.pushState` + Event `location-changed`), `toggle`, `perform-action`/`call-service` (`hass.callService`), `url`, `fire-dom-event` (Event `ll-custom`, für browser_mod), `none`. Gesten: eigene `bindGestures` (pointerdown/up, Halten-Timer, Doppeltippen-Timer); Kinder rufen `stopPropagation`, damit der Balken (Klick auf die Karte) nicht zusätzlich auslöst.

`_confirmMode` liest neue Moduswahl und alte Boolean-Option. `_bindSlide` nutzt Pointer Capture und animierte Rückkehr unter 90 %. `_pinKey` verarbeitet Ziffern, Löschen, Escape, automatische Prüfung; DOM bleibt beim Eingeben bestehen. `_bindPowerHold` nutzt Pointer Capture und rAF für den Kegelring; bei Loslassen/Abbruch wird zurückgesetzt. Nur der runde Button wird bestätigt, der Text öffnet die Liste. Dialogtext und PIN-Fehler sind übersetzt; PIN ist kein Sicherheitsmerkmal.

### 4.9 Now Playing
`media_nowplaying` aktiviert die Zeile. Text: `Label: App - Interpret - Titel` aus `app_name`, `media_artist`, `media_title || media_series_title`; leere Teile entfallen. Bei Apple TV/Netflix ohne Titel bleibt "Label: Netflix". Label: `media_nowplaying_label` oder Sprachschlüssel `rt.nowplaying_label`; **pausiert**: Label `rt.paused` und Pause-Icon (grau); spielt: Play-Icon blau; sonst Umriss-Icon. Nicht sichtbar bei `off|standby|unavailable|unknown` oder ohne Text; dann rücken die Icons nach oben. In der Reihenfolge-Liste steht "Now Playing" immer zur Verfügung (auch in Zeile 1).

### 4.10 Alarme
`alarmN_trigger`: `below`/`above` (mit `value`), `outside` (`from`,`to`, "nicht zwischen"), `true` (Standard: `on,true,open,home,playing,unlocked,detected,active`), `false` (`off,false,closed,not_home,locked,clear,idle,inactive`). Wert = Zustand oder `attribute`; `volume_level` wird in Prozent umgerechnet. `show`: `icon` (Zelle), `icon_big` (2x2), `card` (Karte flackert/leuchtet in der Alarmfarbe, `.alarm-card`), `card_icon`, `card_text`, `card_text_icon`, `text`, `text_icon`. Text-Varianten zeigen die Zeile `alarmtext` (Zeile 2); bei `*_icon` steht das Alarm-Icon **vor dem Text in dieser Zeile**. `effect`: `pulse` (Standard) oder `static`. Text-Platzhalter: `{value}`, `{limit}`, `{name}`, `{entity.id}` (formatierter Zustand), `{entity.id|attribut}`. Ohne eigenen Text: "Name: Wert".

### 4.11 Dialoge (`_collect`, `_sortItems`, `_row`, `_renderDlg`)
`_collect(kind)` liefert `{items, active, total}` für `light, temp, humidity, co2, openings, locks, switches, covers, batteries, offline, power`; Items haben `id, name, active, icon, color, changed, level, unavail, position, door`. Sortierung: `<kind>_sort` (manual/alpha/state/recent), Batterien nach Füllstand (unavailable = -1), Offline nach Zeit. Batterie-Limit strikt `<`. Dialoge werden bei relevanten Zustandsänderungen neu gerendert, aber nur wenn sich das HTML geändert hat (`_dlgHtml`); die Stilvorlage wird einmal angehängt und die Scrollposition bleibt erhalten; Events per Delegation (`data-more`, `data-lock`, `data-toggle`, `data-cover`, `data-ok`, `data-cancel`). Text wird immer mit `esc()` ausgegeben. Lichtdialog: Alle Lampen oben, Einzelzeilen darunter; `data-light-level` sendet beim `change` `light.turn_on` mit `brightness_pct`, `data-light-toggle` schaltet die jeweilige Liste. `_draggingLight` verhindert DOM-Neuaufbau beim Ziehen. Nur dimmbare Lampen haben Einzelregler. Sensorliste zeigt die Einzelwerte; `_sensorValue` schließt ungültige Werte aus und `_update` mittelt kompatible Einheiten.

### 4.12 Internationalisierung
`I18N` (Platzhalter `/*__I18N__*/ {}`), `LANG`, `setLang()`, `t(key, vars)` mit `{var}`-Ersetzung. Schlüsselgruppen: `el.*` (Elementnamen), `sec.*` (Abschnitte), `f.*` (Allgemeine Felder), `s.*` (Feld-Endungen wie `display`, `span`, `tap_action`, `source`, `include`, `exclude`), `b.*` (Button-Felder), `a.*` (Alarm-Felder), `h.*` (Hilfetexte), `vis.*`, `disp.*`, `mode.*`, `sort.*`, `trig.*`, `effect.*`, `show.*`, `align.*`, `src.*`, `row.*`, `ed.*` (Editor-UI), `rt.*` (Laufzeit), `ago.*`, `dlg.*`, `word.<el>.on|off`, `order.*`, `card.desc`. Beschriftung eines Editor-Feldes: `labelFor(name, kind)` sucht `a.<name>` (Alarm), `b.<name>` (Button), `f.<name>`, dann `s.<suffix>` nach Abzug des Elementpräfix (`light_display` → `display`).

### 4.13 Editor
- `RoomPilotCardEditor` baut einmal: Hauptformular (`ha-form`, Schema `mainSchema`), Panels für Buttons/Alarme/Reihenfolge (`ha-expansion-panel` mit Header-Slot), Design-Formular, Spenden-Link. Sprachwechsel baut neu.
- Jedes Formular schreibt **nur seine Schemafelder** in die Konfiguration (`applyKeys`, `schemaKeys`), entfernt leere Werte und **Standardwerte** (Vergleich mit `defaults`). Anzeige-Daten = `defaults` + abgeleitete Werte (`overlay`, z. B. altes `_entities` ⇒ `_source: manual`) + Konfiguration.
- Bedingte Felder: Schema wird neu gesetzt, wenn sich eine **Signatur** ändert (`mainSig`, `buttonSig`, `alarmSig`: display/text_mode/source/trigger/show/entity/name_width/power_confirm_mode ...).
- Listen (`buttons`, `alarms`) als Arrays von Objekten; Löschen verschiebt Verweise in `layout_order`/`layout_rows` (`_remapLayout`).
- Reihenfolge-Panel: `layout_order` (volle Reihenfolge, wird gelöscht, wenn sie der Standard-Reihenfolge entspricht), `layout_rows` (nur Werte >= 1). Nur Alarme mit Icon-Zelle (`icon`, `icon_big`, `card_icon`) tauchen auf.
- Verwendete Selektoren: `area, entity, icon, text, number, boolean, select (dropdown), ui_action, ui_color, attribute`; Strukturtypen `expandable` und `grid`.

### 4.14 Registrierung
`roompilot-card`, `roompilot-card-editor`; zusätzlich Alias `room-strip-card` (Unterklasse), damit alte Dashboards weiterlaufen. `window.customCards.push({type:"roompilot-card", name:"RoomPilot", get description(){...}})`: die Beschreibung im Karten-Auswahldialog wird beim Öffnen in der Sprache von Home Assistant gelesen (`home-assistant.hass.language`). `getConfigElement`, `getStubConfig`, `getCardSize` (3), `getGridOptions` ({columns:12, rows:"auto", min_columns:3}), `getLayoutOptions` (ältere Sections-API).

---

## 5. Standardwerte (Kurzreferenz)

| Bereich | Standard |
|---|---|
| Spaltenbreite / Abstand / Innenabstand / Zeilenhöhe | 44 px / 6 px / 10 px (min. 4) / 32 px |
| Balken-Deckkraft / Icongröße / Namensgröße | 0.35 / 22 px / 15 px |
| `header_align` / `name_width` / `name_span` / `dialog_timeout` | right / auto / 3 (fixed) / 0 |
| `power_confirm_mode` / `power_confirm_seconds` | none / 3 |
| `<el>_source` | auto |
| `<el>_visibility` | always (batteries, offline: active) |
| `<el>_display` | icon (light, temp, humidity, co2, openings, locks, presence: icon_text) |
| `<el>_text_mode` | value |
| `batteries_limit` | 10 |
| Alarm: trigger / effect / show | true / pulse / icon |

---

## 6. Tests und Werkzeuge

- `tools/harness.html`: Test-Seite mit nachgebautem Home Assistant (`ha-card`, `ha-icon`, `ha-form`, `ha-expansion-panel` stark vereinfacht, Mock-`hass`). Aufruf `?scene=<name>&theme=dark|light&lang=en|de|es|it`. Szenen: `hero`, `off`, `responsive`, `header`, `nowplaying`, `alarms`, `plain`, `dlg-*`, `flow`, `editor-*`, `marketing`.
- `tools/test.py`: **Sammel-Testskript** (Build aktuell, Sprachdateien, Editor-Beschriftungen in 4 Sprachen, Layout/Zeile 1, Entitäten-Auswahl, Alarme, Now Playing, Dialoge, Darstellungsstile, Performance-Schutz). Beendet mit Fehlercode bei Fehlschlag. **Vor jeder Auslieferung ausführen.**
- `tools/run.py`: erzeugt alle Screenshots (englisch) nach `docs/screenshots/` (Karte, Dialoge, Editor-Nachbau, eine Linkvorschau 1200×630). `tools/marketing.py` erzeugt lokalisierte Schlossdialoge; `tools/manual_features.py` erzeugt Einzelfunktionsbilder; `tools/marketing_campaign.py` erzeugt ausschließlich die aktuelle zweisprachige Facebook-Kampagne (1440×1800, 4:5); `tools/build_docs.py` baut die Handbuch-Website. Übersicht: `docs/screenshots/README.md`.
- `tools/perf_frames.py`: misst Skript-/Layout-/Style-Zeit beim Dimmen, optional mit gedrosselter CPU (`python tools/perf_frames.py 6 6`).
- `tools/bench.py`: Performance (Erstaufbau, fremde Entität, Licht, Layout-Wechsel, Größenänderung; zählt erzwungene Layout-Lesezugriffe).
- Funktionstests wurden als Playwright-Skripte gefahren (Layout-Zeilen, Alarm-Trigger, Entitäten-Auswahl inkl. Altkonfiguration, Dialog-Timer, Klick-Schutz, Editor-Ereignisse). Wiederholen nach Änderungen.
- Sprach-Prüfung: (1) Schlüsselgleichheit durch `build.py`; (2) alle verwendeten Schlüssel existieren; (3) alle Editor-Felder liefern eine Beschriftung (kein Rohname) in allen vier Sprachen (Editor mit Voll-Konfiguration instanziieren, `computeLabel` jedes Schemafelds prüfen); (4) im Quellcode keine hartkodierten UI-Texte.
- Messwerte (20 Karten, 2025 Entitäten, Test-Rechner): Licht-Update 44 µs je Karte (vorher 912), Layout-Wechsel 103 µs (vorher 1608), 0 erzwungene Layout-Lesezugriffe pro Update.

---

## 7. Entscheidungen und Begründungen

| Entscheidung | Grund |
|---|---|
| Eigene Karte statt Fork von navroom-card | Listen, Aktionen pro Element, 5 freie Slots, andere Editor-Architektur; Code des Originals nie gesehen |
| Vanilla JS statt Lit | keine Abhängigkeiten, eine Datei |
| `ha-form` mit Schema für den Editor | liefert Entity-/Icon-/Area-Picker und Aktionsauswahl nativ |
| Feste Spaltenbreite, dynamische Spaltenzahl | immer gleicher Abstand auf jedem Display |
| Breite per ResizeObserver zwischenspeichern | `clientWidth` bei jedem Update erzwang ein Reflow (900 µs je Update) |
| Entitäten-Registry pro Area einmal indexieren (`WeakMap`) | viele Karten teilen sich denselben Index |
| Standardwerte im Editor anzeigen, aber nicht speichern | übersichtliche YAML, Hinweistexte "Standard: ..." entfallen |
| Listen als `buttons:`/`alarms:` Arrays | max. 5 je Art, einfache Add/Delete-Logik, flache Schlüssel zur Laufzeit |
| Schwellwerte aus den Elementen entfernt | Alarme decken das ab (Trigger, Farbe, Anzeige) |
| Ein/Aus: nur Button schaltet, Text öffnet Liste | versehentliches Schalten vermeiden |
| Mini-View als eigene Card | anderes Layout und anderer Editor; gleiche Datei/Repo, gemeinsame Logik |
| Sprachdateien einzeln im Repo, beim Build eingebettet | Muttersprachler bearbeiten JSON; HACS liefert nur eine Datei aus |

---

## 8. Bekannte Einschränkungen / nicht geprüft

- 0.9.0: Lampengruppen-Farbwahl nur über natives more-info der einzelnen Lampe, keine native Gruppe durch die Karte; PIN nur Tipp-Schutz. Sensoren mitteln kompatible numerische Werte. Echte HACS-Installation nach Release prüfen.
- Alles wurde im Mock (Chromium ohne Oberfläche) und per Syntaxprüfung getestet, **nicht** im echten Home Assistant. Besonders prüfen: Editor-Darstellung, `ha-sortable`, Attribut-Auswahl, Nachladen nach Entitätswechsel.
- Mindestversion von Home Assistant nicht verifiziert (aktuelle Version, 2024 oder neuer, empfohlen).
- Offline-Erkennung nutzt `unavailable` (nicht `unknown`); "zuletzt gesehen" = letzter Zustandswechsel.
- Batterie-Grenze strikt kleiner als das Limit; Alarm "outside" braucht `from` und `to`.
- Die Dialoge schalten einzelne Entitäten ohne Rückfrage; nur der Ein/Aus-Button hat die Bestätigungsoption.
- Spanisch und Italienisch sind sorgfältig übersetzt, aber nicht von Muttersprachlern geprüft.
- Auf dem Sonoff NSPanel Pro (Gen 2) wurde **nicht** gemessen; Messungen mit gedrosselter CPU (6×) sind nur eine Näherung. Bekannt: Elemente mit Doppeltipp-Aktion (Licht-Chip, Standard: Doppeltippen = schalten) warten 250 ms, bevor das Einfach-Tippen ausgeführt wird. Mögliche Verbesserung: einstellbare Doppeltipp-Zeit (neue Option plus Sprachschlüssel).
- Marketing-/Doku-Screenshots des Editors sind ein Nachbau; echte Aufnahmen aus Home Assistant ersetzen sie am besten.

---

## 9. Typische Aufgaben

**Neue Sprache**: `translations/en.json` kopieren, übersetzen, `python tools/build.py`. Kein Code nötig (Sprache wird anhand der Dateinamen erkannt).

**Neues Listen-Element** (z. B. "Lichter"): Id in `ELS`/`FLOW`/`LISTS`/`MAIN_IDS` aufnehmen; Entdeckung in `_discover`; `_collect`-Zweig und Zeile in `_row`; Block in `_update`; Sprachschlüssel `el.<id>`, `dlg.<id>`, `word.<id>.on/off`; Editor-Abschnitt in `mainSchema`; Standardwerte in `itemDefaults`; Icon in `ICON_OF`; Tests.

**Neues Element-Feld**: Schema (`elementSec`/`lookSec`), Sprachschlüssel `s.<name>` (und `h.<name>`), Laufzeit lesen, Standardwert in `itemDefaults` falls vorhanden, README und Doku ergänzen.

**Release**: Version in `VERSION` und Kopfkommentar, `CHANGELOG.md`, `python tools/build.py && python tools/test.py`, Screenshots mit `tools/run.py`, `tools/marketing.py`, `tools/manual_features.py` und `tools/marketing_campaign.py`, Handbuch mit `tools/build_docs.py`, JS und Repository-ZIP bereitstellen. Nach Nutzerfreigabe stabilen Release mit Tag `vX.Y.Z` erstellen; Workflow hängt JS an. Entwürfe für Issues, Release und Facebook in `docs/`; keine Posts ohne Freigabe. Siehe `docs/REPO-SETUP.md`.

## Documentation completeness requirement

Every user-facing feature must have a dedicated illustrated manual page or a directly linked configuration page, with behavior, complete YAML and a screenshot. Maintain docs/feature-examples.json, generate focused screenshots using tools/manual_features.py, and run tools/test_docs.py. Explicitly document independent display source/text entity/action target, auto light groups vs first-sensor-plus-include averaging, all power confirmation modes, vacuum states and supported controls, and all submenu entry fields. Publish development documentation as a clearly versioned preview, not as the stable release.

## 1.0.1 Performance

Laufende Bedienung und Zustandsupdates sind wichtiger als Erstaufbau. Dependency-Map pro Karte, nur betroffene Gruppen rendern, Layout nur bei Sichtbarkeit/Textbreite/Größenänderung, geöffnete Submenüs zeilenweise aktualisieren. Verdeckte oder geschlossene Menüs dürfen keine unnötigen Updates auslösen. `low_performance_mode: true` im Editor unter Appearance: Animationen/Laufschrift reduzieren; Alarme statisch sichtbar halten, Hold-Fortschritt und sämtliche Bestätigungen/Services unverändert. Tests mit bestehendem 1.0.0-Stand vergleichen; keine Aussage über echte NSPanel-Hardware ohne Messung.

## Aktuelle Release-Medien

In jedem Release-Branch nur die aktuelle Facebook-Kampagne (DE/EN) und die vom aktuellen Handbuch/README benötigten Screenshots pflegen. Frühere Kampagnen bleiben in ihren jeweiligen Branches. Vor dem Löschen von Screenshots Referenzen in Manual, README, Beispieldaten und Generatoren prüfen. Keine Duplikate für unterschiedliche Social-Media-Formate; 4:5 PNG 1440×1800 für den Feed, 1200×630 nur für die Linkvorschau.

## Element-local editor and light color controls

Keep submenu configuration in the owning element between Actions and Appearance, not in a separate global panel. Preserve existing submenu YAML. The legacy `light_color_control` flag is supported; use advertised supported_color_modes and available states to filter RGB and Kelvin service targets. Send changes only on commit; never add a brightness field to color commands. Keep controls functional in low performance mode. Update tests, manual and screenshots.

Numerical averages must exclude invalid and binary readings, preserve units and old display defaults, and maintain independent action targets. Generated manual builds must never overwrite a newer branch revision; use branch-level concurrency and non-force pushes.

Light color UI: inline touch/keyboard range sliders for hue and saturation, warm-to-cool Kelvin track, no native browser color picker. Preview locally during drag; send compatible color service only on change. Preserve brightness and card sizing.

Light slider visibility is independently configurable in Elements → Light → Dialog controls (formerly Appearance): light_show_brightness defaults true, light_show_color, light_show_saturation and light_show_color_temperature default false. Explicit false for brightness must survive editor serialization. Legacy light_color_control:true enables the three color controls unless individually overridden. Single-light dialogs honor the same switches; native more-info remains available via the entity name or custom action.

Expandable groups: use explicit entity_id member arrays; never replace the parent group service target with its children. Each member uses its own domain and capabilities. Collapsed by default, per-element *_groups_expanded setting. Bound cycles/depth/rows; missing members are read-only. Track member states only while the dialog is open and visible, preserve custom tap actions, and do not alter card aggregate counts/brightness. Legacy group.* mixed domains are read-only at the parent unless direct on/off group action is safe. Document and test the behavior in all languages.

Release preparation: main documentation follows the approved version, old preview URLs redirect to the current manual after merge. Keep historical versions in Git history, not duplicate screenshot trees. Update benchmark claims across README/manual/marketing only from the same verified JS blob. Historischer Release-PR #7 schloss #1–#6; in neuen PRs nur tatsächlich gelöste offene Issues referenzieren; no merge or release without explicit approval.

## 1.1.0 development: surfaces and editor

Use only card_design_* and button_design_* global fields. Ignore obsolete development-only per-element design keys. No geometry changes or override of alarm/state colors. Preserve transparent display modes. In low performance mode remove backdrop blur and decorative shadows. Defaults preserve 1.0.1. Cache full editor schema by effective config; invalidate when registry choices change. Measure before claiming performance improvement.

Spacing editor: uniform and separate axis modes map to existing gap/gap_x/gap_y keys; no duplicate persisted mode. Do not rebuild unrelated forms/order rows when data is unchanged.

Editor grouping: General, live preview/Appearance, Elements (Room climate/Device monitoring), Custom buttons, Alarms, Order. Light dialog controls are separate from visual styling. Running alarm frame is lazily created, pointer-transparent and static in low/reduced-motion modes. No function or existing YAML key removed. Preview must never call services or subscribe to state changes.

### Verbindliche 1.1.0-Entscheidungen und Release-Gates (29.12.2026)

- Entwicklung ausschließlich im Branch `feature/1.1.0-design-performance-editor`, Draft PR #9. Kein Merge, Tag, Release oder Social-Media-Post ohne ausdrückliche Freigabe. 1.0.1 bleibt stabil.
- Design: Default, Frosted Glass (`glass`), Shadow, Gradient, Accent, Accent Shadow (`accent_shadow`); Themes Default/iOS/Minimal/Neon/Dark/Warm. Ausschließlich global für Kartenoberfläche und alle Buttons; keine Stil-/Theme-Überschreibungen je Element, Custom Button oder Alarm. Kein Einfluss auf Schrift-/Icon-Größe, Abstände, Lichtfüllung oder Alarm-/Statusfarben. Stilabhängige Felder; keine wirkungslosen doppelten Einstellungen. Plain-Modi transparent lassen.
- Abstände: einheitlich (`gap`) oder getrennt (`gap_x`, `gap_y`), bestehende Werte respektieren, `gap_mode` nur Editorzustand. Allgemein, Aktionen, Untermenüs, Aussehen logisch gruppieren; Light → Dialog controls für Regler; Alarmbedingungen getrennt von Darstellung. Raumklima (Temperatur/Feuchte/CO₂) und Geräteüberwachung (Akku/Offline) gruppieren, einzeln konfigurierbar lassen. Editor darf bei Änderungen nicht unnötig springen/einklappen.
- Laufrahmen: `alarms[i].effect: frame`, bestehendes `color`, `frame_width` 1–10 px (3), `frame_duration` 0,5–20 s (3), `frame_length` 5–90 % (22), `frame_glow` optional (false). Erster aktiver Rahmenalarm gewinnt; Icon/Text unabhängig. Kein Layoutwechsel, kein blockierter Klick, keine Animation ohne aktiven Alarm. Low Performance und prefers-reduced-motion: statischer Rahmen. Pulse/static unverändert.
- Live-Designvorschau: nicht-interaktive Beispielkarte; Änderungen direkt sichtbar, keine HA-Service-Aufrufe oder eigenen State-Abonnements; keine falsche Behauptung, alle realen Elemente exakt zu simulieren.
- Performance weiter optimieren **ohne Funktionen zu verändern**, ohne Update-Verzögerung, Polling oder geänderte Standardoptik. Nur betroffene Abhängigkeiten, Layout-/DOM-Schreibzugriffe und Editor-Neuaufbauten; keine zusätzlichen Effekte ohne opt-in. Baseline exakt veröffentlichte 1.0.1 (`7ab1af5dc4aaf709092dd7553bdb49ca960b9d19`). Beide Modi auf demselben Runner vergleichen; Editor separat und aktive Design-/Alarmeffekte messen; keine ungemessenen Beschleunigungsversprechen. Ergebnisse und Nachteile dokumentieren; reale HA/NSPanel-Tests bleiben separat.
- Für **jede** neue Funktion: README (EN), Manual mit vollständigem YAML/GUI-Pfad, Feature-Index, echte Mock-Karten-Screenshots, alle vier Sprachdateien, Tests, CHANGELOG, AGENTS und aktuelle DE/EN Marketing-Posts/Bilder aktualisieren. Marketing keine alten Versionsnummern oder alten Benchmarkzahlen als neue ausgeben. Generierte Dateien nur über Workflow aus aktuellem SHA; vor PR-Freigabe Validate, Performance, Manual und Marketing vollständig prüfen. Marketing nur als Entwurf, 1440×1800 PNG, keine Veröffentlichung vor Release. Alte Kampagne im historischen Release-Branch behalten und erst nach erfolgreicher Generierung/Referenzprüfung aus dem neuen Release-Branch entfernen.

### JavaScript-Quellstruktur und interne Testdateien (umgesetzt)

Die vorherige monolithische Quelle wurde ohne funktionale Änderung in 31 geordnete Fragmente aufgeteilt: `src/core/`, `src/runtime/`, `src/controls/`, `src/alarms/`, `src/editor/`, `src/styles/`, `src/register.js`. Die Fragmente teilen weiterhin eine private IIFE und die ursprünglichen Klassenkörper; sie sind keine einzeln importierbaren ES-Module. `src/manifest.json` legt die Reihenfolge fest. `tools/source.py` prüft Vollständigkeit und Eindeutigkeit. Der erste Split rekonstruiert den bisherigen Quellcode bytegenau; die gebaute JS bleibt unverändert. Kein Performanceversprechen allein durch die Dateiaufteilung.

**Verbindlich nach jedem Commit und in jedem PR:** `python tools/build.py`, aktuelle `roompilot-card.js` im Repo-Root mit einchecken. Keine manuelle Bearbeitung der gebauten Datei. CI prüft Build-Konsistenz und Syntax und lädt die Einzeldatei als `roompilot-test-<commit SHA>` hoch (30 Tage); PR-Workflow baut den exakten Head. Datei auch direkt über Raw aus dem jeweiligen Commit/Branch herunterladbar, ohne ZIP oder zusätzliche Quellen. Artefakt ist interne Testversion, nicht Release. Vor Freigabe auf echtem Home Assistant testen. Keine zusätzlichen HA-Ressourcen, keine Runtime-Imports, keine Änderung bestehender YAML oder Aliase. Auch reine Doku-Commits müssen einen konsistenten Bundle-Stand enthalten. Keine Freigabe oder Veröffentlichung ohne Nutzerentscheidung.

Screenshot regression: use actual translated panel titles (e.g. Shutters / covers, not Covers), expand all ancestor details and select global Appearance rather than nested element Appearance. Log the target filename before capture. Do not mark the manual complete until screenshot and marketing generation succeeds.

## Abnahmefeedback PR #9 (30.12.2026)

16/18 Prüfpunkte im echten HA bestanden laut Nutzer. Ausschließlich globale Oberflächen-/Theme-Konfiguration beibehalten, getrennt für Karte und alle Buttons; keine individuellen Surface-Felder, alte Entwicklungs-Overrides ignorieren. Normale Display-, Zustands-, Alarmfarben und Alarmanimationen erhalten. Default unverändert. Deutliche visuelle Unterscheidung der fünf optionalen Styles; Glas mit sichtbarer Reflexion, Schatten stärker, Akzentrahmen deutlich, Akzentschatten mit Leuchteffekt. Tests prüfen tatsächliche berechnete CSS-Eigenschaften und globalen Vorrang. Nach Korrektur erneute interaktive Checkliste nur für offene Punkte; keine Freigabe ohne Nutzerprüfung. README/Manual/Marketing bei Änderung nachziehen.

## 1.1.0: Dialogoberflächen

`dialog_inherit_design` ist global, standardmäßig true; fehlender Wert und Editor-Reset aktivieren die Übernahme. Verwende `card_design_*` (nicht `button_design_*`) für RoomPilot-eigene `.rsc-p` und `.rsc-inline-menu`. Native HA-Variablen beim Öffnen an das portalisierte Overlay übertragen; keine globalen Theme-Änderungen. Gemeinsame Oberflächen-Definitionen mit `applySurface`, Low-Performance-Fallback, inerte Dialogvorschau, vier Sprachen. Keine Änderungen an Service-, Bestätigungs- oder Gruppierungslogik. Screenshots aus dem Mock erzeugen und echte HA-/iPhone-Freigabe separat dokumentieren.
