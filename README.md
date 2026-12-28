# RundgangKit (Spektron)

**Der 360°-Rundgang eines Projekts.** Die 360°-Fotos aus dem Projektordner werden zu einem Rundgang: Raum für Raum, mit Durchgängen
zum Anklicken. Für Fotos der Insta360 X4 Air (als 360°-JPG exportiert), geht aber mit jedem 360°-Foto im Format 2 : 1.
Läuft im Browser (Edge/Chrome am PC), eine einzige Datei, ohne Server, ohne Internet. Büro-Werkzeug wie GlasKit: SPEKTRON-LOOK, keine Leiste.

![Vorschau](docs/vorschau.png)

Adresse: `https://kaspersebastian83-dot.github.io/rundgangkit/` (GitHub Pages muss für dieses Repo eingeschaltet sein).
Aus der Projektzentrale: `#projekt=<Ordnername>` – der Archivordner kommt wie bei den anderen Apps aus dem Browser-Speicher
`mosaik-suite` (Schlüssel `archiv`, nur gelesen).

Plan und Entscheidungen: Projekt-Doc `claude/rundgang-360-plan.md` (E1–E8, alle mit Ja beantwortet von Basti am 05.12.2026),
für 0.2.0 `claude/rundgangkit-karte-ansicht-plan.md` (K1–K6 Ja, K7 Nein, 05.12.2026).

## 0.10.1 (27.12.2026) – Durchsicht: Projekte vermischen sich nicht mehr

- Wer ein zweites Projekt öffnete, während die Fotos des ersten noch vorbereitet wurden, bekam die Räume des ersten Projekts in den
  Rundgang des zweiten – auch in die gespeicherte Datei. Jetzt bricht das erste Einlesen ab, die Projekte bleiben getrennt.
- Wer etwas änderte und gleich danach „Neu einlesen“ klickte oder ein anderes Projekt öffnete, verlor diese letzte Änderung. Jetzt
  wird sie vorher fertig gespeichert.

## 0.10.0 (14.12.2026) – Rundumsicht als Foto: 360° Zylinder und Abwicklung

Auf Bastis Wunsch: die ganze Rundumsicht eines Raums als ein „normales“ Bild für die Bilddoku.

- In der Leiste unter „📷 Ansicht als Foto“: **„Rundumsicht: 360° Zylinder“** und **„Abwicklung 4 × 90°“**. Gespeichert wie die
  Ansichten in „Fotos\360 Ansichten“ („<Raum> - Rundum 360 1.jpg“, „<Raum> - Rundum Abwicklung 1.jpg“), ohne Projekt als Download.
- **Zylinder** (6000 × 2319): ein durchgehendes Bild, Wände senkrecht, von 45° unten bis 55° oben. Decken- und Bodenkanten sind gebogen.
- **Abwicklung** (6000 × 1500): vier gerade Ansichten à 90° nebeneinander, wie ein aufgeklappter Raum. Alle Kanten gerade,
  an den drei Nähten ein Knick.
- Beide beginnen links mit dem jetzigen Blick (Mitte der ersten 90°). Tipp: vorher frontal auf eine Wand schauen, dann liegen
  die Nähte der Abwicklung ungefähr in den Raumecken. Gerechnet aus dem Original (bis 6000 Bildpunkte breit), mit Verpixeln.

  ![Rundumsicht](docs/rundumsicht.png)

## 0.9.0 (14.12.2026) – Ansicht als Foto: „Wände senkrecht“ und Hochformat

Auf Bastis Wunsch: aus 360°-Aufnahmen gerade Fotos für die Bilddoku im Gutachten, ohne kippende Wände.

- Unter „📷 Ansicht als Foto“ stehen jetzt ein Haken **„Wände senkrecht“** (Vorgabe an) und das **Format** (Quer 4 : 3 oder Hoch 3 : 4).
  Beides merkt sich der Browser.
