# Prototyp: einfacher Rundgang (mit kleinem Server)

Ein früher, sehr einfacher 360°-Rundgang – als Referenz abgelegt. **Nicht Teil von RundgangKit** und ohne dessen Funktionen
(keine Karte, keine Notizen, kein Projektordner).

- Fotos (360°-JPG, 2 : 1) in `panos/` legen, dann `python3 server.py` starten und `http://localhost:8360` öffnen.
- „Edit tour“ → „Place link“ → in die Tür klicken. Gespeichert wird in `tour.json`.
- Bearbeiten geht nur über `server.py`; ohne Server ist die Seite nur zum Ansehen.
- Pannellum wird hier aus dem Internet geladen (CDN), nicht aus `vendor/`.
- Die zwei `sample-…png` sind Platzhalter-Bilder.
