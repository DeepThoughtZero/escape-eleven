# Testbericht · Wellen 4 und 5

Dieser Bericht trennt **automatisierte Prüfungen** klar von **noch ausstehenden echten Spielversuchen auf realen Endgeräten**.

## 1 · Automatisierte Prüfungen

Alle automatisierten Prüfungen liefen gegen den aktuellen Stand im Projekt-Unterpfad (`/revanche/`), mit Node 22, Python 3 und Chromium über Playwright.

| Prüfung | Befehl | Ergebnis |
|---|---|---|
| Laufzeitvertrag, Pause, Uhr, Speicherfehler | `node tests/runtime.mjs` | Bestanden (3/3 Tests) |
| Kampagne (132 Missionen), Migration (v1/v2/v3 → v4), Codes, Profile | `node tests/campaign.mjs` | Bestanden (4/4 Tests) |
| Alle 96 Duellvarianten (Sieg + Verlust), 37 Bretter & Daumenstick | `node tests/games.mjs` | Bestanden (84 Arcade-Paare + 12 Echo-Paare + 37 Netze) |
| Balancing, Bildwiederholraten & Startpaketgröße | `node tests/balance.mjs` | Bestanden (Details unten) |
| Alle 37 Netze: Eindeutigkeit, Symmetrie & Regelprotokolle | `python3 -B tools/boards.py` | Bestanden |
| Originalnetze & 7×7-Meisterprobe (beide Prüfer) | `python3 -B tools/verify.py` | Bestanden (Rot 24, Blau 20, Grün 20, Meister 60) |
| End-to-End-Browsertests & QA (6 Fenstergrößen, Offline, Medien, Speicher) | `bash tests/browser.sh` | Bestanden (keine JS-Fehler, kein Überlauf) |
| Datenschutz-Hook & Indexprüfung (inkl. Prüfsummen aller Medien) | `python3 -B tests/privacy.py` & `python3 -I -B tools/privacy.py scan` | Bestanden |

### Startpaket & Offline-Betrieb

- **Kernpaket bis zur ersten spielbaren Eingabe:** **950,0 KB** unkomprimiert / **838,0 KB** gzip-komprimiert (Zielwert laut Konzept: maximal 1.500 KB).
- **Offline-Test unter Projekt-Unterpfad (`/revanche/`):** Nach erstem Laden und Aktivierung des Service Workers (`site/sw.js`) wurde der Browser vollständig offline geschaltet (`setOffline(true)`), neu geladen und das rote Originalnetz ohne Netzwerkfehler angespielt.
- **Medienausfall & Stumm-Durchlauf:** Bei blockierten `.mp3`- und `.mp4`-Dateien bleiben Standbilder, Untertitel, Begrüßung, Kampagne und Finale vollständig lesbar und ohne Laufzeitfehler bedienbar.
- **Sprachregie & Keine Überlagerung:** Im Ton-Durchlauf (inkl. Funkarchiv, Trophäen-Clips und Finale) überschritten gleichzeitig spielende Sprachclips niemals den Wert 1 (`maxOverlap <= 1`). Alle 16 neuen Sprachclips wurden vor Aufnahme per Whisper-Rücktranskription geprüft und ohne Metadaten exportiert.

### Layout, Touchziele & Speicherrobustheit

- **Getestete Fenstergrößen ohne Überlauf:** `360×640`, `390×844`, `768×1024`, `844×390`, `1280×720`, `1920×1080` (jeweils Startbild, Hub, Stadtplan, Duelle, Schraubenbrett, Daumenstick, Finale).
- **Berührbare Ziele:** Auf `360×640` erreichten alle sichtbaren Schaltflächen auf Startbild, Teamwahl, Hub, Trophäenfach, Funkarchiv und Audiomenü mindestens `48 px` Höhe.
- **Speicherstände:** Beschädigtes JSON im Hauptspeicher stellt automatisch aus `-backup` wieder her (`Sicherung geladen`); blockierter `localStorage` wechselt sauber in den Sitzungsmodus (`Nur für diese Sitzung`); ältere Spielstände (Regelversion 2/3 und Pilotstand) migrieren ohne Verlust von Siegen.

