# Nur für die Spielleitung · Welle 3

Spielprobe mit Lösungen. Start und Tests stehen in der [README](README.md). „Funk starten“ beginnt die Ansage, „Weiterspielen“ öffnet den letzten Level. Ton schaltet alle Audiospuren, Musik nur den Synthesizer. Bei blockierten Medien bleiben die Texte und das Standbild verfügbar. Der Start eines Duells stoppt den laufenden Spruch. Ein Team auswählen und eine Mission antippen. Pause oder Escape bietet Fortsetzen, Neustart und Rückkehr. Beim Verlassen bleibt der letzte Brettzug gespeichert. Auf demselben Gerät und im selben Browser das Netz erneut öffnen. Duelle beginnen neu. Die drei Symbole auf dem Startbild verwalten getrennte Plätze. Ein gültiger Pilotstand wandert automatisch in den ersten Platz.

Code-Echo verwendet Tasten 1–6. Ab Stufe 9 wird die letzte Folge rückwärts abgefragt. Training gibt mehr Zeit und zwei zusätzliche Fehler. Beim roten Netz die Lösung unten spannen, 141 eingeben, ausleuchten und bergen. Mit Strom wird der erreichbare Teil angezeigt. Zahl wechselt zwischen Ziel und Restbedarf.

## Separater Signaltest unter `probe.html`

1. „Start“ drücken. Die markierten Kontakte antippen oder per Zahlentaste 1–9 wählen. Die Reihenfolge ist **5, 1, 8, 4, 6, 2**. Ein falscher Kontakt erhöht nur den Fehlerzähler.
2. Nach zwei Treffern mit Escape pausieren. Uhr und Eingaben müssen stehen. „Weiter“ und „Speichern“ drücken. Neu laden und „Laden“ wählen. Kontakt 8 muss aktiv sein.
3. „Schließen“ speichert und beendet den Versuch. „Laden“ führt zurück. Nach sechs Treffern ist der Versuch abgeschlossen. „Nochmal“ startet bei null.
4. Zum vollständigen Testreset in den Entwicklerwerkzeugen ausschließlich den Schlüssel `eleven-revanche:probe` unter Local Storage entfernen und neu laden. Bei „Nur für diese Sitzung“ sind Browserdaten blockiert oder unlesbar. Kein Weiterspielen nach Neuladen erwarten. Bei leerem Spielfeld die HTTP-Adresse statt der HTML-Datei öffnen und JavaScript prüfen.

## Level 4 und Netzlösungen

Die drei Geburtstagslösungen sind CODE RED 14/1 → 141 → GRID-84, SUBZERO 15/1 → 151 → GRID-62 und MATRIX RUNNERS 17/3 → 173 → GRID-48. Die erste Zahl zählt alle Gummis, die zweite alle Doppelstrecken.

Der [Meisterplan](site/content/master.json) ist eine separate technische Referenz aus der Vorstudie. 7×7 Schrauben, 29 Zahlenscheiben, 31 Leitungen, 2 Doppelstrecken. `python3 -B tools/verify.py` prüft alle vier Pläne. `python3 -B tools/search.py` reproduziert den Kandidaten mit Startwert 1211, Index 67. Die Bewertung beträgt 60 Punkte und enthält 17 Widerspruchsschritte. Wie sich diese Schwierigkeit für Kinder anfühlt, bleibt im Spieltest zu prüfen.

### Lösungswege als fertige Netze

Einfacher Strich bedeutet eine Leitung, doppelter Strich zwei. Punkte ohne Zahl sind leer.

#### CODE RED

```text
2─3─3─2
│·│·│·│
2·2·2·2
│·│·│·│
1·1·1·3
······║
1─────3
```

#### SUBZERO

```text
··2─3─1
··│·│··
1─4─4─1
··│·│··
1·│·1·1
│·│···│
3═4─2─2
```

#### MATRIX RUNNERS

```text
··1·3═3
··│·│·│
4═5─2·1
║·│····
3·3─2─1
│·│····
1·2─2─1
```

#### Meisterprobe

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

## Stadt und Werkstatt

Über „Karte“ zum Level springen oder die Liste verwenden. Sieben verschiedene Siege öffnen das nächste Level, elf bringen Gold. Die Geburtstagsakte ist von Anfang an frei und zählt später mit. Ein Häkchen zeigt einen regulären Sieg, ein Plus einen Sieg mit Hilfe, ein Kreispfeil einen Zwischenstand. Training und Tipps zählen für die Karte. Ein regulärer Sieg wertet einen unterstützten auf. In Menü → Werkstatt öffnen zwei gelöste Netze einer Stufe die nächsten drei, unabhängig von der Kampagne.

