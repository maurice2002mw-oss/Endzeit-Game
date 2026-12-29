# 5. Einwohner

## 5.1 Person
Name, Alter, Werte (Gesundheit, Nahrung, Wasser, Energie, Strahlung), 14 Fähigkeiten, 2 bis 3 Eigenschaften (z. B. fleißig, ängstlich, Nachtmensch, Einzelgänger), Beziehungen, drei Wertebalken, Ausrüstung.

Es gibt keine Obergrenze an Einwohnern pro Gebiet. Grenze sind die Schlafplätze je Standort.

**Fähigkeiten (0 bis 20):** Kraft, Ausdauer, Geschick, Nahkampf, Fernkampf, Erkundung, Umgang, Bau, Handwerk, Technik, Landwirtschaft, Kochen, Medizin, Forschung. Sie steigen nur durch Nutzung oder Lernen.

| | Höchststufe | Lerntempo |
|---|---|---|
| Begabung (1 bis 2) | 20 | x 2 |
| normal | 16 | x 1 |
| Schwäche (1) | 10 | x 0,5 |

Stufe n braucht 4 x n Übungsstunden, von 0 auf 20 also 840 [V].

**Wirkung:** Bonus B = 4 % je Stufe der Hauptfähigkeit + 2 % je Stufe jeder Nebenfähigkeit (1 bis 3 Stück). Bei Stationen gilt Tempo = Grundtempo x (1 + B). Zuordnung der Gebäude in `gebaeude.csv` (in `src/content/`); Stationen in Orten übernehmen die Zuordnung des entsprechenden Gebäudes.

| Aktion | Haupt | Neben |
|---|---|---|
| Nahkampf | Nahkampf | Kraft, Geschick |
| Fernkampf | Fernkampf | Geschick |
| Schleichen | Erkundung | Geschick |
| Bauen, Restaurieren | Bau | Kraft, Handwerk |
| Recycling | Handwerk | Technik |

**Rang [V]:** Lehrling 0 bis 5, Geselle 6 bis 11, Fachkraft 12 bis 17 (kann Standorte leiten), Meister 18 bis 20 (meisterhafte Qualität möglich).

**Neue Einwohner** bringen Stufen passend zur Herkunft mit, z. B. ein Arzt Medizin 10 bis 14.

### Automatische Skills

| Fähigkeit | Stufe 5 | Stufe 12 | Stufe 20 |
|---|---|---|---|
| Kraft | +5 kg | +10 kg | trägt für zwei |
| Ausdauer | -10 % Energie | -20 % Energie | Nachtschicht ohne Nachteil |
| Geschick | +5 % Tempo | +10 % Tempo | keine Unfälle |
| Nahkampf | Block | Konter | Leibwächter |
| Fernkampf | spart Munition | Deckungsfeuer | Scharfschütze |
| Erkundung | +10 % Funde | +20 % Funde | führt Trupps sicher |
| Umgang | Team-Moral +2 | Team-Moral +4 | Verhandler |
| Bau | +10 % Tempo | +20 % Tempo | Bauleiter |
| Handwerk | -5 % Material | -10 % Material | Meisterstücke |
| Technik | -10 % Verbrauch | -20 % Verbrauch | keine Ausfälle |
| Landwirtschaft | +5 % Ertrag | +10 % Ertrag | keine Dürreschäden |
| Kochen | -5 % Zutaten | -10 % Zutaten | Lieblingskoch, Moral +3 |
| Medizin | +10 % Heilung | +20 % Heilung | Chirurg |
| Forschung | +5 % Punkte | +10 % Punkte | Projektleiter |

Die höhere Stufe ersetzt den gleichartigen Bonus der niedrigeren.

### Lernen

| Art | Tempo |
|---|---|
| normale Nutzung | x 1 |
| allein an einer Lernstation | x 1,5 |
| mit Lehrer | x 2 + 0,1 je Stufe Unterschied, höchstens x 4 |

Lehrer brauchen mindestens 1 Stufe Vorsprung und lehren höchstens bis zur eigenen Stufe. Die Größenstufe der Lernstation begrenzt die Lernhöhe (4 je Stufe) und die Zahl der Lernenden. 14 Stationen: Kraftraum, Laufstrecke, Parcours, Kampfring, Schießstand, Kartenraum (Kaserne); Gesprächsraum, Übungsbaustelle, Lehrwerkstatt, Technikraum, Lehrgarten, Lehrküche, Übungskrankenzimmer, Lesesaal (Schule).

