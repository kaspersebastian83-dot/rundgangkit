# RundgangKit (Spektron)

**Der 360°-Rundgang eines Projekts.** Die 360°-Fotos aus dem Projektordner werden zu einem Rundgang: Raum für Raum, mit Durchgängen
zum Anklicken. Für Fotos der Insta360 X4 Air (als 360°-JPG exportiert), geht aber mit jedem 360°-Foto im Format 2 : 1.
Läuft im Browser (Edge/Chrome am PC), eine einzige Datei, ohne Server, ohne Internet. Büro-Werkzeug wie GlasKit: SPEKTRON-LOOK, keine Leiste.

![Vorschau](docs/vorschau.png)

Adresse: `https://kaspersebastian83-dot.github.io/rundgangkit/` (GitHub Pages muss für dieses Repo eingeschaltet sein).
Aus der Projektzentrale: `#projekt=<Ordnername>` – der Archivordner kommt wie bei den anderen Apps aus dem Browser-Speicher
`mosaik-suite` (Schlüssel `archiv`, nur gelesen).

Plan und Entscheidungen: Projekt-Doc `claude/rundgang-360-plan.md` (E1–E8, alle mit Ja beantwortet von Basti am 05.12.2026).

## 0.1.0 (05.12.2026) – erste Fassung

- **Fotos:** alle JPGs in `Fotos/360` des Projekts, auch in Unterordnern (bis 3 Ebenen, Ordner mit `_` vorne zählen nicht), z. B.
  `Fotos/360/Termin 2/Flur.jpg`. Je Foto ein Raum, Name aus dem Dateinamen. „360°-Fotos hinzufügen …“ kopiert gewählte JPGs nach
  `Fotos/360` (überschreibt nie; gleiche Datei wird übersprungen, gleicher Name mit anderer Größe bekommt „ (2)“). Kein 2 : 1 → gelbe
  Zeile „kein 360°-Foto“, Raum bleibt draußen. `.insp`/`.insv` (Kameraformat) → gelbe Zeile „bitte als JPG exportieren“.
- **Originale bleiben unverändert.** Je Foto macht RundgangKit einmal eine **Arbeitskopie** (höchstens 4096 × 2048, JPG 86 %) und
  eine Vorschau (480 × 240) in `_Spektron/RundgangKit/Bilder/<id>.jpg` und `…/Vorschau/<id>.jpg`. Neu gemacht wird nur, wenn sich
  das Original ändert (Größe oder Änderungsdatum) oder die Kopie fehlt. Grund für 4096: mehr schaffen viele Grafikkarten, Handys und
  Remote Desktop nicht.
- **Rundgang-Datei** `_Spektron/RundgangKit/_Rundgang.json` (`format: "spektron-rundgang"`, `version: 1`): Räume in ihrer Reihenfolge
  mit `id` (r1, r2 …), `titel`, `datei` (Pfad unter `Fotos/360`), `original`, `kopie`, `blick` (Startblick yaw/pitch/hfov),
  `durchgaenge` (`id` d1, d2 …, `ziel`, `yaw`, `pitch`), `aus` (ausgeblendet), `kein360`; dazu `start` und `zaehler`. Kennungen werden
  **nie neu vergeben** (Zähler, wie bei den Ortsterminen). Vor jedem Speichern liegt der vorige Stand in `_Rundgang.vorher.json`.
- **Nicht überschreiben:** Hat jemand die Datei nach dem Öffnen woanders gespeichert (anderer PC, zweites Fenster), speichert
  RundgangKit nicht, sondern sagt das und bietet „Projekt neu laden“ an.
