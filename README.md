# Escape Eleven · Die Revanche

**Öffentliches Repository.** Vor jedem Commit sind die [Datenschutz- und Prüfregeln](AGENTS.md) verbindlich. Der gesamte Verlauf ist als öffentlich zu behandeln.

**Welle 3** · Die Stadt hat 132 Missionen, eine eigene Netzwerkstatt, Wochenaufträge, Trophäen, ein dreiteiliges Finale und Meisterserien. Sieben Siege öffnen den nächsten Bezirk. Level 4 ist die Geburtstagsakte. Die erste gewonnene Mission schaltet den Titel Funkenjäger frei. „Funk starten“ aktiviert die Begrüßung. Der Ton lässt sich vor dem Einstieg abschalten. Die Musik hat einen eigenen Schalter. Bei reduzierter Bewegung bleibt die Stadt ein Standbild.

## Lokal ausprobieren

Im Stammverzeichnis des Repositorys ausführen

```sh
python3 -m http.server 8780 --bind 127.0.0.1 --directory site
```

[Spiel öffnen](http://127.0.0.1:8780/). Mit Strg+C beenden. Nur `site/` gehört ins Web. Der Prototyp verwendet JavaScript-Module und benötigt HTTP auf localhost oder HTTPS. Kein Build, keine Paketinstallation für das Spiel, keine Verbindung zur Party. In Settings → Pages „GitHub Actions“ wählen. Der Workflow veröffentlicht nur `site/` bei Änderungen daran auf `main` oder per manuellem Start auf `main`.

## Tests aus diesem Ordner

```sh
node tests/runtime.mjs
node tests/campaign.mjs
node tests/games.mjs
python3 -B tools/boards.py
python3 -B tools/verify.py
python3 -B tools/search.py
bash tests/browser.sh
```

Node 22 und Python 3 verwenden. Der Browsercheck braucht Playwright mit Chromium. Playwright lokal bereitstellen und bei Bedarf `ELEVEN_CHROME` setzen. Der Test startet seinen eigenen temporären Server unter einem Projekt-Unterpfad und schreibt Kontrollbilder ins temporäre Systemverzeichnis. Er prüft Layout und Spielablauf in Chromium bei sechs Fenstergrößen. Die Prüfung mit einem echten Handy steht aus. Die Simulationen in `tests/games.mjs` prüfen Sieg und Niederlage pro Duellstufe. `tools/boards.py` prüft beide Lösungszähler, Eindeutigkeit, Symmetrien und Regelprotokolle und erneuert Katalog und [Lösungsheft](NETZE.md).

## Spielvertrag v2

- **Zuständigkeiten.** `site/app/runtime.js` verwaltet Zeit und Versuch. `main.js` ist der Testhost für Oberfläche, Eingaben, Ereignisse und Speicher. Spiele in `site/games/` greifen weder auf Profile noch auf localStorage zu. `pulse.js` zeigt den vollständigen Ablauf. Das Spiel liefert nur Daten. Darstellung und Audio können unabhängig ausgetauscht werden.
- **Erzeugung.** `session({create, missionId, attemptId, seed, mode, onEvent, audio, now, elapsed, snapshot})`. Stabile Missions-ID, neue Versuchs-ID je neuem Durchlauf, bei Fortsetzung dieselbe ID. Startwert als vorzeichenlose 32-Bit-Zahl. Modi `regular`, `training`, `guest`. Zeit in Millisekunden. `audio.play?.(id)` ist optional. Der separate Signaltest unter `probe.html` bleibt stumm.
- **Spielinstanz.** `create({missionId, attemptId, seed, mode, rules, clock, signal, event, finish, audio})` gibt `start(snapshot)`, `input(action)`, `pause()`, `resume()`, `destroy()` und optional `snapshot()` zurück. Spielaktionen werden nur im laufenden Zustand zugestellt. Beim Signaltest ist die Aktion ein Index 0–8. Spielzeit ausschließlich über `clock()`. Abbruchsignal für Listener verwenden und Timer, Animationen und Töne im Aufräumen beenden. Zwischenstände sind JSON-Daten und werden vom jeweiligen Spiel validiert.
- **Host.** `start → running ⇄ paused → running → finished`. `close()` ist aus jedem Zustand möglich. `save()` fragt im laufenden oder pausierten Zustand einen Zwischenstand ab. Der Host pausiert bei Fokusverlust und speichert bei Pause und vor dem Schließen. `finish('win'|'loss', metrics, aids)` beendet den Versuch genau einmal. Abbruch gibt kein Ergebnis. Späte Meldungen werden ignoriert. Die Kampagne dedupliziert zusätzlich nach Versuchs-ID.
- **Ereignisse.** Jedes Ereignis enthält die Identität, Regelversion, aktive Gesamtzeit und Nutzdaten. `start`, `pause`, `resume`, `close` senden leere Nutzdaten. `event(name,data)` erzeugt `cue` mit Name und Daten. `checkpoint` trägt `snapshot`. Beispiel für `result`

```json
{"missionId":"probe.pulse","attemptId":"test","seed":4,"mode":"regular","rules":2,"elapsed":342,"type":"result","payload":{"outcome":"win","metrics":{"step":6,"errors":0},"aids":[]}}
```

- **Versionen.** Bei Änderungen an Simulation, Startwertverarbeitung, Eingaberegeln oder Wertung `RULES` erhöhen. Vergleich nur für identische Regelversion, Mission, Modus und Startwert. Bei Änderungen am Speicherformat `SCHEMA` erhöhen. Die Probe speichert das letzte Checkpoint- oder Ergebnisereignis mit zusätzlichem `schema` unter `eleven-revanche:probe`. Nur passende Checkpoints laden. Unlesbare Daten oder Speicherfehler schalten auf Sitzungsspeicher. Die Kampagne nutzt eigene versionierte Plätze und je eine Sicherung. Testdaten nie als Kampagnenstand übernehmen.

## Übergabe

[Konzept und Wellen](KONZEPT.md) · [Inventur und Regelwerte](QUELLEN.md) · [Testanleitung und Lösungen](SPIELLEITUNG_ANLEITUNG.md)

Drei lokale Profile sind verfügbar. Der erste Platz übernimmt den gültigen Pilotstand beim ersten Speichern. Ein alter Sieg im separaten Schlussnetz zählt nicht als Finale. Vergleiche laufen über Codes im URL-Fragment. Keine Spielstände, Kennungen oder Messwerte im Link. Der Webhost erhält die üblichen Seitenabrufe. Offline-Cache und endgültige Sprachfassung des Finales stehen noch aus. Persönliche Druckdaten bleiben außerhalb des Projekts.

## Lizenz

Der eigene Quellcode und die zugehörige Dokumentation stehen unter der [MIT-Lizenz](LICENSE). Bild-, Video- und Sprachdateien sind von dieser Lizenz ausgenommen. Siehe [Medienverzeichnis](QUELLEN.md). Für die eingebetteten Schriftarten gelten die mitgelieferten SIL Open Font Licenses für [Rajdhani](site/assets/fonts/OFL-Rajdhani.txt) und [Share Tech Mono](site/assets/fonts/OFL-ShareTechMono.txt).
