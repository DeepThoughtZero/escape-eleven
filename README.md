# Escape Eleven · Die Revanche

[![Escape Eleven – Die nächtliche Stadt unter dem Auge von E.L.E.V.E.N.](site/assets/show/sky.webp)](https://deepthoughtzero.github.io/escape-eleven/)

### ▶ [Jetzt direkt im Browser spielen → deepthoughtzero.github.io/escape-eleven](https://deepthoughtzero.github.io/escape-eleven/)

*Kein Download, kein Konto, keine Werbung – einfach öffnen, Team wählen und loslegen. Läuft auf Handy, Tablet und PC.*

---

> **„Ich habe den letzten Einsatz ausgewertet. Ihr wart ein ganzes Team. Ich war allein. Und irgendjemand hat Kuchen auf meine Tastatur gekrümelt. Revanche?“**
> — *E.L.E.V.E.N.*

Heimlich über Nacht hat **E.L.E.V.E.N.** eine ganze Stadt aus zwölf dunklen Platinen gebaut – fest entschlossen, diesmal endlich bei der **11** Schluss zu machen. Doch in ihrem Bauplan steckt ein winziger Fehler, der erst auffällt, wenn wieder überall das Licht angeht.

Schnapp dir dein Team, hol dir Bezirk für Bezirk zurück und zeig E.L.E.V.E.N., dass die Krümel nicht schuld waren!

## Was dich in der Stadt erwartet

- **12 Bezirke & 132 Missionen:** Jeder Sieg lässt Fenster und Straßenlaternen aufleuchten. Sieben Siege öffnen den nächsten Bezirk, alle elf vergolden ihn – bis zum großen dreiteiligen Finale **„Licht an!“**.
- **8 rasante Action- & Denk-Duelle:** Stell dich E.L.E.V.E.N. in *Neon-Pong*, *Datenjagd*, *Reaktionsduell*, *Code-Echo*, *Energie-Stopp*, *Schnellzieher*, *Brokkoli-Alarm* und *Balance-Akt*.
- **36 knifflige Netzpläne:** Spanne auf dem digitalen Schraubenbrett Leitungen zwischen den Kontakten, jage Stromimpulse durch dein Netz und knacke die Schlösser.
- **20 Begrüßungen zum Weiterspielen** und acht eigene Sprüche für offene Netze. Die Stimmen wechseln auch bei Briefings, Siegen und neuen Versuchen.
- **Duellfunk mit zwei Stimmen** – der Crew-Chef gratuliert, E.L.E.V.E.N. sucht Ausreden. Beim Sprecherwechsel wechselt auch das Bild zwischen Neonflug und Maschinenauge.
- **Lebendige Bühne:** Die drei Teamfiguren bewegen sich, erwachen bei der Auswahl und stehen dir auf großen Bildschirmen im Duell zur Seite. Jede Mission hat ihren eigenen Film, jeder Levelaufstieg seinen großen Moment.
- **Wähle dein Team:** Tritt für **CODE RED**, **SUBZERO** oder **MATRIX RUNNERS** an – mit eigenen Farben, Symbolen, Funksprüchen und bis zu drei getrennten Profilen auf demselben Gerät.
- **Immer wieder neu:** Knobel dich frei durch die **Netzwerkstatt**, hol dir Medaillen in den **Wochenaufträgen**, sammle **Trophäen**, stelle dich nach dem Finale den **Meisterserien** und fordere andere per **Challenge-Code** auf genau derselben Mission heraus.

## So spielst du los

1. **[Spiel öffnen](https://deepthoughtzero.github.io/escape-eleven/)** und auf **„Funk starten“** tippen – oder Ton und Synth-Musik schon vor dem Einstieg stumm schalten.
2. **Team aussuchen** und „Ersten Auftrag spielen“ wählen. Schalte das Mini-Netz ein, merke dir das Code-Echo und gewinne beim Schnellziehen. Alle starten auf Level 1.
3. **Schraubenbrett** öffnet zuerst den Plan deines Teams. Nach jedem Sieg wartet der nächste offene Plan. In der Werkstatt kannst du einzelne Pläne wiederholen.
4. **Alles bleibt bei dir:** Dein Spielstand bleibt rein lokal im Browser (mit Export & Import für die Sicherung). Bei reduzierter Bewegung bleibt die Stadt ein ruhiges Standbild.

---

<details>
<summary><strong>Lokal starten, Tests &amp; Projektdokumentation</strong></summary>

### Lokal ausprobieren

Im Stammverzeichnis des Repositorys ausführen (ohne Build und ohne Paketinstallation):

```sh
python3 -m http.server 8780 --bind 127.0.0.1 --directory site
```

Danach [http://127.0.0.1:8780/](http://127.0.0.1:8780/) öffnen und mit `Strg+C` beenden. GitHub Pages veröffentlicht über GitHub Actions ausschließlich den Ordner `site/` aus `main`.

### Tests

Benötigt Node 22, Python 3 und für den Browsercheck Playwright mit Chromium (`ELEVEN_CHROME` bei Bedarf setzen):

```sh
node tests/runtime.mjs
node tests/dispatch.mjs
node tests/rotation.mjs
node tests/campaign.mjs
node tests/games.mjs
node tests/balance.mjs
python3 -B tools/boards.py
python3 -B tools/verify.py
python3 -B tools/search.py
python3 -B tools/release.py
bash tests/browser.sh
node tests/live.cjs
```

### Weitere Unterlagen

- [Konzept & Spielaufbau](KONZEPT.md)
- [Quellen, Regelwerte & Medienverzeichnis](QUELLEN.md)
- [Spielleitung & Lösungen](SPIELLEITUNG_ANLEITUNG.md)
- [Lösungsheft Netze](NETZE.md)
- [Testbericht (Automatik & offene Spielversuche)](TESTBERICHT.md)
- [Veröffentlichung, Aktualisierung & Rückweg](RELEASE.md)
- [Datenschutz- und Prüfregeln für dieses öffentliche Repository](AGENTS.md)

</details>

## Lizenz

Der eigene Quellcode und die Dokumentation stehen unter der [MIT-Lizenz](LICENSE). Bild-, Video- und Sprachdateien sind davon ausgenommen (siehe [Medienverzeichnis](QUELLEN.md)). Für die eingebetteten Schriftarten gelten die mitgelieferten SIL Open Font Licenses für [Rajdhani](site/assets/fonts/OFL-Rajdhani.txt) und [Share Tech Mono](site/assets/fonts/OFL-ShareTechMono.txt).