## 5.2 Bedarf
Pro Tag **10 Nahrungspunkte und 3 l Wasser**, individuell x0,8 bis x1,2, mal Belastung: leicht x1, mittel x1,25, schwer x1,5, Kinder x0,5.

**Energie [V]:** 0 bis 100, sinkt pro Arbeitsstunde um 5 / 7 / 9 (leicht / mittel / schwer), steigt im Schlaf um 12,5 pro Stunde. Unter 20 sinkt das Tempo um 30 %.

Dauerhaft gute Gerichte erhöhen die Maximalwerte von Gesundheit, Nahrung, Wasser und Energie langsam von 100 auf höchstens 130. Bei schlechter Ernährung sinken sie wieder auf 100.

## 5.3 Arbeit und Schichten

| Stunden | Leistung in Stunden | Moralwirkung |
|---|---|---|
| 6 | 6,0 | +10 |
| 8 | 8,0 | 0 |
| 10 | 9,5 | -8 |
| 12 | 11,0 | -20 |

Je Station 1 bis 4 Schichten, z. B. 3 x 8 oder 4 x 6. Ab der 9. Stunde steigt die Unfallgefahr. Nachtschicht senkt die Moral, außer bei Nachtmenschen.

## 5.4 Moral (0 bis 100)
Ändert sich nur **einmal pro Woche** im Wochenbericht, mit Begründung.

**Berechnung [V]:** Zielwert = 50 + Summe der Wirkungen (Arbeitszeit, Essen, Schlafplatz, Sicherheit, Beziehungen, Ort, Entscheidungen, Übereinstimmung der Werte von -15 bis +15). Die Moral bewegt sich pro Woche um die Hälfte des Abstands zum Zielwert.

Unter 40 sinkt die Leistung um 15 %, unter 20 um 30 %. Wer in zwei Wochenberichten nacheinander unter 20 liegt, verlässt die Siedlung. Es gibt keinen Aufstand.

**Wertebalken:** Jeder Einwohner und die eigene Fraktion haben dieselben drei Balken von -100 bis +100: Mitgefühl oder Härte, Freiheit oder Ordnung, Natur oder Technik. Je näher sie beieinanderliegen, desto besser.

**Beziehungen (-100 bis +100):** ab 40 Freunde (+5 % Tempo zusammen), ab 80 enge Freunde oder Partner (schützen sich im Kampf, Kinder möglich), unter -40 Rivalen (-10 % Tempo zusammen, Moral sinkt).

## 5.5 Wohnen und Nachwuchs
Jeder braucht ein Bett, Notunterkünfte sind vorübergehend möglich und senken die Moral. Paare bekommen nur Kinder, wenn Betten frei sind. Kinder sind nach **einem Spieljahr (112 Tage)** erwachsen. Tod durch Altersschwäche gibt es nicht.

## 5.6 Gesundheit
Unter 50 Gesundheit sinkt die Leistung, unter 25 ist die Person bettlägerig.

| Verletzung | Behandlung | Heilung |
|---|---|---|
| Schnitt, Prellung | Verband | 2 bis 4 Tage |
| tiefe Wunde | Verband, Desinfektion | 7 Tage |
| Bruch | Schiene, Ruhe | 30 Tage |
| Schusswunde | Operation, Schmerzmittel | 20 Tage |
| Verbrennung | Salbe, Verband | 14 Tage |

- Unbehandelte offene Wunden entzünden sich, das braucht Antibiotika und kann tödlich sein.
- **Krankheiten:** Erkältung (als einzige ansteckend), Lebensmittelvergiftung, Durchfall, Unterkühlung, Hitzschlag, Erschöpfung. Keine Seuchen.
- **Behandlungsorte:** unterwegs einfache Versorgung, Krankenecke für Leichtes, Krankenstation für Brüche, Entzündungen und Strahlung, Operationssaal oder Krankenstation Stufe 4 für Lebensgefahr.
- Schwere Verletzungen hinterlassen in 15 % der Fälle Dauerfolgen, z. B. Hinken. Gute Medizin senkt das Risiko, Prothesen kommen in späteren Gebieten.

