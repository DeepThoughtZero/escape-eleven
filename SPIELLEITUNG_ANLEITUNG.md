# Nur für die Spielleitung · Anleitung & Lösungen

Eigenständige Betriebsanleitung für **Escape Eleven · Die Revanche** (Stand Welle 6). Lokalstart und automatisierte Tests stehen in der [README](README.md), die technischen Prüfdaten im [Testbericht](TESTBERICHT.md) und Hinweise zu Veröffentlichung, Aktualisierung und Rückweg in [RELEASE.md](RELEASE.md).

## 1 · Start, Ton, Offline-Betrieb und Bedienung

- **Einstieg.** Auf dem Startbild startet **„Funk starten“** die Begrüßung mit Sprache, Musik und Untertiteln; **„Leise spielen“** startet sofort stumm. Beim Weiterspielen gibt es 20 Begrüßungen. Bei einem offenen Netz greifen acht eigene Sprüche, der Untertitel nennt Netz und Level. Zur Teamwahl gibt es fünf Dialoge, beim ersten Mal immer den Kuchenwitz.
- **Abwechslung.** Pro Anlass spielt das Spiel alle Varianten in zufälliger Reihenfolge durch. Auch über die Grenze zweier Durchläufe wiederholt sich kein Spruch direkt. Der Browser merkt sich die Auswahl je Profil separat vom Spielstand. Ein Reset oder Import startet die Auswahl neu. Ohne Browserspeicher gilt sie bis zum Neuladen. Das Funkarchiv behält die Originalfassungen.
- **Kurze Revanche.** Nach der Teamwahl öffnet „Ersten Auftrag spielen“ das Mini-Netz des gewählten Teams. Oben die beiden linken Zahlen verbinden. Bei MATRIX RUNNERS braucht die 3 zusätzlich zwei Gummis nach unten. Mit den Pfeiltasten springt der Fokus von Zahl zu Zahl, Enter wählt aus. Es folgen Code-Echo und Schnellzieher mit eigenem Schlussfunk. Alle drei Siege zählen für Level 1. Unter Menü → Kurze Revanche geht es mit der ersten noch offenen Aufgabe weiter. „Alle Missionen“ führt zur Übersicht des aktuellen Levels.
- **Geräteprobe vor dem Verteilen.** Karte in Originalgröße drucken, mit der Kamera scannen und in Safari oder Chrome öffnen. Nach „Funk starten“ Ton prüfen. Ohne Erklärung die Zeit bis zur ersten eigenen Verbindung messen (Ziel unter einer Minute). Ziehen und Antippen ausprobieren, einen Sieg holen, erneut im selben Browser scannen und offline neu laden. Den Test auf iPhone und Android getrennt durchführen.
- **Duellfunk.** Im Briefing spricht E.L.E.V.E.N. Nach dem Sieg gratuliert der Crew-Chef, dann folgt ihre Ausrede. Bei einer Niederlage feuert der Chef dich an. Ab der dritten Niederlage in Folge spricht er allein. Beide Texte stehen sofort da. Jede Auswahl beendet den Funk direkt.
- **Audio & Anzeige (Menü → Audio & Anzeige).** Gesamtton, Funk-Stimmen, adaptive Synth-Musik und Soundeffekte lassen sich getrennt ein- und ausschalten. Der **datenarme Modus** ersetzt den Hintergrundfilm durch das Standbild. Bei `prefers-reduced-motion: reduce` bleiben Film, Partikel und Kamerafahrten automatisch aus. Bei fehlenden oder blockierten Medien bleiben Standbild und sämtliche Funktexte vollständig nutzbar.
- **Animierte Spiele.** Jedes Duell hat eine eigene Kulisse mit Funken, Blitzen und Kamerawackeln; bei Matchball leuchtet der Rand golden. Nach dem letzten Treffer läuft knapp eine Sekunde Finale, dann erscheint das Ergebnis (gespeichert ist es sofort). Auf schwachen Geräten sinkt die Effektmenge von selbst. „Bewegung reduzieren“ im Betriebssystem schaltet Wackeln, Blitze und Funken ab. Regeln und Schwierigkeit sind unverändert.
- **Filme und große Momente.** Teamfiguren, Missionen und Ergebnisse zeigen kurze Filme. Teamwahl und Levelaufstieg füllen rund drei Sekunden den Bildschirm; Tippen oder eine beliebige Taste überspringt sie. Der datenarme Modus zeigt überall Standbilder, bei reduzierter Bewegung entfallen auch die großen Momente. Offline erscheinen ebenfalls Standbilder.
- **Pause & Unterbrechung.** `Escape`, „Pause“, Tab-Wechsel oder Sperrbildschirm pausieren die Simulation sofort. Beim Fortsetzen von Echtzeitduellen zählt ein kurzer 3-2-1-Countdown ein (bei reduzierter Bewegung direkt). Schraubenbretter speichern jeden Zug automatisch; Echtzeitduelle starten nach einem Neuladen ohne Niederlage neu.
- **Offline-Betrieb & Aktualisierung.** Beim ersten Aufruf über HTTP/HTTPS puffert der projektbezogene Service Worker (`site/sw.js`) den kompletten Spielkern, die Schriften und die Startbilder im Cache dieses Pfads (unter 900 KB komprimiert). Danach startet und läuft das Spiel auch ohne Netzverbindung. Sprachclips und Tagesansicht werden bei Abruf mitgepuffert. Steht eine neue Version bereit, erscheint zwischen Partien im Kopf die Taste **„↻ Update“** – laufende Duelle werden niemals unterbrochen.

