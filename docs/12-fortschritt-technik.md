# 12. Fortschritt und Technik

## 12.1 Anführer

**Level:** EP durch fast alle Aktionen: Essen 1, neues Feld 1, Raum durchsucht 3, Herstellen 1 bis 20, Gegner 10 bis 50, Ort eingenommen 50, Auftrag 50 bis 200, Boss 500. Essen gibt höchstens 3-mal täglich EP [V]. Jedes Level gibt 1 Skillpunkt, ohne Obergrenze.

EP von Level 1 auf 2: 100. Danach steigt der Bedarf von Level n auf n+1 jeweils um **20 % x 0,93^(n-1)**. Er nähert sich so etwa 1.500 EP und bleibt dann fast gleich.

**Fähigkeiten:** dieselben 14 wie bei Einwohnern (5.1), überall bis 20, Lerntempo x1,5. Er kann an Lernstationen lernen und lehren.

**Skills:** Jede Fähigkeit schaltet bei 2, 5, 8, 12, 16 und 20 einen Skill frei, der mit Skillpunkten gekauft wird. Der Skill auf Stufe 12 ist jeweils einzigartig und verändert das Spiel spürbar. Dazu Kombi-Skills mit zwei Voraussetzungen. Alle Skills in `skills_anfuehrer.csv` (in `src/content/`), „endlos“ heißt ohne Ranggrenze.

**Endlos-Skills schwächen sich ab:** Rang n bringt Grundwert / (1 + 0,05 x (n - 1)). Rang 1 zählt voll, Rang 21 halb, Rang 41 ein Drittel. Die Oberfläche zeigt immer den Gewinn des nächsten Rangs.

**Start:** 15 Punkte frei auf Fähigkeiten verteilen, höchstens 5 je Fähigkeit, oder eine Vorgeschichte wählen (Sanitäter, Mechaniker, Jäger, Händler).

## 12.2 Gebiete

| Nr. | Gebiet | Landschaft und Herausforderung | Besonderer Ort | Boss |
|---|---|---|---|---|
| 1 | Niemandsland | Vorstadt und Felder, Tutorial | Baumarkt | Plündererchef |
| 2 | Grünland | Äcker, Wälder, Flüsse, harte Winter, viel Wild | großer Bauernhof | mutierter Riesenkeiler |
| 3 | Handelsstraße | Autobahn, Überfälle | Tankstelle | motorisierte Bande |
| 4 | Kontor | Hafenstadt, hohe Preise, Diebe | Containerhafen | Schmugglerkönig |
| 5 | Schmugglerpässe | Gebirge, langsame Wege, Hinterhalte | Bergwerk | Deserteurshauptmann |
| 6 | Garde | Festungen, strenge Regeln, Horden | Autofabrik | Horde |
| 7 | Altes Testgelände | Wüste, Wassermangel, Minen | Munitionsfabrik | außer Kontrolle geratener Panzer |
| 8 | Archiv | Großstadt, viele Etagen, Laborwesen | Kraftwerk | Mischwesen |
| 9 | Flüchtlingsweg | Sumpf, viele Hilfesuchende | Krankenhaus | Anführer der Menschenjäger |
| 10 | Eintracht | Planstadt, Spitzel, Forderungen | Großfabrik | der Vorsteher |
| 11 | Aschefelder | verbrannte Wälder, Giftregen | Chemiewerk | Sektenprophet |
| 12 | Erwachte | Krater, nur mit Strahlenschutz | Reaktor | der Erste Erwachte |
| 13 | Totes Land | kaum Nahrung und Beute | Vorratslager | unkenntliche Kreatur |
| 14 | Stille | Eis, Dunkelheit, Sabotage | Kommandobunker | Anführer der Stille |

Ungerade Nummern ab 3 sind Zwischengebiete. **Version 1: nur Gebiet 1 und 2.** Der besondere Ort jedes Gebiets sollte etwas freischalten, das später gebraucht wird.

## 12.3 Abschluss eines Gebiets
1. Alle feindlichen **Basen** sind beseitigt. Außenposten zählen nicht. Plünderer, Soldaten und Stille müssen besiegt werden, die Sekte besiegt oder zur Kapitulation gebracht. Andere Fraktionen zählen als erledigt, solange sie nicht verfeindet sind.
2. Einwohnerziel erreicht: Startgebiet 25, Grünland 60 [V]. Zwischengebiete haben kein Ziel.
3. Der Gebietsboss ist besiegt [V].

Mindestens zu besiegen: 6 Basen im Startgebiet, 10 im Grünland.

## 12.4 Gebietswechsel
- **Durchgänge** am Kartenrand verbinden Nachbargebiete. Der nächste öffnet sich mit dem Abschluss.
- Mit kommen der Anführer, bis zu 7 Begleiter mit Ausrüstung, Fahrzeuge, so viel Vorrat wie tragbar, Vermögen, Forschung und Ruf.
- **Nur das betretene Gebiet wird berechnet.** Beim Verlassen kehren Trupps heim, das Gebiet wird eingefroren: Bestand, Lagerplatz und Tagesüberschuss werden gespeichert. Beim Betreten wird die vergangene Zeit in einem Schritt nachgerechnet, mit Bericht und ohne Katastrophen.
- Aus der Ferne sind keine Befehle möglich. Durch abgeschlossene Gebiete gibt es Schnellreise von Durchgang zu Durchgang, sie kostet Zeit und Verpflegung.

**Bestellungen** in anderen eigenen Gebieten, begrenzt auf Bestand + Überschuss x vergangene Tage:

