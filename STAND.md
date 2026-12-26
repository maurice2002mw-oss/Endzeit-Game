# Stand

## Etappe 1: Gerüst und Zeit – gebaut, Handytest durch den Auftraggeber offen

**Fertig**
- Inhaltslisten in `src/content/` (`basis/`, `gebiet-01/`, `gebiet-02/`) mit automatischer Prüfung
- Uhr, Kalender, Geschwindigkeiten, Vorspulen (bis Ereignis oder Tage), Warteschlange, wiederholbarer Zufall
- 3 Speicherplätze, ein automatischer Platz, Sichern und Laden als Datei, Versionsnummer mit Umwandlungsschritten
- Kopfzeile, fünf Bereiche, installierbar, offline spielbar

**„Fertig, wenn“**
- 28 Tage vorspulen unter 1 Sekunde: durch Test abgesichert
- Vorspulen und normales Laufen gleich: durch Test abgesichert (minutenweise, unregelmäßig, am Stück)
- Spielstand übersteht Neuladen: im Browser im Handyformat geprüft

**Offen**
- Veröffentlichung über GitHub Pages (`.github/workflows/pages.yml` läuft bei jeder Änderung an `main`)
- „Vorspulen bis eine Aufgabe fertig ist“: sobald es Aufgaben gibt (Etappe 2)
- Vorausberechnete Raten wie „Lager leer“: mit den Vorräten in Etappe 2
- Items ohne Quelle sind nur ein Hinweis, bis Anbau und Fundorte umgesetzt sind

## Entscheidungen des Auftraggebers
- Das Projekt wird öffentlich, Veröffentlichung über GitHub Pages.
- Die Zeit steht, wenn die App geschlossen oder verlassen wird.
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

## Befehle
`npm run dev` Entwicklung · `npm test` Tests · `npm run typen` Typprüfung · `npm run inhalte` Inhaltsprüfung · `npm run pruefen` alles