## 2 · Kampagne, Werkstatt, Wochenarchiv und Vergleich

- **Stadtplan & Fortschritt.** 12 Bezirke mit je 11 Aufgaben (8 Duelle + 3 Schraubenbretter = 132 Missionen). Sieben verschiedene Siege pro Bezirk öffnen den nächsten, alle elf vergolden ihn. Die Kampagne beginnt auf Level 1. Die Originalbretter folgen nach je sieben Siegen in Level 1 bis 3. Frühere Siege bleiben erhalten. Symbole: `✓` regulärer Sieg, `＋` Sieg mit Hilfe, `↻` gespeicherter Brett-Zwischenstand. Ein regulärer Sieg wertet einen unterstützten Sieg auf.
- **Fairness & Hilfe.** Nach einer Niederlage stehen „Nochmal“ und „Zentrale“ zur Wahl. Unterstützte Siege schalten die Karte frei; Rekorde, Vergleichscodes, Wochenmedaillen und Meisterserien zählen nur ohne Hilfe.
- **Netzwerkstatt (Menü → Werkstatt).** Zwei gelöste Netze einer Stufe öffnen die nächsten drei Netze unabhängig vom Kampagnenstand. Nach allen 36 gelösten Netzen folgt ein eigener Werkstatt-Abspann der Zentrale.
- **Gastprobe & Vergleichscodes.** Nach einem regulären Sieg zeigt die Ergebnistafel einen kurzen Code (z. B. `E4-08-ECHO-...`) sowie **„Link“** mit URL-Fragment (`#...`). Im Link stehen weder Namen noch Spielstände. Über **Menü → Code eingeben** spielen Freunde exakt dieselbe Aufgabe und Startfolge als Gastprobe ohne Kartenänderung. Nur Ergebnisse gleicher Regelversion, Aufgabe, Eingabeart und gleichen Startwerts direkt vergleichen.
- **Wochenarchiv (Menü → Woche).** Jede Kalenderwoche ab KW 1/2026 bietet eine für alle gleiche Dreieraufgabe. Frühere Wochen bleiben im Archiv spielbar. Drei reguläre Siege in derselben Woche bringen eine Wochenmedaille.

## 3 · Trophäen, Freischaltungen und Funkarchiv

Über **Menü → Trophäen** sind alle 12 Auszeichnungen mit Fortschritt und dem nächsten erreichbaren Ziel sichtbar. Verdiente Effekte lassen sich dort einzeln aktivieren oder abschalten:

| Trophäe | Auslöser | Freischaltung |
|---|---|---|
| Funkenjäger | Erste Mission gewonnen | Titel |
| Krümeljäger | Erstes Duell gewonnen | Geheimaufnahme „Toaster-Training“ im Funkarchiv |
| Komet | Neon-Pong ohne Gegentor | Roter Kometenschweif im Pong |
| Eiskristall | Code-Echo fehlerfrei | Eiskristall-Aura in Datenjagd & Balance |
| Drahtgitter | Ein Originalnetz (Level 4) ohne Tipp | Grüne Drahtgitter-Stadt (umschaltbar) |
| Sicherung sitzt | Alle drei Originalnetze (Level 4) gelöst | Taschenlampenansicht der Stadt (umschaltbar) |
| Gemüseverweigerer | Brokkoli-Alarm ohne Brokkoli gewonnen | Goldener Chip als Fängerdesign |
| Alle Frequenzen | Drei verschiedene Siege in allen drei Teamfarben | Dreistimmiges Teamthema im Musikmenü |
| Überstunden | Alle 11 Aufgaben auf Level 5 regulär | Stempel „SCHWERER ALS DIE FEIER“ |
| Netzarchitekt | Alle 36 Kampagnennetze gelöst | Werkstatt-Abspann im Funkarchiv |
| Die Zwölf | Finale „Licht an!“ abgeschlossen | Titelbild bei Tag (`day.webp`), Schlussfilm & Meisterserie |
| Kein Fenster dunkel | Alle 132 Missionen regulär gewonnen | Geheimer zweiter Schluss im Finale & Funkarchiv |