### Balancing- & Zeitverhalten-Prüfung (`tests/balance.mjs`, Regelversion 4)

- **Bildwiederholraten-Unabhängigkeit:** Identische Simulationsergebnisse bei `30 Hz`, `60 Hz` und `120 Hz` (fester 1/120-s-Simulationsschritt).
- **Referenztreue:** Level 1 startet auf dem dokumentierten Geburtstagsniveau aus `QUELLEN.md` und steigert sich monoton bis Level 12; alle drei Originalbretter auf Level 4 bleiben unverändert (`141`, `151`, `173`).
- **Bot-Matrix (je 5 Startwerte, erfahrener Bot ~220 ms Reaktion; zusätzlich Anfänger-Bot ~340 ms auf Level 1 und Level 4 Training):**
  - `Neon-Pong`: L1 `5/5` (34 s) · L4 `5/5` (39 s) · L8 `5/5` (43 s) · L12 `5/5` (108 s) · Anfänger L1/T4: OK
  - `Datenjagd`: L1 `4/5` (20 s) · L4 `3/5` (19 s) · L8 `4/5` (17 s) · L12 `4/5` (15 s) · Anfänger L1/T4: OK
  - `Reaktion`: L1 `5/5` (4 s) · L4 `5/5` (3 s) · L8 `5/5` (3 s) · L12 `5/5` (5 s) · Anfänger L1/T4: OK
  - `Energie-Stopp`: L1 `5/5` (10 s) · L4 `5/5` (10 s) · L8 `5/5` (12 s) · L12 `5/5` (12 s) · Anfänger L1/T4: OK
  - `Schnellzieher`: L1 `5/5` (11 s) · L4 `5/5` (13 s) · L8 `5/5` (19 s) · L12 `5/5` (21 s) · Anfänger L1/T4: OK
  - `Brokkoli-Alarm`: L1 `5/5` (24 s) · L4 `5/5` (29 s) · L8 `5/5` (31 s) · L12 `5/5` (31 s) · Anfänger L1/T4: OK
  - `Balance-Akt`: L1 `5/5` (20 s) · L4 `5/5` (22 s) · L8 `5/5` (26 s) · L12 `5/5` (34 s) · Anfänger L1/T4: OK
  - `Code-Echo`: L1 `3/4/4/5/6` · L4 `4/5/5/5/6` · L8 `4/5/6/7/7` · L12 `5/6/7/8/9` (letzte Folge rückwärts)

## 2 · Ausstehende echte Spielversuche (manuell)

Automatisierte Tests ersetzen keine echten Geräte- und Menschenversuche. Folgende Punkte sind vor oder in Welle 6 manuell gegenzuprüfen:

1. **Echte Endgeräte (Android & iPhone / Safari & Chrome):** Haptik des Daumensticks, Gummispannen per Fingerzug auf dem Schraubenbrett, Audio-Freigabe nach dem ersten Tipp, Gerätedrehung und Offline-Wiedereinstieg über Homescreen/Tab.
2. **Subjektiver Spieltest mit Jugendlichen (Level 1, 4, 8, 12 & schwere Netze):** Prüfen, ob Level 1 ohne Erklärung von außen verständlich bleibt, ob die Anstiegskurve bis Level 12 motiviert und wie sich die 6×6- und 7×7-Netze zeitlich anfühlen.
3. **Hörprobe über Lautsprecher und Kopfhörer:** Lautstärkeverhältnis zwischen Musik-Absenkung, den 33 Sprachclips (E.L.E.V.E.N. und Zentrale) und den Web-Audio-Effekten im Wohnzimmer/Kinderzimmer prüfen.
4. **Live-Adresse & Druck-QR (Welle 6):** Endgültige HTTPS-Adresse im frischen Browser bis zum ersten Sieg, erneutem Scan und Aktualisierung mit erhaltenem Spielstand prüfen.
