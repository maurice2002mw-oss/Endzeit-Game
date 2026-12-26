# 7. Ausrüstung und Fahrzeuge

## 7.1 Ausrüstung
**Plätze:** Nahkampf, Fernkampf, Kopf, Körper, Hände, Füße, Rucksack, 2 Werkzeuge, 3 Schnellzugriffe (im Kampf sofort nutzbar, z. B. Verband oder Brandflasche; der übrige Rucksack ist im Kampf nicht erreichbar).

**Traglast:** 15 kg + 1 kg je Stufe Kraft + 0,5 kg je Stufe Ausdauer [V], dazu der Rucksack:

| Rucksack | Zusätzlich | je Stufe Kraft | Eigengewicht |
|---|---|---|---|
| Klein | +10 kg | +0,25 kg | 1 kg |
| Mittel | +20 kg | +0,5 kg | 2 kg |
| Groß | +30 kg | +0,75 kg | 3,5 kg |

Ausrüstung und Rucksack zählen selbst zum Gewicht. Über der Grenze wird man langsamer, ab 150 % geht nichts mehr.

**Waffen:** Werte in `items.csv` (in `src/content/`). Nahkampfwaffen haben eine feste Reichweite. Fernkampfwaffen haben keine, aber einen Präzisionsverlust pro 10 m (Mindestpräzision 5 %).

**Schutz:** senkt Schaden in Prozent, alle Teile zusammen höchstens 75 %. Dazu Werte gegen Kälte, Gift und Strahlung.

## 7.2 Zustand, Qualität, Ausbau
- **Zustand 0 bis 100:** unter 50 lassen Werte nach, unter 20 drohen Ladehemmungen, bei 0 kaputt, aber reparierbar. Reparatur kostet bis zu 30 % des Materials, mit Handwerk weniger.
- **Ausbau:** 3 Stufen zu je +5 %. Voll ausgebaut entspricht ein Teil der einfachen Version des nächsten Gebiets.
- **Aufsätze:** 1 bis 3 Plätze, abnehmbar. Schusswaffen: Schalldämpfer, Visier, Magazin, Griff. Nahkampf: Klinge, Griffband. Schutz: Zusatzplatte, Futter, Taschen (+3 kg).

| Qualität | Werte | Haltbarkeit |
|---|---|---|
| Einfach | 0 | 0 |
| Gut | +5 % | +25 % |
| Hervorragend | +10 % | +50 % |
| Meisterhaft | +20 % | +100 % |

Qualität entsteht beim Herstellen durch Handwerk und Station. Es gibt **keine** Seltenheitsstufen.

## 7.3 Fahrzeuge
Werte in `items.csv` (in `src/content/`): Felder pro Minute auf Straßen, Plätze, Ladung, Verbrauch in Litern pro 100 Felder, Ereignisfaktor, Geländefaktor.

- **Durchqueren:** normales Tempo, Ereignischance mal Ereignisfaktor
- **Umgucken:** 5-mal so lang, 20 % mehr Treibstoff
- Durchsuchen geht nur zu Fuß.
- Fahrzeuge ändern mögliche Ereignisse, Aktionen und Ergebnisse. Motoren machen Lärm.
- Größere Trupps nutzen mehrere Fahrzeuge, das langsamste bestimmt das Tempo.
- Motor, Fahrwerk, Tank und Karosserie je 3 Ausbaustufen, dazu Umbauten: Dachträger, Panzerung, Zusatztank, Seilwinde.

## 7.4 Fortschritt über die Gebiete
Jedes Gebiet bringt eine komplett neue Ebene an Ausrüstung und Fahrzeugen (etwa 10 Teile) und 1 bis 3 Produktionsitems. Schaden und Schutz steigen um etwa **15 % je Gebiet**, Gegner wachsen mit. Bei Fahrzeugen wachsen vor allem Robustheit, Ladung und Gelände.

**Ausblick, nicht Teil von Version 1:**

| Gebiet | Produktion | Waffe | Schutz | Fahrzeug |
|---|---|---|---|---|
| 3 | Motoröl, Stahlreifen | Pumpflinte | Motorradkluft | Motorrad |
| 4 | Aluminium, Schiffsstahl | Maschinenpistole | Schutzweste | Transporter |
| 5 | Sprengstoff, Wolfram | Halbautomatikgewehr | Bergausrüstung | Geländewagen |
| 6 | Panzerplatten | Sturmgewehr | Gefechtsrüstung | Panzerwagen |
| 7 | Titan, Zielelektronik | Scharfschützengewehr | Titanweste | Kettenfahrzeug |
| 8 | Mikrochips, Kohlefaser | Elektrogewehr | Kohlefaserrüstung | Elektro-Geländewagen |
| 9 | Dichtgewebe, Wirkstoffe | Harpunengewehr | Sumpfanzug | Amphibienfahrzeug |
| 10 | Servomotoren, Präzisionsteile | schweres MG | Servorüstung | Panzer-Lkw |
| 11 | Filterkohle, Spezialkunststoff | Flammenwerfer | Chemieanzug | abgedichteter Truck |
| 12 | Bleiglas, Isotope | Strahlengewehr | Strahlenrüstung | abgeschirmter Panzer |
| 13 | Brennstoffzellen | Magnetgewehr | Exoskelett | Brennstoffzellen-Truck |
| 14 | Kälteisolierung, Speziallegierung | Plasmagewehr | Kampf-Exoskelett | Schneepanzer |