Über **Menü → Funkarchiv** lassen sich die Begrüßung, alle freigeschalteten Kapitel- und Trophäen-Funksprüche, der Schlussfilm und der geheime Schluss jederzeit erneut anhören und mitlesen.

## 4 · Finale „Licht an!“ und Meisterserie

Nach sieben Siegen auf allen 12 Bezirken startet über **Menü → Licht an!** das dreiteilige Finale (einzeln gespeichert):

1. **CODE RED** — Generator laden mit **Energie-Stopp** (Stufe 4).
2. **SUBZERO** — Startfolge senden mit **Code-Echo** (Stufe 4).
3. **MATRIX RUNNERS** — Stromkreis auf dem 37. separaten **Schlussnetz** schließen (Tipps verfügbar).

Anschließend folgt die Stadtenthüllung, bei der alle 12 Bezirke gemeinsam die **12** bilden, gefolgt vom Schlussfunk im Sonnenaufgang (mit Toaster-Pling und geheimem Geständnis bei 132 regulären Siegen). Danach ist die **Meisterserie** offen: fortlaufende Dreikämpfe aus zwei Duellen und einem geprüften Netz ohne Hilfe bis Klasse 12; eine Niederlage beendet nur die aktuelle Serie, der Bestwert bleibt erhalten.

## 5 · Die acht Duelle im Überblick

| Duell | Bedienung und Ziel |
|---|---|
| Neon-Pong | Links abwehren. Daumenstick hoch/runter (Ausschlag = Tempo), `↑ ↓`, `W/S` oder Ziehen. Je nach Level 5 oder 7 Punkte. |
| Datenjagd | Daumenstick in vier Richtungen (Loslassen stoppt), Pfeiltasten oder `WASD`. Alle Datenpunkte sammeln; die Geister bewegen sich auch im Stand. Große Power-Punkte machen sie kurz blau und harmlos. Ab Level 4 schaltet das S-Feld die Abkürzungen um. Die Taste S lenkt nach unten. Drei Leben. |
| Reaktion | Helle Felder antippen oder Feldtaste drücken. Ab Level 4 muss das Symbol zur Anzeige passen. 10 bis 16 Punkte vor Eleven. |
| Code-Echo | Folge mit `1–6` oder Antippen wiedergeben. Ab Level 9 letzte Folge rückwärts. Grün zeigt die geschaffte Runde und die nächste Folge an. Bei Rot kommt dieselbe Folge erneut. Der dritte Fehler beendet den Versuch. |
| Energie-Stopp | Leertaste oder Knopf halten und im gestreiften Ziel loslassen. 5 bis 7 Treffer vor dem dritten Fehler. |
| Schnellzieher | Der große Kreis ist die Feuertaste. Bei Grün direkt darauf tippen oder die Leertaste drücken. Ab Stufe 7 muss auch das Symbol zum Ziel passen. Wer zuerst 3 bis 5 Punkte hat, gewinnt. |
| Brokkoli-Alarm | `A/D`, `← →` oder Ziehen. 25 bis 40 Chips fangen; Gold zählt doppelt; drei Brokkoli beenden die Runde. |
| Balance-Akt | `A/D`, `← →` oder Ziehen. Den Balken durch Stabilität in der grünen Mitte füllen; Windfahnen warnen vor Böen. Drei Abstürze beenden die Runde. |

## 6 · Schraubenbrett und Lösungen

Alle **37 Netzlösungen mit Prüfdaten** stehen im [Lösungsheft Netze](NETZE.md). Spalten heißen von links nach rechts `A`–`G`, Reihen von oben nach unten `1`–`7`.