| Art | Kosten | Voraussetzung |
|---|---|---|
| Selbst abholen | Warenpreis | Anführer reist hin |
| Liefern lassen | Warenpreis + Lieferkosten | Handelsstation |
| Abholen lassen | Warenpreis + Verpflegung, evtl. Treibstoff | Handelsstation, freie Einwohner |

## 12.5 Ansehen des Anführers (0 bis 100, je Gebiet, Start 50)
Unter 30 kosten Waren dort 20 % mehr, 30 bis 49 normal, 50 bis 69 20 % weniger, 70 bis 89 40 %, ab 90 60 %. Änderung im Wochenbericht: gute Versorgung +1 bis +3, gewonnene Verteidigung +3, Hunger -5, Griff in die Kasse -3 bis -10.

## 12.6 Oberfläche
- Hochformat, Bedienung mit einer Hand, Schaltflächen mindestens 44 Punkte groß
- **Oben:** Vorräte, Datum, Uhrzeit, Zeitsteuerung
- **Unten:** Basis, Karte, Einwohner, Arbeit, Mehr (Forschung, Fraktionen, Berichte, Anführer, Einstellungen)
- **Einwohner:** Übersicht, Schichten, Pinnwand, Ereignisse. **Arbeit:** Arbeitsplätze (mit Aufträgen und Anführerplatz), Baustellen, Lager, Welt (Erkundung, Kämpfe, Transporte)
- **Aufbau aller Fenster:** oben das Wichtigste, dann Personen mit Porträt, dann ein Knopf zu den Einstellungen, unten Einzelheiten zum Aufklappen. Jede Arbeit hat überall dieselbe Farbe. Bei Stationen ist der Schichtplan das Wichtigste.
- Jede Zahl erklärt sich beim Antippen: woraus sie sich zusammensetzt und wie sie sich ändert
- Warnungen führen direkt zur Ursache
- **Schreibstil (Vorgabe des Auftraggebers):**
  - *Namen und Infotexte* (Items, Reiter, Knöpfe, Meldungen, Erklärungen): rein sachlich und informativ, Telegrammstil, unvollständige Sätze erwünscht. Beispiel: „Trinkwasser knapp. Vorrat 2 Tage.“ Keine Anrede, keine stimmungsvollen Namen, keine Fragen als Überschrift („Bautrupp“ statt „Wer baut?“).
  - *Story-Texte* (Hintergründe der Leute, Beschreibungen von Items und Gebäuden, Ereignisse, Gesprochenes): erzählend, mit Atmosphäre. Beschreibungen mit leichtem, trockenem Humor. Beschreibungen stehen in `beschreibungen.csv` und erscheinen nur im Fenster des jeweiligen Objekts. Jede Etappe schreibt sie für ihre neuen Items und Gebäude mit.
- **Stil:** schlichte 2D-Ansicht von oben, gedeckte Farben, zuerst einfache Formen als Platzhalter. Grafiken über Kennungen austauschbar.

## 12.7 Technik

**Inhalte als Daten.** Jeder Gebietsordner enthält Karte, Orte, Grundrisse, Items, Rezepte, Forschung, Gebäude, Skills, Gegner, Ereignisse, Aufträge, Verbreitung, Wetter, Boss und Texte. Inhalte können ergänzen oder auf Vorhandenes verweisen.

**Wirkungen als Bausteine.** Inhalte beschreiben Wirkungen nur über eine feste Liste, z. B. `wert_plus`, `tempo_faktor`, `schutz_gegen`, `schaltet_frei`, `gibt_item`, `aendert_ruf`, `startet_ereignis`, `aendert_feld`, `startet_kampf`. Neue Mechanik bedeutet: einen allgemeinen Baustein ergänzen, dokumentieren und testen, keinen Sonderfall für ein einzelnes Gebiet.

**Inhaltsprüfung** bei jedem Start der Entwicklung und in den Tests: fehlende Verweise, doppelte Kennungen, Items ohne Quelle, unerreichbare Forschung, Kreise in Voraussetzungen, Ortstypen mit gleicher Raumauswahl, Ereignisse ohne gültige Aktion.

**Spielstände:** Versionsnummer, Umwandlung alter Stände, automatisch zum Tageswechsel und vor Kämpfen, 3 Plätze plus Export als Datei. Neue Gebiete dürfen alte Stände nicht zerstören.

**Leistungsziele [V]:** 200 Einwohner und 20 Standorte flüssig bei x60, 28 Tage vorspulen unter 1 Sekunde, Spielstand unter 5 MB, Karte mit 60 Bildern pro Sekunde beim Verschieben.

## 12.8 Chronik
Das Spiel schreibt die Geschichte der Siedlung automatisch mit: Gründung, neue Einwohner, Geburten, Hochzeiten, Feste, eingenommene Orte, Siege, Verluste, erfüllte Ziele, Bündnisse, Begegnungen mit dem Rivalen, Gebietswechsel.

- Kurze Einträge aus Textvorlagen mit Datum und Beteiligten, filterbar nach Person, Ort und Art
- **Gedenktafel** für Verstorbene mit Lebenslauf: Herkunft, Beruf, beste Fähigkeit, wichtigste Taten, Todesumstände
- Jahresrückblick alle 112 Tage und Gesamtrückblick nach dem Finale
- Die Chronik reist mit dem Anführer durch alle Gebiete. Einträge werden kompakt als Kennung mit Werten gespeichert, nicht als fertiger Text.
- Technisch hört sie nur auf Meldungen der Spiellogik und verändert selbst nichts.