- **Wände senkrecht:** Schaut man etwas nach oben oder unten, wird nicht die Kamera geneigt, sondern die Bildebene verschoben
  (wie bei einem Shift-Objektiv). Die Bildmitte zeigt dieselbe Stelle wie der Bildschirm, aber Wände, Türen, Rohre und Kessel stehen
  senkrecht. Ab 40° Neigung (Decke, Boden) wird wie bisher geneigt gerechnet, mit Hinweis.
- **Hochformat** 1200 × 1600 (z. B. für Speicher, Türen, Durchgänge): gleiche Höhe wie auf dem Bildschirm, ein gestrichelter Rahmen
  zeigt den Ausschnitt.

  ![Hochformat](docs/hochformat.png)

## 0.8.0 (08.12.2026) – Arbeitsstand ohne Projekt speichern, Pfad zum Durchklicken

Basti „Ja, so bauen“: eine Tour ohne Projekt über mehrere Sitzungen bauen (wie bei Kuula); dazu sein Wunsch nach einem
Pfad zum Abklicken wie bei Google Maps (Pfeil am Bildrand, Zoom in den nächsten Raum).

- **„Arbeitsstand speichern …“** (Seitenleiste, ohne Projekt): eine JSON-Datei mit dem ganzen Rundgang (Räume, Durchgänge,
  Notizen, Info-Karten, Verpixeln, Logo), den Arbeitskopien und den Fotos/Videos der Karten. Etwa 2–3 MB je Raum.
- **Weitermachen:** „360°-Fotos direkt öffnen …“ (oder Hineinziehen) und die Datei wählen. Danach weitere Fotos dazunehmen,
  Kennungen laufen weiter. Kaputte oder fremde Dateien: nur Hinweis, der offene Rundgang bleibt.
- Die Datei enthält die Bilder **unverpixelt** (verpixelt wird erst beim Zeigen) – nicht an Kunden geben, dafür die Weitergabe.
  Originale sind nicht dabei; „Ansicht als Foto“ rechnet danach aus der Arbeitskopie.
- **Pfad zum Durchklicken** (auch im Projekt): Beim Ansehen stehen am Bildrand „Weiter ›“ und „‹ Zurück“ mit dem Namen
  des nächsten/vorigen Raums und „2 / 5“. Der Pfad ist die Reihenfolge der Räume (▲▼ in Bearbeiten). Ein Klick dreht den Blick
  zur Tür in den nächsten Raum (falls ein Durchgang gesetzt ist), zoomt hinein und blendet über. Haken „Pfad zum Durchklicken“
  unter „Ganzer Rundgang“ (Vorgabe an, gespeichert als `pfadAus: true`). Steckt auch in der weitergegebenen Datei.

  ![Pfad](docs/pfad.png)

- Warnung beim Schließen und vor „Projektordner öffnen“ nur noch bei ungesicherten Änderungen; Stand-Zeile zeigt
  „Arbeitsstand gespeichert um …“. Nach dem ersten Öffnen mehrerer Fotos ein Hinweis, wie man die Räume verbindet.

## 0.7.0 (08.12.2026) – Fotos direkt öffnen, ohne Projekt

Auf Bastis Wunsch: Bilder direkt hochladen, ohne sie aus einem Projekt zu wählen.

- Startfeld: **„360°-Fotos direkt öffnen …“** (normale Dateiauswahl – am Handy auch aus der Fotomediathek) oder Fotos
  **ins Fenster ziehen**. Kein Projektordner, kein Archiv, nichts wird geschrieben. Kopf: „Rundgang vom TT.MM.JJJJ“.
- Alles aus dem Bearbeiten geht wie im Projekt (Durchgänge, Notizen, Info-Karten, Verpixeln, Logo, Vorher/Nachher, nach
  Aufnahmezeit sortieren), außer Plan und Proben. Info-Karten bekommen Fotos/Videos über „Foto oder Video vom Gerät wählen …“.
