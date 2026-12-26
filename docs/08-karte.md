# 8. Karte und Erkundung

## 8.1 Größe
Quadratische Felder zu 100 x 100 m.

| Gebiet | Felder |
|---|---|
| Startgebiet | 150 x 150 |
| Hauptgebiete | 200 x 200 |
| Zwischengebiete | 100 x 100 |

## 8.2 Reisen

| Verhalten zu Fuß | Zeit pro Feld | Ereignis Anführer | Ereignis Trupp |
|---|---|---|---|
| Durchqueren | 1 min | 2 % | 1 % |
| Umgucken | 5 min | 5 % | 2,5 % |
| Durchsuchen | 15 min | 10 % | 5 % |

Zufallsereignisse der Typen A und B teilen sich diese Chance (siehe 9.1). Orte und Gegner auf dem Feld werden unabhängig davon entdeckt: beim Durchqueren nur Auffälliges, beim Umgucken Gebäude und offene Funde, beim Durchsuchen auch Verstecktes.

- **Anführer:** geht Feld für Feld mit „Nächstes Feld“ oder „Weiter, bis etwas passiert“. Das Ziel ist jederzeit änderbar.
- **Trupps ohne Anführer:** laufen automatisch zum Ziel und halten bei Ereignissen, Orten, Gegnern und Begegnungen für eine Entscheidung. Verhaltensregeln (2.3) nehmen einfache Fälle ab. Entscheidungen sind immer ohne Funkreichweite möglich.

## 8.3 Trupps
- Höchstens 8 Personen, mit dem Anführer also 7 Begleiter. Ein **Begleithund** hat einen eigenen Platz und zählt nie als Mitglied.
- Verpflegung wird mitgenommen und kostet Traglast. Fehlt sie, sinken die Werte.
- Bei Fähigkeiten zählt der beste Wert, jeder weitere hilft mit 10 % seines Werts.
- Die meisten Orte sind allein schaffbar, vor allem durch Schleichen und Vorbereitung. Gegnerbasen und besondere Orte sind allein extrem schwer. Vor dem Betreten gibt es eine Gefahreneinschätzung.

## 8.4 Beute
Lose Beute ist endlich, Orte bleiben danach leer. Nur Nachwachsendes wie Pflanzen kommt wieder. Hinweise wie Karten, Funksprüche und Händlertipps verraten lohnende Orte. Nahe der Basis ist es leichter, am Rand gefährlicher und lohnender.

## 8.5 Kartenerzeugung
Die Karte steht mit dem Start des Gebiets fest und entsteht aus einem Startwert. **Gespeichert werden nur Startwert und Änderungen**, nicht alle Felder. Grundrisse werden erst beim Öffnen geladen.

**Reihenfolge:** Gelände und Höhen → Flüsse und Seen → Hauptstraßen und Durchgänge → Städte und Dörfer an Straßen und Wasser → Nebenstraßen → Industrie am Stadtrand → Höfe im Umland → abgelegene Orte in Wald und Hügeln → Fraktionsgebiete und Basen → Zustand, Beute, Bewohner.

**Richtwerte [V]:** 35 % Wald, 35 % Wiese und Acker, 12 % Siedlung, 6 % Straße, 5 % Wasser, 7 % Hügel und Sonstiges. Betretbare Orte: rund 800 im Startgebiet, rund 1.500 im Hauptgebiet. Gebiete überschreiben diese Werte in ihren Daten.

**Prüfungen nach der Erzeugung:** Jeder Pflichtort ist erreichbar, alle Ortstypen des Gebiets kommen vor, die Umgebung der drei Startstandorte bietet Wasser, Holz und Beute.
