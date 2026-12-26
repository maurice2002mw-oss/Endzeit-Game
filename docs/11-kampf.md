# 11. Kampf und Sicherheit

## 11.1 Kampfsystem
Zwei Seiten stehen sich in fester Aufstellung mit Abstand in Metern gegenüber. Alle handeln automatisch im Takt ihrer Waffe, der Spieler gibt Befehle. Der Kampf ist jederzeit pausierbar, die Spieluhr steht.

**Ablauf [V]:** Startabstand je nach Gelände 10 bis 100 m (Räume 5 bis 10 m). Nahkämpfer rücken mit 3 m pro Sekunde vor, bis ihre Reichweite genügt. Längere Nahkampfwaffen schlagen beim Zusammentreffen zuerst zu.

**Formeln [V]** (B = Fähigkeitsbonus aus 5.1 als Zahl, z. B. 0,4):
- Präzision nach Entfernung: P = max(5, Grundpräzision - Verlust x Abstand / 10). Nahkampf ohne Verlust.
- Trefferchance = P x (0,7 + 0,5 x B), minus 25 Punkte bei Deckung des Ziels, zwischen 5 und 95 %
- Schaden = Waffenschaden x (1 + 0,5 x B) x (0,9 bis 1,1) x (1 - Schutz)
- Gegner nutzen ihre Tabellenwerte ohne Bonus.
- Schwierigkeitsgrad und Gebiet wirken auf Gesundheit und Schaden der Gegner.

**Befehle:** Ziel wählen, Deckung, vorrücken, zurückfallen, Gegenstand aus dem Schnellzugriff, Rückzug. Skills bringen weitere. Befehle haben eine kurze Abklingzeit.

**Ausgang:** Bei 0 Gesundheit fällt eine Person aus. Ohne Hilfe innerhalb von 10 Spielminuten nach dem Kampf droht der Tod, außer beim Anführer. Gegner können fliehen oder sich ergeben. Lärm kann Verstrahlte als Nachhut anlocken.

**Vor dem Kampf** entscheiden Schleichen, Hinterhalt und Ablenkung über Startabstand und erste Treffer. Die Einschätzung zeigt eine grobe Siegchance.

## 11.2 Gegnerbasen und Bosse
- Eroberung in Etappen: Tor → Hof → Hauptgebäude → **Boss**. Zwischen den Etappen heilen, umrüsten oder abbrechen. Nach einem Abbruch erholt sich die Basis über 7 Tage.
- Eroberte Außenposten schwächen die zugehörige Basis um je 5 %.
- Bosse wechseln bei 66 % und 33 % Gesundheit ihr Verhalten. Werte in `gegner.csv` (in `src/content/`), Verhalten aus wiederverwendbaren Bausteinen: Verstärkung rufen, vorstürmen, rasen, Deckung zerstören, fliehen und heilen.

## 11.3 Angriffe auf Standorte
- **Wer:** alle feindlichen Gruppen. Reiche Lager, Lärm, Licht und schwache Verteidigung ziehen sie an.
- **Häufigkeit:** Hauptbasis alle 10 bis 15 Tage (je nach Schwierigkeit), andere Standorte seltener und nach Ortstyp. Höchstens ein großer Angriff gleichzeitig, die ersten 10 Tage sind ruhig.
- **Vorwarnung:** keine ohne Wache, 2 Stunden mit Wachturm, bis 6 Stunden mit Funk und Spähern.
- **Hauptbasis:** Kampf in Etappen: Zaun → Hof → Hauptgebäude. **Andere Standorte:** selbst führen oder berechnen lassen, Siegchance vorher sichtbar.
- Verhandeln oder Freikaufen geht nur bei Menschen, nicht bei Sekte und Stille.

| Ausgang | Folge |
|---|---|
| Abgewehrt | Beute, Moral und Ansehen steigen |
| Geplündert | ein Teil der Vorräte weg, Schäden |
| Verloren | Feind besetzt den Standort, Restaurieren kostet nach Rückeroberung die Hälfte |
| Hauptbasis überrannt | Flucht zum nächsten eigenen Standort, Neuaufbau |

Nach der Flucht bleiben Anführer, Vermögen, Überlebende, Forschung, aufgedeckte Karte und andere Standorte erhalten [V].

## 11.4 Gebiet absichern (freiwillig)
Die Grenze ist in Abschnitte geteilt: 48 im Hauptgebiet, 36 im Startgebiet, 24 in Zwischengebieten.

| Maßnahme | Sicherheit | Braucht |
|---|---|---|
| Zaun | +30 % | Material, Wartung |
| Mauer statt Zaun | +45 % | viel Material |
| Verteidigungsposten | +35 % | 6 Leute, deckt 4 Abschnitte |
| Patrouille | +20 % | Leute, evtl. Treibstoff |
| Technik | +20 % | Strom, Munition |

- Höchstens 100 % je Abschnitt. Flüsse, Berge und Küste sichern teilweise von selbst. Verbündete übernehmen auf Wunsch Abschnitte.
- Zu- und Abwanderung von Feinden sinken im Maß der durchschnittlichen Sicherheit.
- Tore und Wildwechsel sind für Freundliche nötig. Ohne Tore sinkt der Ruf beim Kontor.
- Zäune verfallen, Feinde greifen schwache Abschnitte an, erschöpfte Wachen zählen halb.

**Bedienung:** Gesteuert wird in **4 Seiten** (Nord, Ost, Süd, West) mit je einem Viertel der Abschnitte. Der Spieler wählt pro Seite Ziel, Maßnahmen und Budget, z. B. „Norden auf 60 % mit Zaun und Posten“. Das Spiel verteilt Arbeit und Material auf die schwächsten Abschnitte. Einzelne Abschnitte sind nur in der Detailansicht sichtbar und bleiben änderbar.

**Belohnung im Durchschnitt:** 25 % frühere Warnung, 50 % ein Viertel weniger Überfälle, 75 % +5 Moral, 100 % Status „gesichert“ und +10 % Ertrag.
