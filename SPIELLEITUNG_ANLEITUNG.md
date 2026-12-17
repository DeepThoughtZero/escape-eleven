# Nur für die Spielleitung · Welle 0

Spielprobe mit Lösungen. Start und Tests stehen in der [README](README.md). Über die Kopfzeile lässt sich der Synthesizerton abschalten. Ein Team auswählen und eine Mission antippen. Pause oder Escape bietet Fortsetzen, Neustart und Rückkehr. Beim Verlassen bleibt der letzte Brettzug gespeichert. Auf demselben Gerät und im selben Browser das Netz erneut öffnen. Duelle beginnen neu. Der Profil-Schlüssel ist `escape-eleven:pilot`.

Code-Echo verwendet Tasten 1–6. In der höchsten Stufe wird die letzte Folge rückwärts abgefragt. Training gibt mehr Zeit und zwei zusätzliche Fehler. Beim roten Netz die Lösung unten spannen, 141 eingeben, ausleuchten und bergen. Mit Strom wird der erreichbare Teil angezeigt. Zahl wechselt zwischen Ziel und Restbedarf.

## Separater Signaltest unter `probe.html`

1. „Start“ drücken. Die markierten Kontakte antippen oder per Zahlentaste 1–9 wählen. Die Reihenfolge ist **5, 1, 8, 4, 6, 2**. Ein falscher Kontakt erhöht nur den Fehlerzähler.
2. Nach zwei Treffern mit Escape pausieren. Uhr und Eingaben müssen stehen. „Weiter“ und „Speichern“ drücken. Neu laden und „Laden“ wählen. Kontakt 8 muss aktiv sein.
3. „Schließen“ speichert und beendet den Versuch. „Laden“ führt zurück. Nach sechs Treffern ist der Versuch abgeschlossen. „Nochmal“ startet bei null.
4. Zum vollständigen Testreset in den Entwicklerwerkzeugen ausschließlich den Schlüssel `eleven-revanche:probe` unter Local Storage entfernen und neu laden. Bei „Nur für diese Sitzung“ sind Browserdaten blockiert oder unlesbar. Kein Weiterspielen nach Neuladen erwarten. Bei leerem Spielfeld die HTTP-Adresse statt der HTML-Datei öffnen und JavaScript prüfen.

## Brettprobe für die Entwicklung

Die drei Geburtstagslösungen sind CODE RED 14/1 → 141 → GRID-84, SUBZERO 15/1 → 151 → GRID-62 und MATRIX RUNNERS 17/3 → 173 → GRID-48. Die erste Zahl zählt alle Gummis, die zweite alle Doppelstrecken.

Der [Meisterplan](site/content/master.json) ist eine Datenprobe für die nächste Produktionsphase. 7×7 Schrauben, 29 Zahlenscheiben, 31 Leitungen, 2 Doppelstrecken. Noch keine Brettoberfläche. `python3 -B tools/verify.py` prüft alle vier Pläne. `python3 -B tools/search.py` reproduziert den Kandidaten mit Startwert 1211, Index 67. Die Bewertung beträgt 60 Punkte und enthält 17 Widerspruchsschritte. Wie sich diese Schwierigkeit für Kinder anfühlt, bleibt im Spieltest zu prüfen.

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
