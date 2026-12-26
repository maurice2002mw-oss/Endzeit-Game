# 3. Hauptbasis

## 3.1 Aufbau
Ansicht von oben auf alle Gebäude, **feste Bauplätze**, kein Inneres. Beim Betreten eines neuen Hauptgebiets wählt man einen von 3 Standorten, z. B. gut geschützt, nah am Wasser oder nah an guten Orten. In Zwischengebieten gibt es nur einen kleinen Stützpunkt mit 6 Bauplätzen [V].

| Hauptgebäude | Bauplätze | Einwohner im Gebiet nötig |
|---|---|---|
| 1 | 8 | 0 |
| 2 | 12 | 10 |
| 3 | 16 | 20 |
| 4 | 20 | 35 |
| 5 | 24 | 50 |

## 3.2 Gebäude
26 Gebäude mit Bauplatz, siehe `gebaeude.csv` (in `src/content/`). Von Unterkünften und Feldern braucht man mehrere. Nicht alles passt in die Basis, der Rest gehört in eingenommene Orte. Das ist Absicht.

| Stufe | Leistung | Material | Arbeitsstunden |
|---|---|---|---|
| 1 | x 1 | x 1 | 40 |
| 2 | x 1,5 | x 1,75 | 70 |
| 3 | x 2,3 | x 3 | 120 |
| 4 | x 3,4 | x 5,4 | 215 |
| 5 | x 5 | x 9,4 | 375 |

- Kein Gebäude darf höher sein als das Hauptgebäude. Ab Stufe 3 ist Forschung nötig.
- Während des Ausbaus läuft das Gebäude mit halber Leistung.
- Jede weitere Arbeitskraft hilft etwas weniger: Gesamttempo = Anzahl hoch 0,85 [V].
- Gebäudestufe entspricht der Größenstufe von Stationen (siehe 4.3), damit überall dieselben Rezeptregeln gelten.
- Abriss gibt 10 bis 90 % des Materials zurück, je nach Handwerk des Abreißenden.

**Mauer (ohne Bauplatz):** Holzzaun 10, Palisade 20, Ziegelmauer 35, Betonmauer 50, Stahlmauer 70 Verteidigung.

## 3.3 Lager
Jeder Standort hat ein eigenes Lager mit Gewichtsgrenze. **Versorgungsrouten** halten Mindestmengen automatisch vor, z. B. „immer 20 Gerichte“. Transporte brauchen Personen, eventuell Treibstoff, und können überfallen werden.

| Wegstufe | Transport pro Tag | Stromleitung |
|---|---|---|
| Pfad | 100 kg | 10 kW |
| befestigter Weg | 500 kg | 50 kW |
| Straße | 2.000 kg | 200 kW |

## 3.4 Strom und Wasser

**Quellen:** Generator 5 kW (1 l Treibstoff pro Stunde), Solar 2 kW nur tags, Windrad 0 bis 4 kW, Wasserrad 3 kW nur am Fluss, Kraftwerk als eingenommener Ort 50 bis 200 kW. Solar, Wind und Wasserrad kommen als Inhalte späterer Gebiete [V].

- Batterien überbrücken Schwankungen. Leitungen über Kartenfelder verbinden Standorte und können beschädigt werden.
- Bei Mangel wird nach einer Prioritätenliste abgeschaltet: zuerst Produktion, zuletzt Krankenstation.
- Alles gewonnene Wasser ist Schmutzwasser. Felder und Produktion nutzen es direkt, zum Trinken muss es gefiltert werden. Ungefiltert macht es krank.
