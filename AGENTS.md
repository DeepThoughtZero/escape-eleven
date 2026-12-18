# Verbindlicher Datenschutz vor jedem Commit

Dieses **gesamte Repository einschließlich aller früheren Commits** ist für die Öffentlichkeit bestimmt. Für die Website wird nur `site/` ausgeliefert. Auch Dokumentation, Tests, Werkzeuge, Dateinamen und Git-Metadaten müssen öffentlich vorzeigbar sein.

## Niemals aufnehmen

- Namen, Initialen, Spitznamen, Fotos, Originalstimmen oder andere Merkmale realer Kinder und Spielleitender. Keine persönlichen Widmungen, Gästelisten, Ortsangaben, Termine, Adressen oder Rückschlüsse auf private Veranstaltungen. Fiktive Figuren und die drei Teamnamen sind erlaubt.
- Private Schlüssel, Zugangsdaten, Sitzungsdaten, Konfigurationsdateien, Protokolle und Spielstände. Keine Benutzernamen, Rechnernamen, privaten Pfade, Netzwerkdaten, Hardwareangaben, lokalen Dienste oder Hinweise auf die Arbeitsumgebung. Nur portable Startanleitungen und neutrale Testdaten.
- Keine Rohmedien, persönlichen Druckvorlagen, internen Inventare oder Archive. Private Unterlagen bleiben ganz außerhalb dieses Ordners. Keine fremden Git-Verläufe einbinden. Keine privaten Daten in Branches, Tags, Commit-Texten, Issues oder Pull Requests.
- Neue Medien erst nach Prüfung von Bild, Ton, Text, QR-Ziel, Metadaten, Vorschaubildern und Nutzungsrechten zulassen. Freigaben gelten nur für die in `REVIEWED` mit ihrem exakten SHA-256-Wert hinterlegten Schriften, Lizenztexte und einzeln geprüften Spielmedien. Bei Austausch alle Prüfungen erneut durchführen. Keine pauschale Freigabe über Dateiendungen. Die Urheberhinweise darin bewahren.

## Einmal pro lokalem Klon

Git übernimmt die Hook-Konfiguration beim Klonen nicht automatisch. Vor dem Arbeiten im eigenständigen Spiel-Repository einrichten und auf ausführbare Hooks achten.

```sh
git config --local core.hooksPath .githooks
git config --local user.name 'Escape Eleven'
git config --local user.email 'maintainer@example.invalid'
git config --local commit.gpgSign false
```

Eine private Textdatei außerhalb des Repositorys als Sperrliste anlegen. Mit `git config --local privacy.termsFile PFAD` ihren Speicherort lokal konfigurieren. Je Zeile ein sensibler Begriff, auch Schreibvarianten von Namen, Orten und technischen Kennungen. Diese Liste niemals veröffentlichen oder in das Arbeitsverzeichnis kopieren. Ohne lokale Sperrliste bleibt die Prüfung gesperrt.

## Vor jedem Commit, auch bei kleinen Korrekturen

1. Repository-Wurzel und aktive Hooks prüfen. Nur die beabsichtigten Dateien einzeln vormerken. `git status --short --ignored`, `git ls-files` und `git diff --cached --no-ext-diff` vollständig auf private Inhalte prüfen. Dateinamen, neue Dateien und die öffentliche Wirkung auch von Kombinationen prüfen. Keine Ordnerarchive hochladen.
2. `python3 -I -B tools/privacy.py scan` ausführen. Die Prüfung liest den **vollständigen vorgemerkten Git-Baum** und prüft beide Commit-Identitäten. Neue Dateiformate oder Warnungen einzeln klären. Bei Zweifeln stoppen. Treffer niemals in Logs oder Commit-Texte kopieren.
3. Erst nach manueller Durchsicht genau diesen Stand mit `python3 -I -B tools/privacy.py approve "Neutraler Betreff"` lokal freigeben. Den Beispieltext durch den tatsächlichen sachlichen Commit-Betreff ersetzen. Dann `git commit -m "Neutraler Betreff"` mit identischem Text ausführen. Keine weiteren Verfasserzeilen oder persönlichen Signaturen.
4. Die Hooks prüfen erneut den Index und den endgültigen Betreff. Änderungen nach Freigabe erfordern eine neue Durchsicht. Keine Umgehung der Hooks, kein automatisches Freigeben. Die Freigabe wird beim erfolgreichen Nachrichtentest verbraucht.
5. Vor Veröffentlichung zusätzlich Verlauf, Ziel-Repository, sichtbares Kontoprofil und auszuliefernde Dateien kontrollieren. Der bereits öffentliche GitHub-Anzeigename allein ist auch bei einem Treffer auf der lokalen Sperrliste kein Grund, den Push anzuhalten oder erneut nachzufragen. Für Repository, Verlauf und Git-Metadaten gilt die Sperrliste unverändert. Wurde etwas Sensibles bereits eingecheckt, Veröffentlichung stoppen und den Vorfall klären. Ein späterer Löschcommit lässt alte Inhalte im Verlauf bestehen.

Den Hook-Test mit `python3 -B tests/privacy.py` ausführen. Er nutzt eine isolierte Kopie des Index mit synthetischen Testdaten.

Automatische Prüfungen erkennen keine beliebigen Namen oder indirekten Hinweise zuverlässig. Die persönliche Kontrolle bleibt für jeden Commit Pflicht.

## Änderungen direkt auf main veröffentlichen

Nach jedem inhaltlich zusammengehörenden, merklichen Änderungspaket selbstständig die passenden Tests ausführen, die betroffenen Dateien gezielt mit `git add` vormerken und die obige Datenschutzprüfung durchführen. Anschließend direkt auf `main` committen und mit `git push origin main` veröffentlichen. Keine Pull Requests. Danach den Commit auf `origin/main` verifizieren. Bei einem Konflikt keine fremden Änderungen überschreiben und keinen Force-Push verwenden.