**Vergleich.** Nach einem regulären Sieg den Code vorlesen oder „Link“ wählen. Menü → Code eingeben startet dieselbe Aufgabe als Gastprobe. Nur die gleiche Regelversion, Aufgabe, Eingabeart und den gleichen Startwert vergleichen. Gastproben verändern die Karte nicht. Menü → Woche zeigt die Dreieraufgabe mit Archiv ab der ersten Kalenderwoche 2026. Ab Montag gibt es drei neue Aufgaben. Drei Siege ohne Hilfe in derselben Woche des Archivs ergeben eine Medaille, auch wenn sie später erspielt werden.

**Licht an!** Nach sieben Siegen auf jeder Platine über das Menü starten. Rot lädt den Generator mit Energie-Stopp, Blau sendet Code-Echo, Grün verbindet das separate Schlussnetz. Die ersten beiden Aufgaben auf Stufe 4 haben Training, die letzte hat Tipps. Jede Etappe speichert ihren Abschluss. Über das Menü lässt sich danach die Enthüllung erneut aufrufen, bei 132 regulären Siegen mit zusätzlichem Schlussdialog. Die Meisterserie speichert zwischen den Aufgaben. Zwei Duelle und ein Netz ohne Hilfe erhöhen die Serie und die Klasse bis 12. Eine Niederlage setzt die Serie zurück, der Rekord bleibt.

**Profile.** Unter Menü → Profile oder über das Symbol auf dem Titelbild wechseln. Export sichert nur den aktuellen Platz als lokale Datei. Import prüft Format und Größe, zeigt eine Vorschau und ersetzt nach Bestätigung den gewählten Platz. Das löscht auch dessen alte Sicherung. Private Fenster, andere Browser und andere Webadressen teilen keinen Stand. Bei „Nur für diese Sitzung“ vor dem Verlassen exportieren. Bei „Sicherung geladen“ den wiederhergestellten Stand prüfen. Die abschließenden Funksprüche liegen zunächst als Text vor.

| Duell | Bedienung und Ziel |
|---|---|
| Neon-Pong | Links abwehren. Stick hoch oder runter, der Ausschlag regelt das Tempo. Alternativ ↑ ↓, W/S oder Ziehen. Je nach Level 3, 5 oder 7 Punkte. |
| Datenjagd | Stick in vier Richtungen, Pfeiltasten oder WASD. Loslassen des Sticks stoppt die Bewegung. Sammle alle Pakete. Rauten schützen kurz, ab Level 6 schaltet S auf dem Feld Abkürzungen um. Drei Leben. |
| Reaktion | Helle Felder antippen oder Feldtaste drücken. Ab Level 6 muss das Symbol zur Anzeige passen. 5 bis 16 Punkte vor Eleven. |
| Code-Echo | Folge mit 1–6 oder Antippen wiedergeben. Drei Fehler beenden die Runde. |
| Energie-Stopp | Leertaste oder Knopf halten und im Ziel loslassen. 2 bis 7 Treffer vor dem dritten Fehler. |
| Schnellzieher | Leertaste oder FEUER bei Grün, ab Stufe 7 zusätzlich Symbol vergleichen. Wer zuerst 2 bis 5 Punkte hat, gewinnt. |
| Brokkoli-Alarm | A/D, ← → oder Ziehen. 10 bis 40 Chips fangen. Gold zählt doppelt, drei Brokkoli beenden die Runde. |
| Balance-Akt | A/D, ← → oder Ziehen. Den Balken durch Stabilität in der Mitte füllen. Drei Abstürze beenden die Runde. |

**Schraubenbrett.** [Alle 37 Lösungen mit Prüfdaten](NETZE.md). Die Spalten heißen von links nach rechts A bis G, die Reihen von oben nach unten 1 bis 7. Eine Verbindung durch Antippen beider Schrauben, Ziehen oder Pfeiltasten und Enter ändern. Ist der Kontakt voll, entfernt die nächste Verbindung die Gummis dieser Strecke. Lupe vergrößert die Ansicht. Zum Verschieben bei aktiver Lupe zwischen den Schrauben wischen. Mit ↶ und ↷ korrigieren. Strom zeigt ab der markierten Schraube das verbundene Teilnetz. Tipp dreimal aufrufen für Prinzip, Stelle und konkreten Schritt. Die drei Originale haben ein Zahlenschloss, die anderen öffnen direkt das Lichtfenster. Zum Abschluss alles ausleuchten und bergen.

Bei Speicherproblemen bleibt die Sitzung spielbar. Für einen Profilreset unter Profile → Reset den Platz prüfen und „Löschen“ bestätigen. Bei einer Unterbrechung pausiert das Spiel, Echtzeitduelle beginnen nach einem Neuladen neu.