- **Fehlt ein Original** später, bleibt der Raum mit seiner Arbeitskopie im Rundgang (gelbe Zeile, ausblenden möglich).
- **Ansehen / Bearbeiten** oben. Bearbeiten: Raum umbenennen, „Startblick: so wie jetzt“, „Rundgang beginnt hier“, „Durchgang setzen
  nach …“ (Ziel wählen, dann im Bild in die Tür klicken; Ziehen zählt nicht als Klick; Esc bricht ab), Durchgang anklicken → Hingehen /
  Neu setzen / Löschen, Reihenfolge ▲▼, Räume aus-/einblenden. Gespeichert wird automatisch.
- **Als Datei weitergeben …**: eine einzelne HTML-Datei mit allen Arbeitskopien (als data-URL), Pannellum und den Durchgängen. Läuft
  ohne Spektron und ohne Internet in jedem aktuellen Browser, auch am Handy (Raumleiste unten, Touch). Größe ungefähr 1,4 × die
  Arbeitskopien (rund 1–3 MB je Raum). **Achtung:** Der Projektname steht in der Datei.
- **Nur Spektron-Projekte** (Nummer ab 26.0560 oder `_Spektron` vorhanden): Projekte vor Spektron bekommen keinen `_Spektron`-Ordner –
  dort sagt RundgangKit das und ändert nichts.
- **Beispiel ansehen** ohne Projekt: zwei gezeichnete Räume, nichts wird gespeichert.
- Kopf wie die anderen Apps: Version, Projekt, „📘 Handbuch“ (`../aidkit/#app-rundgangkit`), „💬 Rückmeldung ↗“
  (`../rueckmeldung/?app=rundgangkit&version=…&projekt=<Nr>`).
- **WebGL nötig** (Pannellum). Fehlt es (z. B. manche Remote-Desktop-Einstellungen), sagt RundgangKit das gleich beim Start.

## Aufbau

- `src/app.html` – der eigentliche Code. **`index.html` wird gebaut** (`node tools/bauen.mjs`) und bettet ein:
  - `vendor/pannellum-2.5.6/` – Pannellum 2.5.6 unverändert aus npm (MIT-Lizenz, © 2011-2019 Matthew Petroff, `COPYING`),
  - `spektron-ordner.js` – byte-gleich mit der Projektzentrale (CI prüft das jede Nacht),
  - `tools/logo.svg` – das Spektron-Logo wie in GlasKit.
- Pannellum steht als Text in `<script type="text/plain" id="pnQuelle">` und wird beim Start ausgeführt – derselbe Text wandert in die
  weitergegebene Datei.

## Prüfen

```
node tools/bauen.mjs --pruefen
NODE_PATH=<node_modules mit playwright> node tests/rundgang-check.cjs
```

Die Browser-Prüfung legt im privaten Dateisystem des Browsers ein erfundenes Archiv an (gezeichnete 360°-Bilder 6000 × 3000 und
4096 × 2048, ein flaches Foto, eine .insp-Datei, ein Projekt ohne Fotos, ein Projekt vor Spektron) und prüft: Öffnen aus der
Projektzentrale, Verkleinern, gelbe Zeilen, Durchgang setzen per Klick, Umbenennen, Startblick, Raumwechsel, Neu laden ohne neue
Kopien, Fotos hinzufügen, Schutz vor Überschreiben, die weitergegebene Datei (auch schmal mit Touch), Beispiel, keine Anfrage ins
Internet, keine Fehler. Bildschirmfotos in `tests/out/`.

## NICHT geprüft

- **Echte Fotos der X4 Air** (Größe, Speicherbedarf beim Verkleinern sehr großer JPGs, Bildqualität der 4096er-Kopie).
- Terminal über Remote Desktop (WebGL), echte Handys (iPhone/Android) mit der weitergegebenen Datei.
- Große Rundgänge (20+ Räume) – Dateigröße der Weitergabe.

## Ideen für später (E6: erst nach echten Fotos)

- Probenpunkte aus LabelKit/PlanKit im Rundgang, Raum im PlanKit-Plan anklicken, FotoKit-Fotos am Ort, Grundriss-Minikarte,
  Rundgang als Anlage zum Bericht.
