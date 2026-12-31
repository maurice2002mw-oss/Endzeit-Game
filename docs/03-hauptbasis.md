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

### Darstellung (Vorgabe des Auftraggebers)
- **Pixelgrafik gilt für das ganze Spiel**: Basis, Karte, Grundrisse, Hintergrund, Gebäude, Personen, Symbole, Knöpfe und Rahmen.
- Blick **leicht schräg von oben**: Dach und Vorderseite sind sichtbar, detailliert, keine aufwendigen Animationen.
- Feste Bauplätze, verteilt über das **ganze Gelände**, dazwischen Wege, Deko und andere „unproduktive“ Bauten. Diese lassen sich kaufen und verbessern.
- Man sieht einer Station an, ob sie in Betrieb ist, z. B. an Rauch oder Licht. Sichtbare Arbeiter sind dafür nicht nötig.
- Freie Einwohner laufen einfach herum. Transporte und Erkundungen sind später auf der Karte zu sehen.
- Umgesetzt. Der Lageplan steht je Gebiet in `gebiet.json` unter `gelaende`.

### Bereiche (bestätigt, Zuordnung [V])
Nicht jedes Gebäude darf auf jeden Bauplatz. Jeder Platz gehört zu einem Bereich, beim Antippen erscheint nur, was dort passt.

| Bereich | Gebäude |
|---|---|
| Wohnen | Unterkunft, Küche, Krankenstation, Schule, Gemeinschaftshaus |
| Versorgung | Felder, Stall, Brunnen, Lager, Strom |
| Handwerk | Werkstatt, Sägewerk, Schmelze und Ähnliches |
| Tor und Straße | Handelsstation, Fahrzeughalle, Wachturm, Kaserne |
| Freie Plätze | alles |

- Hauptgebäude und Brunnen haben einen festen Platz.
- Umgesetzt. Chemielabor, Waffenschmiede, Recyclinghof und Forschungslabor zählen zum Handwerk, die Funkstation zu Tor und Straße.
- Die Bereiche stehen je Gebiet im Lageplan. In alten Spielständen bleibt alles stehen, wo es ist.

### Verschönern (bestätigt, Zahlen [V])
Die Basis lässt sich Stück für Stück auf Vordermann bringen. Man tippt an, was man verbessern will. Es kostet Material und Arbeitszeit, das Ergebnis bleibt sichtbar.

- **Ruinen:** aufräumen, sichern, wieder aufbauen. Es gibt zwei Arten:
  - **Zierruinen:** Der Spieler wählt am Ende, was daraus wird, z. B. Kapelle, Museum oder Blumenhaus. Nutzen nur Moral.
  - **Ruinen mit Bestimmung:** Sie ergeben ein festes Gebäude, z. B. eine Krankenstation, oder ein **einzigartiges**, das man sonst nicht bauen kann. Sie brauchen keinen Bauplatz und kommen vor allem in eingenommenen Basen vor. Was daraus wird, steht im Inhalt des Gebiets.
- **Straße:** Wrack wegräumen, Risse flicken, pflastern, Laternen
- **Wege:** Trampelpfad, Kies, Pflaster
- **Feuerstelle, Zaun, kleine Deko:** Bänke, Überdachung, Beete, Bäume, Lichterketten, Statue
- **Nutzen:** etwas Moral mit Obergrenze, Feste werden etwas besser. Zum Überleben ist nichts davon nötig.

Umgesetzt: Jede Stufe bringt Schönheit. 1 Schönheit = 0,25 Moral, höchstens 10, und 0,0125 Festpunkte, höchstens 0,5. Stufen, Kosten und Auswahl stehen in `zier.csv` und `zierstufen.csv`, die Orte je Gebiet im Lageplan. Beim Aufräumen fällt Material an. Gearbeitet wird wie auf jeder Baustelle, mit gemeinsamer Reihenfolge. Die letzte Auswahl lässt sich später umgestalten.

In Gebiet 1 gibt es eine Zierruine und einen verschütteten Keller mit Bestimmung. Er wird zum einzigartigen **Gewölbekeller** (500 kg Lagerplatz). Ruinen, die eine Station mit Arbeitsplätzen ergeben, kommen mit den eingenommenen Basen.

## 3.2 Gebäude
26 Gebäude mit Bauplatz, siehe `gebaeude.csv` (in `src/content/`). Mit den Speziallagern (3.3) werden es in Etappe 8 insgesamt 29. Von Unterkünften und Feldern braucht man mehrere. Nicht alles passt in die Basis, der Rest gehört in eingenommene Orte. Das ist Absicht.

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
Jeder Standort hat ein eigenes Lager mit Gewichtsgrenze.

**Allgemeines Lager** (`lager`): nimmt alles außer Strom, ohne Bonus. Es muss immer ausreichen, Speziallager lohnen sich, sind aber nie Pflicht.

**Speziallager** (bestätigt, Zahlen [V]): fassen bei ähnlichen Kosten mehr, aber nur ihre Warenart. Sie füllen sich zuerst, der Rest landet im allgemeinen Lager. Die Größe wächst mit der Leistung der Stufe. Strom lagert nur im Stromspeicher.

| Lager | Inhalt | Stufe 1 | Stufe 2 | Stufe 3 | Stufe 4 | Stufe 5 |
|---|---|---|---|---|---|---|
| Vorratshaus (ersetzt das Kühlhaus) | Nahrung | Verderb -20 % | -35 % | Kühlung, -67 % | -80 % | -90 % |
| Wasserlager | Wasser, Getränke | filtert 50 l am Tag | 100 l | Sprudler | Sprudler schneller | sammelt Regenwasser |
| Materiallager | Rohstoffe, Zwischenprodukte | Bautempo +5 % | +8 % | +12 % | +16 % | +20 % |
| Ausrüstungskammer | Waffen, Werkzeug, Kleidung | Reparaturkosten -10 % | -15 % | -20 %, einfache Reparaturen von selbst | -25 % | -30 %, Trupps rüsten sich selbst aus |
| Stromspeicher (Teil des Stromhauses) | Strom | 20 kWh | 30 kWh | 46 kWh | 68 kWh | 100 kWh |

- **Sprudelwasser:** 0,8 l zählen so viel wie 1 l Trinkwasser, 1 l füllt also 1,25 Wasser.
- Der Stromspeicher verliert mit jeder Stufe weniger Strom beim Speichern.
- Kühlung und Sprudler brauchen Strom. Wie bei allen Gebäuden ist ab Stufe 3 Forschung nötig.

**Versorgungsrouten** halten Mindestmengen automatisch vor, z. B. „immer 20 Gerichte“. Transporte brauchen Personen, eventuell Treibstoff, und können überfallen werden.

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
