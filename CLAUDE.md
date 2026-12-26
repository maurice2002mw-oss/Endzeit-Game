# Projekt: Postapokalyptisches Basisbau-Spiel (Name offen)

Survival- und Aufbauspiel als Web-App fürs Handy. Der Spieler führt eine Siedlung, erkundet, lootet, kämpft und zieht von Gebiet zu Gebiet. Sprache im Spiel und mit dem Auftraggeber: Deutsch. Der Auftraggeber ist kein Programmierer: Erkläre kurz, einfach und ohne Fachjargon.

## Wo steht was

- `BAUPLAN.md`: Etappen und Prüfungen. **Immer nur die aktuelle Etappe bauen.**
- `docs/01` bis `docs/12`: das Konzept. Vor einer Etappe nur die dort genannten Dateien lesen.
- `src/content/*/*.csv`: Inhaltslisten, `basis/` gilt überall, `gebiet-01/`, `gebiet-02/` ergänzen. Listen in einer Zelle sind mit `|` getrennt, Spalten mit `;`.
- `STAND.md`: von dir geführt. Nach jeder Etappe eintragen, was fertig, offen und entschieden ist.

**[V]** im Konzept heißt: Vorschlag, noch nicht vom Auftraggeber bestätigt. Umsetzen, aber leicht änderbar halten. Alle Zahlen sind Startwerte fürs Balancing und gehören in Daten, nie in den Code.

## Unverrückbare Regeln

1. Keine direkte Figurensteuerung, nur Befehle und Entscheidungen.
2. Keine erzwungenen Wartezeiten. Zeit ist immer pausierbar und überspringbar.
3. Spiellogik und Oberfläche sind strikt getrennt. Die Logik läuft ohne Browser und ist testbar.
4. Inhalte sind Daten. Ein neues Gebiet entsteht durch einen neuen Inhaltsordner, ohne Änderung an der Spiellogik.
5. Es wird immer nur ein Gebiet berechnet.
6. Gleicher Startwert und gleiche Eingaben ergeben immer dasselbe Ergebnis.
7. Eigene Welt: keine Namen, Figuren, Logos oder Designs aus anderen Spielen.

## Technik

- TypeScript (strict), Vite, React für Menüs, Canvas 2D für Karte und Grundrisse
- Vitest für Tests, Zod zum Prüfen der Inhalte, IndexedDB für Spielstände, installierbar als PWA, offline spielbar
- Neue Abhängigkeiten nur mit gutem Grund und kurzer Begründung

```
src/engine/    Regeln und Simulation, ohne React und ohne Browser
src/content/   Inhalte: basis/, gebiet-01/, gebiet-02/ ...
src/ui/        Oberfläche
src/save/      Speichern, Laden, Versionswechsel
tests/
```

## Arbeitsweise

- Vor jeder Etappe einen kurzen Plan zeigen und auf Freigabe warten.
- In kleinen Schritten arbeiten, nach jedem Schritt Tests, Typprüfung und Inhaltsprüfung ausführen.
- Eine Etappe ist erst fertig, wenn alle Punkte unter „Fertig, wenn“ erfüllt sind und ältere Spielstände noch laden oder sauber umgewandelt werden.
- Bei Widersprüchen im Konzept nicht raten: nennen, eine Lösung vorschlagen, fragen. Kleinigkeiten selbst entscheiden und in `STAND.md` notieren.
- Nichts aus späteren Etappen vorziehen. Dafür Vorgesehenes nur in den Datenstrukturen berücksichtigen.
- Am Ende jeder Etappe erklären, wie der Auftraggeber sie auf dem Handy testet und worauf er achten soll.
