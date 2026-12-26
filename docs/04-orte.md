# 4. Eingenommene Orte

Alle Häuser und Basen sind einnehmbar. 35 Ortstypen stehen in `orte.csv` (in `src/content/`).

## 4.1 Grundrisse
- Jedes Kartenfeld (100 x 100 m) hat einen Grundriss von oben, je Etage eine Ansicht. Das Umfeld eines Gebäudes gehört dazu.
- Je Ortstyp gibt es 1 bis 5 feste Grundrisse, die sich vor allem in der Größe unterscheiden. Große Orte belegen mehrere Felder. Höchstens eine Gebäudeart pro Feld.
- Straßen, Flüsse, Wiesen und Wald nutzen Standardvorlagen und passen sich nur an Gebiet und Nachbarfelder an.
- **Gegnerbasen** werden wie die Hauptbasis von oben mit festen Bauplätzen gezeigt.

**Datenmodell:** Ort → Etagen → Räume. Raum: Fläche in m², Nachbarräume, tragende Wände, frei oder spezifisch, vorhandene Einrichtung mit Zustand, lose Beute, optional Station. Hallen sind in Teilbereiche geteilt, die wie Räume behandelt werden.

## 4.2 Ortsstatus

Voraussetzung: von Gegnern befreit und komplett erkundet.

| Stufe | Wirkung | Kosten |
|---|---|---|
| 1 Eingenommen | nur Markierung und Anzeige des Bedarfs für Stufe 2, keine Sicherheit, kein Unterschlupf. Andere, auch freundliche Menschen können den Ort jederzeit übernehmen. Einbauten dürfen recycelt werden. | keine |
| 2 Gesichert | sicherer Aufenthalt, Verlust nur noch durch feindlichen Angriff, Eingang ausbaubar | Holz für Fenster und Türen, 1 Schloss, feste Dauer unabhängig von Fähigkeiten, auch durch den Trupp machbar |
| 3 Bewohnbar | Stationen baubar oder reparierbar, Moral und Arbeitstempo -15 % | viel Arbeit, wenige Ressourcen passend zum Ortstyp |
| 4 Saniert | Moral und Tempo normal, Verteidigung +10 %, Überfälle -20 % | viele Ressourcen, viel Arbeit |
| 5 Dekoriert | Moral und Tempo +10 %, niemand sträubt sich gegen den Umzug | viele Ressourcen und bestimmte Items |

**Kostenfaktoren:** Größe x1 / x1,5 / x2,5 / x4 / x7 für alle Stufen. Zustand (gut erhalten x0,7, beschädigt x1, stark beschädigt x1,6, Ruine x2,5) nur für Stufe 2 und 3. Der Ortstyp bestimmt die Grundkosten.

**Umzug aus der Hauptbasis:** Moral -15 bei Stufe 3, -5 bei Stufe 4, 0 bei Stufe 5. Freiwillige und Leute, deren Freunde oder Familie mitkommen, haben keinen Verlust.

**Looten:** Vor dem Einnehmen nur lose Gegenstände. Geplünderte Orte bleiben leer, können aber von Gegnern oder Tieren neu bezogen werden, solange sie nicht gesichert sind.

## 4.3 Räume und Stationen

Pro Raum eine Station oder ein Bereich. Für jeden Raum gibt es drei Möglichkeiten:
- **Reparieren:** vorhandene Station instand setzen, 40 % der Baukosten
- **Leerräumen:** recyceln, danach freier Raum
- **Umbauen:** recyceln und anderes bauen, volle Kosten

**Freie Räume** (überall): kleine Werkstatt, Reparaturecke, Krankenecke, Schlafbereich, Kochstelle, Lagerregale, Aufenthaltsecke, Wachposten, Trainingsecke, Kräuterkästen, Kleingenerator, Wassertank, Funkecke. Höchstens Größenstufe 3.

**Spezifische Räume:** nur die beim Ortstyp gelisteten Stationen, bis Größenstufe 5. Dieselbe Station darf in mehreren Ortstypen vorkommen, aber kein Ortstyp hat genau dieselbe Auswahl wie ein anderer. Die Inhaltsprüfung muss das sicherstellen.

| Größe | Fläche | Plätze | Tempo pro Person | Materialverbrauch |
|---|---|---|---|---|
| 1 Klein | Mindestfläche | 1 | normal | normal |
| 2 Mittel | x 2 | 2 | +10 % | -5 % |
| 3 Groß | x 4 | 4 | +20 % | -10 % |
| 4 Sehr groß | x 7 | 7 | +35 % | -15 % |
| 5 Industriell | x 12 | 12 | +50 % | -20 % |

- Die Mindestfläche ist je Station verschieden (Werkstatt 10 m²). Rezepte verlangen eine Mindestgröße.
- Angrenzende Räume derselben Etage lassen sich zusammenlegen, außer durch tragende Wände. Rückgängig machen geht, wenn die Station verkleinert oder abgebaut wird.
- Bereiche ohne Produktion bieten statt Tempo mehr Betten, Lagerplatz oder Behandlungsplätze.
- Die Oberfläche zeigt vor dem Bauen die erreichte Stufe und die fehlenden m² zur nächsten.
- Größere Stationen brauchen mehr Strom und Wasser.

**Einzigartige Stationen:** 2 bis 4 pro Gebiet, auf der Karte markiert, nur reparierbar, nirgends nachbaubar, feste besondere Werte. Vor dem Recyceln warnen.

### Vorlagen
Mit einem Tipp lässt sich ein ganzer Ort einrichten, z. B. „als Werkstatt“, „als Wohnort“, „als Lager“, „als Bauernhof“ oder „ausgewogen“.
- Die Vorlage plant Reparatur, Umbau und Zusammenlegen passend zum Grundriss und zeigt vorher Kosten, Dauer und Ergebnis.
- Sie repariert Vorhandenes zuerst, nutzt spezifische Räume passend und recycelt nie einzigartige Stationen.
- Der Plan ist vor dem Start in jedem Raum änderbar. Eigene Pläne lassen sich als Vorlage speichern und auf Orte desselben Grundrisses anwenden.

## 4.4 Eingang

| Stufe | Außen (nur mit Außenfläche) | Innen |
|---|---|---|
| 1 | Barrikade | verstärkte Tür |
| 2 | Stacheldraht und Licht | Alarm und Fallen |
| 3 | Geschütz | Sicherheitsschleuse |

Jede Stufe bringt +10 Verteidigung.