- „360°-Fotos hinzufügen …“ und Hineinziehen nehmen weitere Fotos dazu (gleicher Name und gleiche Größe = schon da).
  Flache Fotos und Kameradateien (.insp/.insv) werden mit Hinweis übergangen.
- „Ansicht als Foto“ lädt herunter (aus dem Original in voller Schärfe). Sichern nur über **„Als Datei weitergeben …“**;
  beim Schließen des Fensters und vor „Projektordner öffnen“ warnt RundgangKit.
- Im Projekt legt Hineinziehen die Fotos wie „360°-Fotos hinzufügen …“ nach „Fotos\_360“.

![Ohne Projekt](docs/direkt.png)

## 0.6.0 (07.12.2026) – Info-Karten, Logo am Boden, Verpixeln (Ideen wie bei Kuula)

Auf Bastis Wunsch „ein Tool wie kuula.co“ (Mockup 07.12.2026); umgesetzt die drei empfohlenen Teile. „Teilen per Link“ wartet
(bräuchte einen Server und eine Datenschutz-Klärung). Noch nicht mit echten X4-Air-Fotos geprüft.

- **Info-Karte** als neue Notiz-Art (türkis, ☰): Titel, Beschreibung (bis 1000 Zeichen) und bis zu 8 Fotos oder Videos aus dem
  Ordner „Fotos“ des Projekts (oberste Ebene und eine Ebene Unterordner, ohne `_360`, `360`, `_aussortiert`, `_Originale`).
  Ansehen: Klick auf den Punkt öffnet ein Fenster mit Blättern (‹ ›, „1 / 3“), Esc schließt. Die Dateien werden nur gelesen.
- **Spektron-Logo am Boden** (Bearbeiten → „Ganzer Rundgang“, Größe klein/mittel/groß = 18°/24°/32° um den Nadir): weiße Scheibe
  mit Logo, deckt Stativ und Schatten ab. Gilt für alle Räume, auch Vorher-Bilder, Weitergabe und „Ansicht als Foto“.
- **Verpixeln** (Bearbeiten → „+ Stelle verpixeln“, dann ins Bild klicken; Größe 2–30°, Vorgabe 8°): grobe Klötzchen über Gesicht,
  Kennzeichen oder Namensschild. Wirkt in der Anzeige, in „Ansicht als Foto“ und in der Weitergabe. Original und Arbeitskopie
  bleiben unverändert – das veränderte Bild wird nur im Speicher gerechnet.
- **Weitergabe:** Info-Karten mit Fotos (verkleinert auf 1600 px) und Videos (bis 60 MB je Video) in der einen HTML-Datei;
  fehlende oder zu große Dateien werden nach dem Speichern genannt.
- **Dateiformat 2** (`version: 2`, neu `logo`, `raeume[].verpixeln`, `notizen[].titel/medien`). Eine ältere RundgangKit-Fassung öffnet
  die Datei nicht, sondern bittet um Neuladen (Strg + F5) – so gehen keine Karten verloren.

![Info-Karte](docs/info-karte.png)
![Logo am Boden](docs/logo-boden.png)

## 0.5.0 (05.12.2026) – Proben aus PlanKit im Bild

Plan: `claude/rundgangkit-ausbau-plan.md`, Punkt 3 (F5–F7 wie empfohlen). Noch nicht mit echten X4-Air-Fotos geprüft.

- Die Proben aus der PlanKit-Datei erscheinen **im 360°-Bild** an ihrer Stelle, gefärbt nach dem Laborergebnis – dieselbe Bewertung
  wie PlanKit/GlasKit/ResultKit („Automatisch – je Probenart“: Σ16 EPA-PAK nach VdS 2357 je Nutzung, Chlorid 5–10 µg/cm², Asbest
  laut Prüfbericht). Ohne Ergebnis grau, „noch kein Laborergebnis“ (F7). Form wie in PlanKit (PAK rund, Chlorid eckig, Asbest Raute).