- **Bedienung.** Zwei benachbarte Zahlen in derselben Reihe oder Spalte antippen, verbinden oder mit Pfeiltasten + `Enter` schalten (1 Gummi → 2 Gummis → 0). `Lupe +` vergrößert große Bretter (verschieben durch Wischen zwischen den Schrauben). `↶` / `↷` korrigieren Züge. `Zahl` wechselt zwischen Sollzahl und Restbedarf.
- **Stromtest & Tipp.** `Strom` schickt einen Impuls durch die verbundene Komponente; isolierte Inseln werden gestrichelt markiert. `Tipp` erklärt stufenweise (1. Prinzip + bei Widerspruch direkter Rücksprung auf den **letzten lösbaren Stand**, 2. betroffene Schrauben, 3. konkrete Leitungszahl).
- **Schraubenbrett.** Eine Kachel pro Level zeigt das Team und die Anzahl gelöster Pläne. Ein angefangener Plan hat Vorrang, danach kommt der erste offene Plan in Teamreihenfolge. Plan 1 gehört zu CODE RED, Plan 2 zu SUBZERO und Plan 3 zu MATRIX RUNNERS. Jedes Team startet bei seinem Plan. Über Menü → Werkstatt sind einzelne Pläne wiederholbar.
- **Originalschlösser (Level 4).** Erst alle Gummis zählen, dann die Anzahl der Doppelstrecken anhängen:
  - **CODE RED:** 14 Gummis, 1 Doppelstrecke → **`141`** → `GRID-84`
  - **SUBZERO:** 15 Gummis, 1 Doppelstrecke → **`151`** → `GRID-62`
  - **MATRIX RUNNERS:** 17 Gummis, 3 Doppelstrecken → **`173`** → `GRID-48`

Das gelöste Brett bleibt beim Zählen sichtbar. Der Schloss-Tipp und die nach zwei Fehlern eingeblendete Lösung zählen auch nach dem Neuladen als Hilfe. Die Balken zeigen die Siege je Level. Unter „Ergebnisdetails“ stehen die Messwerte. Der Sieg zählt zum Fortschritt, für Drahtgitter, Bestwert und Vergleich ist ein Durchgang ohne Hilfe nötig. Der Teamcode erscheint direkt nach dem Öffnen des Schlosses im Siegfenster. Außerhalb von Level 4 endet das Netzrätsel mit der letzten richtigen Verbindung.

### Lösungswege der Originalnetze & Meisterprobe

Einfacher Strich = 1 Leitung, doppelter Strich = 2 Leitungen, Punkt = leer.

#### CODE RED (`141` → `GRID-84`)

```text
2─3─3─2
│·│·│·│
2·2·2·2
│·│·│·│
1·1·1·3
······║
1─────3
```

#### SUBZERO (`151` → `GRID-62`)

```text
··2─3─1
··│·│··
1─4─4─1
··│·│··
1·│·1·1
│·│···│
3═4─2─2
```

#### MATRIX RUNNERS (`173` → `GRID-48`)

```text
··1·3═3
··│·│·│
4═5─2·1
║·│····
3·3─2─1
│·│····
1·2─2·1
```

#### Meisterprobe (Referenz aus `site/content/master.json`)

7×7 Schrauben, 29 Zahlenscheiben, 31 Leitungen, 2 Doppelstrecken, 60 Bewertungspunkte, 17 Widerspruchsschritte (`python3 -B tools/verify.py` und `tools/search.py` mit Startwert 1211, Index 67):

```text
··2───2─1····
··│··········
··2·1───3─3─2
··│·····│·│·│
1─4─────2·│·│
··│·······│·│
··2───2─3─2·│
········│···│
2───────2·2─3
│·········│·│
3───3·····│·2
│···║·····│·│
3═2·3─1·1─2·1
```

## 7 · Profile, Datensicherung, Fehlerhilfe und Signaltest

- **Profile (Menü → Profile oder Startbild).** Drei getrennte lokale Plätze (`⚡`, `◆`, `✦`). **Export** sichert den aktuellen Platz als JSON-Datei; **Import** prüft Format, Schema und Größe, zeigt eine Vorschau und ersetzt den Platz erst nach Bestätigung. Ältere Spielstände (Pilotstand v1 oder Regelversion 2/3) werden beim Laden automatisch übernommen, ohne Siege zu verlieren.
- **Reset.** Unter `Profile → Reset` den gewählten Platz prüfen und mit „Löschen“ bestätigen.
- **Statusmeldungen & Fehlerhilfe.**
  - *„Nur für diese Sitzung“*: Browserdaten sind gesperrt (z. B. privates Fenster). Vor dem Schließen per Export sichern.
  - *„Sicherung geladen“*: Ein beschädigter Hauptstand wurde aus der automatischen Sicherung wiederhergestellt; Fortschritt kurz prüfen.
  - *Leeres Spielfeld / kein Ton*: Immer über HTTP/HTTPS im normalen Browser öffnen (nicht als `file://` und nicht im eingeschränkten QR-Vorschaufenster) und oben rechts Ton/Musik prüfen.
- **Separater Signaltest (`probe.html`).** Reihenfolge **5, 1, 8, 4, 6, 2** per Klick oder Tasten `1–9`; Escape pausiert, „Speichern“/„Laden“ prüft den Checkpoint unter `eleven-revanche:probe`.
