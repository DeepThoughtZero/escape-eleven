# Veröffentlichung, Aktualisierung und Rückweg (Welle 6)

Dieses Dokument beschreibt die öffentliche Dateiliste, die Auslieferung des eigenständigen GitHub-Pages-Pakets (`site/`), den sicheren Aktualisierungsablauf und den Rückweg (Rollback) für **Escape Eleven · Die Revanche**.

- **Live-Adresse:** `https://deepthoughtzero.github.io/escape-eleven/`
- **Auslieferungsquelle:** Ausschließlich der Ordner `site/` aus dem Branch `main` über `.github/workflows/pages.yml`.

## 1 · Öffentliche Dateiliste und Pages-Paket

Das Repository enthält ausschließlich öffentliche, datenschutzgeprüfte Inhalte. Über GitHub Pages wird nur `site/` veröffentlicht:

- `site/index.html`, `site/probe.html`, `site/sw.js` — Einstieg, separater Signaltest und projektbezogener Offline-Service-Worker.
- `site/app/` — Spielkern, Stadtkarte, Profile, Kampagne, Mediensteuerung und Gestaltung.
- `site/content/` — 37 geprüfte Netzpläne (`plans.js`), Sprecherbuch (`lines.js`) und 7×7-Referenz (`master.json`).
- `site/games/` — Alle acht Duelle, das Schraubenbrett und der Signaltest.
- `site/assets/fonts/` — Lokale Schriftarten (`Rajdhani`, `Share Tech Mono`) samt vollständigen SIL-OFL-Lizenztexten.
- `site/assets/show/` — 17 geprüfte Grafiken, 22 stumme Filme (Stadt, Maschinenauge, Teamfiguren, Spielmotive, Sonnenaufgang) und 150 vorproduzierte Sprachclips (`*.mp3`), alle einzeln mit SHA-256 in `tools/privacy.py` (`REVIEWED`) freigegeben.

Nicht Bestandteil des Webpakets sind Dokumentation (`*.md`), Werkzeuge (`tools/`), Tests (`tests/`) und Git-Konfiguration. Private Druckdaten, Rohmedien und Sperrlisten liegen vollständig außerhalb dieses Repositorys.

## 2 · Pflichtprüfungen vor jeder Veröffentlichung

Vor jedem Push auf `main` im Repository-Stamm ausführen:

```sh
python3 -I -B tools/privacy.py scan
python3 -B tests/privacy.py
python3 -B tools/release.py
node tests/runtime.mjs
node tests/dispatch.mjs
node tests/rotation.mjs
node tests/campaign.mjs
node tests/games.mjs
node tests/balance.mjs
python3 -B tools/boards.py
python3 -B tools/verify.py
bash tests/browser.sh
```

Die Browserprüfung lässt sich aufteilen und parallel starten: `bash tests/browser.sh entry` sowie `show`, `play`, `qa` und `probe`.

`tools/release.py` prüft dabei automatisch:

1. **Paketgrenzen & Integrität:** Keine Symlinks, keine versteckten Dateien, keine ungetrackten Dateien in `site/`, nur erlaubte Dateiendungen, exakte SHA-256-Übereinstimmung aller `REVIEWED`-Medien und Schriften.
2. **Eigenständigkeit & Sicherheit:** `no-referrer`, Content-Security-Policy (`default-src 'self'`, `connect-src 'none'`), keine externen `http://`/`https://`-URLs und keine wurzelabsoluten Pfade in `site/`.
3. **Offline-Cache & Budget:** Vollständige `CORE`-Liste in `site/sw.js` gegen alle Laufzeitdateien und Einhaltung des Startpaket-Budgets (≤ 1.500 KB gzip).
4. **Sprachclips & Verlauf:** Alle 150 Clips aus `site/content/lines.js` vorhanden und freigegeben; Git-Verlauf ausschließlich mit neutraler Repository-Identität.

Zusätzlich führt `.github/workflows/pages.yml` vor jedem `upload-pages-artifact` automatisch `python3 -B tools/release.py --ci` aus.

## 3 · Aktualisierung (Update-Ablauf)

1. Änderungen umsetzen und lokal testen.
2. Bei jeder Änderung an Dateien unter `site/` die Konstante `VERSION` in `site/sw.js` um eins erhöhen (z. B. `eleven-revanche-v7` → `eleven-revanche-v8`).
3. Bei Regel- oder Schemaänderungen die Migration in `site/app/campaign.js` und `site/app/profiles.js` vorwärtskompatibel halten, damit bestehende `localStorage`-Spielstände niemals verloren gehen.
4. Datenschutzprüfung (`tools/privacy.py scan` → `approve`) durchführen, committen und direkt auf `main` pushen (`git push origin main`).
5. GitHub Actions baut und veröffentlicht das neue `site/`-Artefakt auf `https://deepthoughtzero.github.io/escape-eleven/`.
6. Zurückkehrende Browser laden den neuen Service Worker im Hintergrund und blenden zwischen Partien die Taste **„↻ Update“** ein. Laufende Duelle werden niemals unterbrochen; beim Antippen lädt die neue Version sauber mit erhaltenem Spielstand.
7. Nach Abschluss des Workflows die Live-Adresse prüfen:

```sh
node tests/live.cjs
```

## 4 · Rückweg (Rollback)

Falls nach einer Veröffentlichung auf der Live-Adresse ein Fehler auftritt, erfolgt der Rückweg **ohne Force-Push** über einen regulären Revert-Commit auf `main`:

1. Den betroffenen Commit ermitteln (`git log -n 10 --oneline`).
2. Sicher rückgängig machen:

```sh
git revert --no-commit <COMMIT_SHA>
```

3. Falls Dateien unter `site/` betroffen waren, `VERSION` in `site/sw.js` **erneut um eins erhöhen** (nicht auf die alte Zahl zurücksetzen). So erkennen Browser mit dem fehlerhaften Cache zuverlässig den Rückweg als neue Version und ersetzen den Cache über **„↻ Update“**.
4. Sicherstellen, dass bereits geschriebene `localStorage`-Spielstände lesbar bleiben (keine gespeicherten Felder verwerfen, unbekannte neuere Versionen geordnet behandeln).
5. Prüfungen (`tools/release.py`, `tools/privacy.py scan`, `tests/browser.sh`) ausführen, mit `tools/privacy.py approve` freigeben, committen und auf `main` pushen.
6. Nach Abschluss des Pages-Deployments mit `node tests/live.cjs` verifizieren, dass die Live-Adresse wieder fehlerfrei läuft und bestehende Spielstände erhalten bleiben.

## 5 · Live-Abnahme

`node tests/live.cjs` prüft die veröffentlichte Adresse automatisiert in einem frischen Browserprofil:

- HTTP 200 ohne JS-Fehler und ohne fehlgeschlagene Abrufe (`360×640` Touch und `1280×720` Desktop).
- Erstspiel vom Startbild bis zum ersten Sieg am Schraubenbrett in Level 1 und zum Vergleichscode.
- Simulierter erneuter QR-Scan in einem neuen Tab mit erhaltenem Spielstand (`1/132 Siege`).
- Offline-Neuladen direkt auf der Live-Origin über den aktiven Service Worker.
- Gastprobe über einen Vergleichslink mit URL-Fragment (`#...`) in einem separaten Profil.

Die ergänzende manuelle Endgeräte-Prüfung (physischer QR-Scan auf Android und iPhone, Haptik und Raumton) ist im [Testbericht](TESTBERICHT.md) separat dokumentiert.