- **Lage:** nur in Räumen mit Standort *und* Blickrichtung im Plan. Richtung = Winkel im Plan − Blickrichtung (wie die Pfeilvorschläge),
  Höhe aus der Fläche (Aufsicht = Boden, Untersicht = Decke 2,6 m, Ansicht = Wand 1,3 m), der **Kamerahöhe** (Vorgabe 1,60 m,
  änderbar in Bearbeiten, F6, gespeichert als `kamerahoehe`) und der Entfernung (nur mit Maßstab im Plan, sonst feste Winkel).
  Eine Probe erscheint in dem Raum, dessen Standort ihr am nächsten ist (höchstens 8 m bzw. ¼ der Planseite).
- **Korrekturen je Raum** (`proben: {[PlanKit-id]: {yaw,pitch} | {aus:true} | {zeigen:true}}`): im Bild anklicken → „Verschieben“,
  „In diesem Raum ausblenden“, „Lage wieder aus dem Plan“; in der Spalte „wieder zeigen“ und „auch hier zeigen“ (für Proben in der Nähe,
  die näher an einem anderen Standort liegen). Die PlanKit-Datei wird nie verändert.
- Ansehen: Liste „Proben hier“ mit Ergebnis, Haken „Proben im Bild zeigen“; Blase mit Fläche, Raum, Hauptwert und Stufe.
- **Weitergabe:** zweiter Haken „Proben und Laborergebnisse im Bild“, **Vorgabe aus** (F5). Ohne Haken steht kein Ergebnis in der Datei.
- Bewertungscode aus PlanKit `src/results.ts` übernommen (wie GlasKit) – dort ändern, hier mitändern.

![Proben im Bild](docs/proben.png)

## 0.4.0 (05.12.2026) – Vorher/Nachher

Plan: `claude/rundgangkit-ausbau-plan.md`, Punkt 4 (F8, F9 wie empfohlen).

- Bearbeiten → „Vorher/Nachher“: einem Raum seinen **früheren Stand** (Foto eines anderen Ortstermins, z. B. `Fotos/_360/Termin 1`)
  zuordnen. Gespeichert als `vorher: {raum, versatz, ausgerichtet?}`. Der frühere Raum verschwindet aus dem Rundgang (F8) und steht in
  der Raumliste als „früherer Stand von …“; Pfeile, die auf ihn zeigten, führen jetzt in den neuen Stand.
- **Ausrichten:** Haben beide Räume eine Blickrichtung im selben Plan, ergibt sich der Versatz von selbst. Sonst „Vergleich ausrichten“:
  beide Bilder auf dieselbe Stelle drehen, „Ausrichtung übernehmen“. Hat der neue Stand noch keine Durchgänge, werden die des früheren
  übernommen und um den Versatz gedreht (Meldung: bitte prüfen).
- **„⇆ Vorher/Nachher“** oben rechts (nur in Räumen mit früherem Stand): beide Bilder **nebeneinander** oder mit **Schieber**,
  sie drehen und zoomen gemeinsam (wer zuletzt angefasst wurde, führt). Beim Schließen bleibt der Blick im Rundgang erhalten.
- **Weitergabe** enthält den Vergleich (F9): je verglichenem Raum zusätzlich das frühere Bild (rund 1–3 MB), Knopf „⇆ Vorher/Nachher“.
- `vergleichBauen` ist eigenständig und steckt unverändert in der weitergegebenen Datei (wie `zeichneKarte`).

## 0.3.0 (05.12.2026) – Notizen im Bild und schneller Aufbau

Plan: `claude/rundgangkit-ausbau-plan.md` (Punkte 1 und 2; gebaut nach den Empfehlungen F1–F4, Antworten stehen noch aus).

