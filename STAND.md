# Stand

## Etappe 1: Gerüst und Zeit – Funktionen vom Auftraggeber auf dem Handy bestätigt, neue Optik noch zu bestätigen

**Fertig**
- Inhaltslisten in `src/content/` (`basis/`, `gebiet-01/`, `gebiet-02/`) mit automatischer Prüfung
- Uhr, Kalender, Geschwindigkeiten, Vorspulen (bis Ereignis oder Tage), Warteschlange, wiederholbarer Zufall
- 3 Speicherplätze, ein automatischer Platz, Sichern und Laden als Datei, Versionsnummer mit Umwandlungsschritten
- Kopfzeile, fünf Bereiche, installierbar, offline spielbar
- Neue Optik: Ruinenlandschaft als Hintergrund, Licht und Farben folgen Tages- und Jahreszeit (`src/ui/stimmung.ts`, `Szene.tsx`)
- Tempoauswahl fährt beim Antippen zur Seite aus

**„Fertig, wenn“**
- 28 Tage vorspulen unter 1 Sekunde: durch Test abgesichert
- Vorspulen und normales Laufen gleich: durch Test abgesichert (minutenweise, unregelmäßig, am Stück)
- Spielstand übersteht Neuladen: im Browser im Handyformat geprüft

**Offen**
- „Vorspulen bis eine Aufgabe fertig ist“: sobald es Aufgaben gibt (Etappe 2)
- Vorausberechnete Raten wie „Lager leer“: mit den Vorräten in Etappe 2
- Items ohne Quelle sind nur ein Hinweis, bis Anbau und Fundorte umgesetzt sind

## Entscheidungen des Auftraggebers
- Das Projekt wird öffentlich, Veröffentlichung über GitHub Pages.
- Die Zeit steht, wenn die App geschlossen oder verlassen wird.
- Die Optik passt sich Tages- und Jahreszeit an, das Tempo ist ein ausfahrendes Menü.
- 3 eigene Speicherplätze plus ein automatischer.
- Wirkungen in den Listen bleiben vorerst Text und werden in der jeweiligen Etappe zu Bausteinen.

## Selbst entschieden
- `daten/` ist aufgelöst, die Listen liegen nur noch in `src/content/`. Alle Zeilen wurden unverändert übernommen.
- Einträge mit Gebiet 2 und Rezepte, die davon abhängen, liegen in `gebiet-02/`, der Plündererchef in `gebiet-01/`, alles andere in `basis/`.
- Beim Start werden alle Ordner geladen, damit Forschung und Ausrüstung zwischen Gebieten mitreisen können.
- Zeitregeln stehen in `basis/zeit.json`.
- `gebiet-01/testereignisse.csv` enthält nur Platzhalter zum Prüfen der Uhr und entfällt mit den echten Ereignissen.
- Automatisch gespeichert wird zum Tageswechsel, bei Entscheidungen, beim Verlassen und alle 30 Sekunden bei laufender Uhr.
- Ein nicht ladbarer Spielstand wird nie von selbst überschrieben.
- Zusätzliche Abhängigkeit `vite-plugin-pwa`: sorgt für Installation und Offline-Betrieb. `npm audit` meldet dafür mittlere Hinweise, sie betreffen nur das Bauen, nicht das fertige Spiel.

- Blätter, Schnee und Staub im Hintergrund sind reine Zierde und kein Wetter. Sie stehen still, wenn die Zeit steht.
- Farben der Szene liegen in `src/ui/stimmung.ts`, nicht in den Inhaltslisten, weil sie keine Spielregeln sind.
- Zusätzliche Abhängigkeit `@fontsource/barlow-condensed`: freie Schrift, wird mitgeliefert und funktioniert offline.
- Das Spiel erscheint über GitHub Pages (`.github/workflows/pages.yml`) bei jeder Änderung an `main`. Schlägt das fehl, einen neuen Durchlauf starten, nicht den alten wiederholen.

## Befehle
`npm run dev` Entwicklung · `npm test` Tests · `npm run typen` Typprüfung · `npm run inhalte` Inhaltsprüfung · `npm run pruefen` alles