**Strahlung (0 bis 100):** ab 25 Übelkeit (-10 % Leistung), ab 50 täglicher Gesundheitsverlust, ab 75 beginnt eine Frist von 5 Tagen, bei deren Ende oder bei 100 wird die Person zum Verstrahlten. Sinkt von selbst um 1 pro Tag.

**Der Anführer** stirbt nicht und wird nicht zum Verstrahlten. Bei 0 Gesundheit oder 100 Strahlung fällt er 14 Tage aus.

## 5.7 Verwaltung
Der Spieler legt je Standort Schichten und Prioritäten fest, die Leute verteilen sich nach Fähigkeiten selbst. Einzelne lassen sich fest zuweisen. Ein Standortleiter übernimmt auf Wunsch alles.

Die Übersicht zeigt je Person Porträt, Name, Aufgabe, Werte und **alle Fähigkeiten als Symbol mit Zahl**. Beim Antippen öffnet sich ein **Steckbrief** mit kurzer Geschichte, Werten, Fähigkeiten als Balken, Arbeitstempo, Arbeit und Schicht, Essen und Trinken. Filtern und Sortieren geht nach jeder Fähigkeit.

**Umgesetzt (Paket B):** einfache Moral ohne Beziehungen und Werte, Überstunden je nach Dringlichkeit eines Auftrags, Reiter „Ereignisse“. Die Zahlen stehen in `dringlichkeit.csv`, `moralgruende.csv`, `anlaesse.csv`, `aufwand.csv`, `belohnungen.csv`, `aktionen.csv` und `regeln.json`.

## 5.8 Feste
Im Gemeinschaftshaus, je Standort höchstens eines in 14 Tagen [V].

| Fest | Wann | Kosten je Person [V] | Wirkung |
|---|---|---|---|
| Frühlingsfest | Frühling, Tag 14 | 1 Gericht, 1 Softdrink | Beziehungen +10 |
| Sommerfest | Sommer, Tag 14 | 1 Gericht, 2 Softdrinks | Energie-Maximum +5 für 14 Tage |
| Erntefest | Herbst, Tag 20 | 2 Gerichte | Moral +10, Ansehen +2 |
| Winterfeier | Winter, Tag 14 | 2 Gerichte, 1 Softdrink | Moral +15 |
| Eigenes Fest | Hochzeit, Sieg, Geburt | 1 Gericht | Moral +5 |

Feste sind freiwillig. Die Moral wirkt wie immer im nächsten Wochenbericht. Während eines Fests ruht die Arbeit, auch feindliche Gruppen können das ausnutzen. Befreundete Fraktionen lassen sich einladen (Ruf +3).

### Planbare Ereignisse (Wunsch des Auftraggebers, Zahlen noch offen)
Unter „Einwohner“ gibt es einen eigenen Reiter für alle gesellschaftlichen Aktionen und absehbaren Ereignisse. Beispiel Volksfest: Der Spieler bestimmt **Planungsdauer und Aufwand**, beides macht das Fest besser. Es kostet Rohstoffe und Arbeit. Mögliche Belohnungen: Moral, bessere Fähigkeiten für alle, Boni, Laschen, seltene Items, Ausrüstung und Rohstoffe.

## 5.9 Persönliche Ziele
Etwa jeder dritte Einwohner hat ein Ziel, das er erst ab Moral 50 oder nach einiger Zeit verrät. Es wird zu einem Auftrag ohne Frist.

| Art | Beispiel | Belohnung |
|---|---|---|
| Jemanden finden | die verschwundene Schwester | neuer Einwohner, enge Beziehung |
| Etwas zurückholen | das Werkzeug des Vaters | besonderes Einzelstück |
| Abrechnen oder vergeben | ein früherer Peiniger | Eigenschaft, Verschiebung der Werte |
| Etwas lernen | Medizin 12 erreichen | dauerhaft schnelleres Lernen |
| Etwas aufbauen | eine Schule für die Siedlung | Moral für alle |

- Erfüllte Ziele geben dauerhaft +10 auf den persönlichen Moral-Zielwert. Bewusst abgelehnte senken ihn um 5.
- Ziele entstehen aus Vorlagen mit Platzhaltern. Gesuchte Personen und Dinge liegen an festen, erreichbaren Orten im aktuellen Gebiet.
- Höchstens 5 Ziele gleichzeitig offen.