- **Notizen im Bild** (Punkt 1): Bearbeiten → „+ Notiz setzen“, ins Bild klicken, Art wählen – **Befund** (rot, „!“), **Messwert**
  (blau, „#“, mit Wert und Einheit) oder **Notiz** (gelb, „i“) – und kurzen Text eingeben (Strg + Enter speichert). Im Bild anklicken
  (Bearbeiten) → Ändern / Verschieben / Löschen; Liste je Raum in der Spalte, Klick dreht das Bild dorthin. Ansehen: Blase beim
  Darüberfahren oder Antippen, Liste „Notizen hier“. Gespeichert als `notizen: [{id n1…, art, text, wert?, einheit?, yaw, pitch}]`,
  Zähler `zaehler.notiz` (nie neu vergeben). Nicht auf „Ansicht als Foto“ (wie K7).
- **Weitergeben** fragt jetzt, wenn es Notizen gibt: Haken „Notizen und Befunde im Bild“ (vorher an, F1). Ohne Haken steht keine Notiz in der Datei.
- **Aufnahmezeit** (Punkt 2): je Foto aus dem Kamera-Zeitstempel (EXIF DateTimeOriginal), sonst aus dem Dateinamen
  (`…20261205_143012…`), sonst Dateidatum – in `original.aufnahme` / `original.zeitQuelle`. Neue Räume werden danach eingereiht;
  ein ganz neuer Rundgang beginnt mit der ersten Aufnahme. Vorhandene Reihenfolgen ändern sich nur über den Knopf
  **„Nach Aufnahmezeit sortieren“** (F3). Die Uhrzeit steht im Bearbeiten in der Raumliste.
- **Weg zurück mit einem Klick:** Nach einem Durchgang ohne Rückweg steht in der Meldung „Weg zurück setzen“ – springt in den Zielraum
  und wartet dort auf den Klick in die Tür.
- **Pfeil-Vorschlag aus dem Plan** (F4): Haben beide Räume einen Standort im selben Plan und der aktuelle eine Blickrichtung, zeigt
  „Durchgang setzen nach …“ einen gestrichelten Vorschlag-Pfeil in Richtung des Zielraums und dreht das Bild dorthin.
  „Vorschlag übernehmen“ oder selbst in die Tür klicken.

## 0.2.0 (05.12.2026) – Grundriss-Karte und „Ansicht als Foto“

- **Originale jetzt in `Fotos/_360`** (K1). Grund: FotoKit liest Unterordner von `Fotos` mit und hätte `Fotos/360` als normale Fotos
  gezeigt (und in die Bilddoku gebracht); Ordner mit `_` vorne lässt FotoKit aus. Der frühere Ordner `Fotos/360` wird weiter gelesen.
  Liegt dort etwas, steht eine gelbe Zeile mit „Nach „Fotos\_360“ verschieben“: kopiert jede Datei (auch Unterordner, auch .insp),
  prüft die Größe, löscht erst dann das alte, überschreibt nie (gleicher Name, andere Größe → bleibt liegen und wird genannt), räumt
  den leeren alten Ordner weg. Die Arbeitskopien bleiben gültig (nichts wird neu verkleinert); `datei` in der Rundgang-Datei bleibt gleich.
- **Grundriss-Karte** (K2–K5) unten rechts im Bild, aus dem Plan in PlanKit – **nur gelesen**, die PlanKit-Datei wird nie geändert.
  Gefunden wie in GlasKit: Ort nach `spektron-ordner.js`, Hauptdatei „Probenplan <Ordnername>.probenplan“, sonst die neueste.
  Alle Blätter (Geschosse) mit Planbild, Drehung/Zuschnitt wie in PlanKit; Proben als kleine graue Punkte (Brandherde nicht).
  - Bearbeiten → „Ort im Plan“: **„Standort im Plan setzen“** (in der Karte auf die Aufnahmestelle klicken), danach gleich
    **„Blickrichtung“**: Bild drehen, bis das gelbe Kreuz in der Mitte auf etwas zeigt, das man im Plan wiederfindet, und dort in den
    Plan klicken – oder „Überspringen“. Mit Blickrichtung zeigt ein heller Kegel, wohin man gerade schaut (Breite = Bildwinkel).
    „aus dem Plan nehmen“ löscht nur den Standort. Esc bricht ab.
  - Ansehen: Punkt anklicken → in diesen Raum. Karte größer (⤢), ausblenden (–), wieder zeigen („🗺 Plan“); bei mehreren Blättern
    Auswahl oben, sonst folgt die Karte dem Raum. Ohne Raum im Plan bleibt die Karte im Ansehen weg; ohne Plan steht unter
    „Ort im Plan“ ein Satz und „PlanKit öffnen“.
  - Gespeichert je Raum als `plan: {g, x, y, pw, ph, nord?}` (Blatt-Kennung, Punkt in Planeinheiten, Plangröße beim Setzen,
    Blickrichtung). Ändert sich die Plangröße in PlanKit, wird mitskaliert und gelb gemeldet („Standorte prüfen“).
- **Ansicht als Foto** (K6, K7): Knopf „📷 Ansicht als Foto“ oben rechts. Rechnet genau den sichtbaren Ausschnitt (Richtung, Neigung,
  Zoom) **aus dem Original** als normales Foto 1600 × 1200 (4 : 3, JPG 90 %), ohne Schrift im Bild, und speichert es als
  `Fotos/360 Ansichten/<Raum> - Ansicht <n>.jpg` (n fortlaufend, nie überschrieben). Diesen Ordner zeigt FotoKit wie jeden anderen –
  dort wird beschrieben und für die Bilddoku ausgewählt. Sehr große Originale werden nur so groß dekodiert, wie der Ausschnitt braucht
  (höchstens 8192 breit). Fehlt das Original, wird aus der Arbeitskopie gerechnet (mit Hinweis). Im Beispiel: Download.
- **Als Datei weitergeben** enthält jetzt auch die Karte: die benutzten Planblätter verkleinert (höchstens 1400 Bildpunkte, JPG),
  Standorte, Blickrichtung (Kegel) und Proben als Punkte ohne Beschriftung; Punkt anklicken wechselt den Raum.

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
Kopien, Verschieben aus `Fotos/360`, Notizen (setzen, Messwert, verschieben, Blase, Weitergabe mit/ohne), Aufnahmezeit aus EXIF und Dateiname, Sortieren, Pfeil-Vorschlag aus dem Plan, „Weg zurück setzen“, Vorher/Nachher (Zuordnen, Ausrichten mit Versatz, Durchgänge übernehmen und umleiten, gemeinsames Drehen, Schieber, Weitergabe), Grundriss-Karte (Plan aus einer erfundenen PlanKit-Datei mit zwei Blättern, Standort und
Blickrichtung per Klick, Raumwechsel über die Karte), Ansicht als Foto (Bildschirmmitte und gerechnetes Foto zeigen dieselbe Stelle:
rote Marke bei yaw 90, blaue bei 45° nach oben), Fotos hinzufügen, Schutz vor Überschreiben, die weitergegebene Datei (auch schmal mit Touch), Beispiel, keine Anfrage ins
Internet, keine Fehler. Bildschirmfotos in `tests/out/`.

## NICHT geprüft

- **Echte Fotos der X4 Air** (Größe, Speicherbedarf beim Verkleinern sehr großer JPGs, Bildqualität der 4096er-Kopie).
- Terminal über Remote Desktop (WebGL), echte Handys (iPhone/Android) mit der weitergegebenen Datei.
- Große Rundgänge (20+ Räume) – Dateigröße der Weitergabe.
- „Ansicht als Foto“ mit einem echten 72-MP-Original (Speicher und Dauer am Büro-PC); Karte mit echten PlanKit-Plänen (gedrehte,
  zugeschnittene Pläne sind nur nach dem Code von GlasKit nachgebaut).

## Ideen für später (E6: erst nach echten Fotos)

- Probenpunkte aus LabelKit/PlanKit im 360°-Bild, FotoKit-Fotos am Ort, Rundgang als Anlage zum Bericht.
