# Spielregeln und öffentliche Quellen

Die folgende Tabelle dokumentiert die Referenzwerte der acht Duelle. Produktionslisten und Rohmaterial gehören nicht in dieses Repository.

## Geburtstagsniveau als Referenz für Level 4

Erster Versuch auf normaler Stufe. Die Erleichterung nach zwei und drei Niederlagen ist für den späteren Trainingsmodus reserviert. Die Testseite enthält noch keine Kellerduelle.

| Spiel und Funktion | Regelwerte für den Vergleich |
|---|---|
| Neon-Pong · pong | 720×420, Schlägerhöhe 92, KI-Tempo 115, erster Spieler mit 5 Punkten gewinnt. Faktor 1 + 0,018 × Sekunden, höchstens 2,1. |
| Datenjagd · pacman | 600×440, Zelle 40, Tick 180 ms, Gegner alle 2 Ticks, Schutz 35 Ticks, 3 Leben. Alle Punkte sammeln. Für die Heimversion eigene Grafik, Karte und Wachprogramme entwickeln. |
| Reaktionsduell · reflex | 4×4 Felder, 10 Punkte, Virus −1 bis mindestens 0. Zielzeit ab 1,7 s je Punkt 0,09 s kürzer, mindestens 0,8 s. KI lädt ab 2,6 s mit 0,05 s Abzug je Gesamtpunkt, mindestens 1,6 s. |
| Code-Echo · memory | Sechs Felder, Folgen 3/4/4/5/6 mit Abständen 1050/1000/960/920/880 ms. Fehler wiederholt Runde. Dritter Fehler beendet den Versuch. |
| Energie-Stopp · energy | 5 Treffer vor 3 Fehlschlägen. Zielbreite anfangs 15 %, je Versuch −1,4 Prozentpunkte bis 5 %. Bewegung ab Versuch 3. |
| Schnellzieher · quickdraw | 3 Punkte. Grün nach 2000 bis unter 4800 ms, 0–2 Täuschungen. Gegner nach 520/480/450/430/410 ms plus jeweils unter 60 ms Zufall. Fehlstart gibt Eleven den Punkt. |
| Brokkoli-Alarm · catcher | Fängerbreite 110 auf 720×420. 25 Chips, Gold doppelt, 3 Brokkoli verlieren. Brokkoli-Anteil 30 % plus 0,9 Prozentpunkte/s bis 52 %. Bei einem Chip 10 % Goldchance. |
| Balance-Akt · balance | 3 Abstürze, Halbbereich 72, 20 s ideale Füllzeit. Außerhalb 35 % der Füllrate als Abzug, Absturz kostet 12 Prozentpunkte. Erste Böenwarnung ab 5 s. |

## Material

- Die lokalen Schriftfamilien Rajdhani und Share Tech Mono liegen mit den zugehörigen Lizenz- und Urheberhinweisen unter `site/assets/fonts/`. Diese Hinweise vollständig erhalten.
- Die beiden unabhängigen Brettprüfer und der Kandidatengenerator liegen in `tools/`. Die [Testanleitung](SPIELLEITUNG_ANLEITUNG.md) beschreibt die Prüfwerte.
- Stimmen, Film, Musik und Grafiken vor Aufnahme ins Repository auf Herkunft, Nutzungsrechte, private Inhalte und versteckte Metadaten prüfen. Nur die freigegebenen Endfassungen dokumentieren.
