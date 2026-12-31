# Bauplan

**Version 1** enthält das Startgebiet und das Grünland mit allen Systemen. Gebaut wird in Etappen, jede ist spielbar oder prüfbar. Nach Meilenstein A wird zuerst gespielt und bewertet, bevor es weitergeht.

## Meilenstein A: Macht der Kern Spaß?

Testkarte 30 x 30 Felder, 5 Ortstypen (Wohnhaus, Supermarkt, Tankstelle, Bauernhof, Autowerkstatt), Platzhalter-Grafik, Anführer und 4 Einwohner.

### Etappe 1: Gerüst und Zeit
Lesen: 01, 02, 12
- Projekt, Ordner, Inhaltsprüfung, CSV-Import in typisierte Inhalte
- Spieluhr mit allen Geschwindigkeiten, Vorspulen, Ereignis-Warteschlange, Zufall mit Startwert
- Speichern, Laden, Oberfläche mit Kopfzeile und fünf leeren Bereichen

**Fertig, wenn:** 28 Tage vorspulen dauert unter 1 Sekunde, Vorspulen und normales Laufen liefern denselben Zustand, Spielstand übersteht Neuladen.

### Etappe 2: Basis und Versorgung
Lesen: 03, 05, 06
- 8 Bauplätze, 6 Gebäude (Hauptgebäude, Unterkunft, Küche, Feld, Brunnen, Werkstatt) auf Stufe 1 und 2
- Ereignismeldungen der Spiellogik von Anfang an so anlegen, dass Chronik und Berichte später mithören können
- Lager, Bedarf an Nahrung und Wasser, Energie und Schlaf, Arbeitszuteilung nach Priorität, Tagesbericht

**Fertig, wenn:** Eine Basis mit 5 Leuten überlebt bei guter Planung 28 Tage und verhungert bei schlechter.

### Etappe 3: Karte und Erkundung
Lesen: 08, 09
- Testkarte, Nebel, Anführer Feld für Feld, Trupps automatisch, drei Verhaltensweisen, Traglast
- 10 Ereignisse mit Bedingungen und Folgen
- allgemeines Lager als Gebäude (3.3), weil Beute Platz braucht

**Fertig, wenn:** Anführer und ein Trupp können gleichzeitig unterwegs sein, Ereignisse unterbrechen richtig.

### Pixeloptik
Vorgezogen und umgesetzt: Basis von oben, Bedienung, Hintergrund, Schrift. Die Karte entsteht in Etappe 3 gleich im selben Stil. Bereiche und Verschönern der Basis sind gebaut (`docs/03` 3.1). Paket B mit dem Reiter „Ereignisse“ ist gebaut (Moral, Aufträge mit Dringlichkeit, privates Abteil, Anführerplatz, Feste). Bereiche und Verschönern (`docs/03`, 3.1) folgen jetzt und vor Etappe 3. Ruinen mit Bestimmung in eingenommenen Basen kommen mit den eingenommenen Orten, die Datenstruktur sieht sie schon vor. Jede Etappe zeichnet ihre neuen Gebäude in `src/ui/bauten.ts`.

### Etappe 4: Grundrisse und Orte
Lesen: 04, 07
- Grundrisse der 5 Ortstypen, Looten Raum für Raum
- Einnehmen, sichern, bewohnbar machen, Räume reparieren, leeren, umbauen, zusammenlegen

**Fertig, wenn:** Ein Bauernhof kann vom Fund bis zur laufenden Station gebracht werden.

### Etappe 5: Kampf
Lesen: 11
- Kampf mit zwei Seiten, Befehle, Verletzungen, Flucht, eine Gegnerbasis in Etappen mit Boss

**Fertig, wenn:** Kämpfe sind verständlich, Vorbereitung zahlt sich messbar aus, 1.000 simulierte Kämpfe je Paarung liefern plausible Siegquoten.

> **Halt.** Der Auftraggeber spielt mindestens einige Stunden. Danach werden Spaß, Tempo und Bedienung besprochen und das Konzept angepasst.

## Meilenstein B: Alle Systeme

### Etappe 6: Level, Fähigkeiten, Skills
Lesen: 05, 12
- EP, 14 Fähigkeiten, Skills für Anführer und Einwohner, Lernstationen, Lehrer

### Etappe 7: Einwohner in der Tiefe
Lesen: 05, 12
- Moral mit Wochenbericht, Beziehungen, Werte, Gesundheit, Strahlung, Schichten, Kinder, Standortleiter
- kompakte Personenübersicht, Feste, persönliche Ziele, Chronik mit Gedenktafel (12.8)

### Etappe 8: Volle Wirtschaft
Lesen: 03, 04, 06, 07
- alle Gebäude einschließlich der Speziallager mit Stufenvorteilen (3.3), alle Rezepte, Strom, Wasser, Forschung, Qualität, Ausbau, Aufsätze, Lager je Standort, Versorgungsrouten, Vorlagen für Orte (4.3)

### Etappe 9: Kartenerzeugung und Umwelt
Lesen: 02, 08, 09
- logisch verteilte Karte 150 x 150, alle Ortstypen, Wetter, Jahreszeiten, alle Ereignisse

### Etappe 10: Fraktionen und Bestände
Lesen: 09, 10
- acht Fraktionen, Ruf, Zeugen, Aufträge, Währung, Handel, Bestände mit Wanderung und Vermehrung, Radio, Rivale

### Etappe 11: Sicherheit
Lesen: 11
- Angriffe auf Standorte, Vorwarnung, Verteidigung, Flucht und Neuaufbau, Grenze mit Steuerung in 4 Seiten

### Etappe 12: Fahrzeuge und Tiere
Lesen: 07, 10
- Fahrzeuge, Umbauten, Treibstoff, Begleithund, Nutztiere, Zucht

**Jeweils fertig, wenn:** alle Regeln der genannten Dateien umgesetzt und getestet sind, soweit sie nicht als „später“ gekennzeichnet sind.

## Meilenstein C: Version 1

### Etappe 13: Startgebiet
Lesen: 01, 12
- vollständiges Startgebiet mit Tutorial, Fraktionsbasen, Boss und Abschluss

### Etappe 14: Gebietswechsel und Grünland
Lesen: 12
- Durchgänge, Einfrieren und Nachrechnen, Bestellungen, Grünland 200 x 200 mit eigenem Inhalt
- Das Grünland muss als reiner Inhaltsordner entstehen. Ist dafür eine Änderung an der Logik nötig, fehlt dort ein allgemeiner Baustein.

### Etappe 15: Feinschliff
- Balancing, drei Schwierigkeitsgrade, Bedienung, Grafikstil, Ton, Leistung auf Mittelklasse-Handys

**Fertig, wenn:** Beide Gebiete sind vom Anfang bis zum Abschluss spielbar, ohne Blockaden, und ein leerer Beispielordner `gebiet-03` mit einem Item, einem Ort und einem Gegner lädt fehlerfrei.
