# 6. Wirtschaft

## 6.1 Ressourcen
Alle Items stehen in `items.csv` (in `src/content/`): Versorgung, Rohstoffe, Zwischenprodukte, Munition und fertige Gegenstände.

Lebensmittel liegen nur als **sechs Sammelwerte** im Lager, nicht als einzelne Sorten: Rohnahrung (in den Listen `nahrung`), verarbeitete Nahrung, Gerichte, Futter, Trinkwasser, Softdrinks. Dazu Schmutzwasser.

## 6.2 Produktion
Rezepte stehen in `rezepte.csv` (in `src/content/`) mit Station, Mindestgröße, Material, Arbeitsstunden, Strom, Wasser und nötiger Forschung.

- **Dringlichkeit** je Auftrag: normal, priorisiert, eilig, dringend. Höhere Stufen bedeuten Überstunden, sinkende Moral und Unfallgefahr. Fertiges kommt auf Wunsch ins **private Abteil**, an das Einwohner nicht herankommen.
- **Anführerplatz** in Küche, Werkstatt und ähnlichen Gebäuden: Nur der Anführer stellt dort etwas her, bis seine Energie leer ist.
- Aufträge: feste Menge, dauerhaft oder „immer X auf Lager“. Fehlende Vorprodukte werden auf Wunsch automatisch mitbestellt.
- Fehlt Material, Strom oder Personal, pausiert der Auftrag und zeigt den Grund.
- Maschinen und Werkzeuge verbrauchen Treibstoff oder Strom. Handarbeit bleibt immer möglich, nur langsamer. Beispiel: Die Kettensäge braucht 1 l pro Stunde und erntet dreimal so viel Holz, der Traktor 5 l pro Stunde und ersetzt 8 Feldarbeiter.
- **Rohstoffe sammeln [V]:** Holz 4 pro Arbeitsstunde im Wald, Stein, Lehm und Sand 4, Erz und Kohle 3 im Bergwerk, Pflanzenfasern 8, Heilpflanzen 3, jeweils ohne Werkzeug.
- **Recycling:** gibt 10 bis 90 % des Materials zurück, Formel 10 % + 4 % je Stufe Handwerk. Gilt für Gebäude, Einbauten, Ausrüstung und passende Items. Skills und Recyclinghof zählen dazu, die Grenze bleibt 90 %.

## 6.3 Landwirtschaft und Küche

| Art | Füllt | Wirkung bei dauerhaftem Verzehr |
|---|---|---|
| Nahrung | 1 | Krankheitsrisiko, Moral sinkt mäßig |
| Verarbeitete Nahrung | 3 | keine |
| Gericht | 10 | Moral und Maximalwerte steigen |
| Futter | Mensch 0,5, Tier 2 | Moral von Menschen sinkt stark |
| Trinkwasser | 1 Wasser | keine |
| Softdrink | 1,5 Wasser, 0,2 Nahrung | +10 Energie, etwas Moral |

**Anbau (pro m²)**

| Sorte | Nahrung | Dauer | Wasser |
|---|---|---|---|
| Getreide | 1 | 7 Tage | 3 l |
| Kartoffeln | 1,3 | 8 Tage | 5 l |
| Gemüse | 1,6 | 9 Tage | 8 l |
| Obst | 2 | 10 Tage | 12 l |

Im Winter ruhen die Felder, nur beheizte Gewächshäuser laufen weiter. Dünger bringt +25 %, Dürre kostet bis zu 50 %. Ein Feld auf Stufe 1 mit 800 m² Getreide liefert rund 114 Nahrung pro Tag, roh genug für etwa 11 Personen, als Gerichte für etwa doppelt so viele.

**Tiere (pro Tier und Tag)**

| Tier | Tierpunkte | Futter | Nahrung | Extra |
|---|---|---|---|---|
| Huhn | 1 | 1 | 1 | |
| Schaf | 5 | 5 | 3,5 | 0,3 Wolle |
| Schwein | 6 | 6 | 5 | 0,05 Tierhaut |
| Kuh | 20 | 20 | 16 | 0,1 Tierhaut |

Tiere haben keinen Kindstatus. Zucht: 5 Stufen je Stall mit je +10 % Ertrag.

**Küche**

| Rezept | Kosten | Ergibt | Zeit | Größe [V] |
|---|---|---|---|---|
| Futter | 1 Nahrung | 2 Futter | 2 min | 1 |
| Ofenkartoffeln | 2 Nahrung | 1 verarbeitet | 10 min | 1 |
| Brot | 5 Nahrung | 3 verarbeitet | 30 min | 1 |
| Grillfleisch | 8 Nahrung | 5 verarbeitet | 45 min | 2 |
| Räucherware | 15 Nahrung | 10 verarbeitet | 2 h | 3 |
| Eintopf | 2 verarbeitet, 1 Nahrung | 1 Gericht | 20 min | 1 |
| Auflauf | 5 verarbeitet, 3 Nahrung | 3 Gerichte | 45 min | 2 |
| Festmahl | 16 verarbeitet, 8 Nahrung | 10 Gerichte | 2 h | 4 |
| Limonade | 5 Wasser, 1 Nahrung | 5 Softdrinks | 15 min | 1 |
| Cola | 20 Wasser, 3 Nahrung | 20 Softdrinks | 45 min | 3 |

**Verderb pro Tag:** Nahrung 3 %, verarbeitet 1 %, Gerichte 5 %, Futter 0,5 %, Getränke keiner. Das Vorratshaus senkt den Verderb je Stufe, ab Stufe 3 mit Kühlung auf ein Drittel (3.3). Je Standort legt der Spieler fest, was zuerst gegessen und was für Trupps zurückgelegt wird.

Die Oberfläche zeigt immer Stückzahl und Füllwert, z. B. „5 Softdrinks (füllt 7,5 Wasser)“.

## 6.4 Forschung
- 1 Punkt pro Forscherstunde, erhöht durch Fähigkeit und Laborgröße.
- 6 Zweige: Bau, Versorgung, Produktion, Waffen, Medizin, Technik.
- Startgebiet 30 Projekte, danach 8 pro Gebiet, siehe `forschung.csv` (in `src/content/`). Kosten steigen je Gebiet um etwa 25 %.
- Neue Gegenstände werden nur durch Forschung freigeschaltet, nicht durch gefundene Baupläne. Was keine Forschung verlangt, ist von Beginn an bekannt. Gefundene Gegenstände sind auch ohne Forschung nutzbar, z. B. Antibiotika schon im Startgebiet.
- Ein Projekt je Labor, weitere in einer Warteschlange.

## 6.5 Währung: Dosenlaschen („Laschen“)
Einheitlich für alle Fraktionen, ohne Gewicht, ohne anderen Nutzen.

- **Basiskasse:** eine je Gebiet, für Handel, Bestellungen, Anwerben
- **Vermögen des Anführers:** 10 % aller Einnahmen, wandert mit. Nutzung: eigene Ausrüstung, Lehrer, Skills zurücksetzen, Start im nächsten Gebiet.
- Einzahlen in die Kasse geht immer. Entnehmen senkt Moral und Ansehen.
- Richtpreise in `items.csv` (in `src/content/`). Händler kaufen zu 50 % [V]. Preise schwanken nach Gebiet, Fraktion und Ruf.
