# Stand

## Bereiche und Verschönern – umgesetzt, Rückmeldung offen
- Jeder Bauplatz gehört zu einem Bereich, Hauptgebäude und erster Brunnen haben einen festen Platz. Gebäude in alten Ständen bleiben stehen.
- Neun Orte zum Verschönern: Ruine, verschütteter Keller, Straße, Wege, Feuerstelle, Zaun, drei Grünflächen. Antippen auf dem Gelände oder „Arbeit, Baustellen“.
- Spielstand-Version 6 (`zier`), ältere Stände werden umgewandelt.
- Selbst entschieden: Schönheit mit Obergrenze für Moral (10) und Feste (0,5 Punkte), Ertrag beim Aufräumen, Umgestalten ersetzt die letzte Auswahl, abgebrochene Arbeiten geben nur unberührtes Material zurück. Die zwei Zierruinen unter der Straße sind entfallen, sie waren auf Handys kaum zu sehen.
- Vorgriff auf „Ruinen mit Bestimmung“: der Gewölbekeller. Stationen aus Ruinen folgen mit den eingenommenen Basen.
- Als Nächstes: Plan für Etappe 3 (Karte) zur Freigabe zeigen.

## Schreibstil – umgesetzt, Ton der Beschreibungen bestätigt: leicht humorvoll
- Alle Infotexte, Namen und Meldungen sachlich im Telegrammstil, keine Fragen als Überschrift, Regel in `docs/12`, 12.6
- Neue Liste `beschreibungen.csv`: erzählende Texte für alle derzeit verfügbaren Gebäude, Items und Gerichte, nur im Fenster des Objekts. Ein Test meldet fehlende.
- Selbst entschieden: „Welt“, „Privates Abteil“ und „Anführerplatz“ bleiben, „Verarbeitete Nahrung“ heißt „Haltbares“. Pinnwand-Wünsche bleiben wörtliche Rede.
- Offen: Name des Spiels

## Menüs neu geordnet – gebaut, Handytest offen
- Bereiche „Einwohner“ und „Betrieb“ mit neuen Reitern (`docs/12`, 12.6), Lager von „Mehr“ nach „Betrieb“, weiter auch im Hauptgebäude
- Stationsfenster mit Schichtplan im Mittelpunkt: Person je Schicht fest einteilen (`teileEin`), Einstellungen hinter einem Knopf
- Baustelle zeigt, wer baut und das voraussichtliche Ende (`fertigUm`), verbunden mit dem Bauen-Fenster
- Keine neuen Spielregeln, Spielstand-Version bleibt 5
- Danach umbenannt: „Betrieb“ heißt „Arbeit“, „Stationen“ „Arbeitsplätze“, „Projekte“ „Baustellen“ (Kennungen im Code unverändert)

## Etappe 2: Basis und Versorgung – gebaut, Handytest durch den Auftraggeber offen

**Fertig**
- Startsiedlung mit Anführer und 4 Leuten, Lager mit Gewichtsgrenze und Verderb
- Nahrung, Wasser, Energie, Gesundheit, Schlaf; Tod, Ausfall des Anführers, Spielende
- 8 Bauplätze, 6 Gebäude, Stufe 1 und 2, Abbruch und Abriss
- Arbeitsverteilung nach Priorität und Können, feste Zuweisung, Aufträge (einmal, Vorrat, dauernd), 4 Anbausorten
- Warnung bei Mangel hält die Zeit an, Tagesbericht der letzten 28 Tage, Vorspulen bis etwas fertig ist
- Spielstände aus Etappe 1 werden umgewandelt und bekommen die Startsiedlung

**„Fertig, wenn“**
- Gut geplant überleben 5 Leute 28 Tage (auch ein ganzes Jahr), ohne Feld verhungern sie: durch Tests abgesichert (`tests/siedlung.test.ts`)

**Vom Auftraggeber bestätigte Übergangslösungen**
- Hauptgebäude Stufe 2 braucht 5 statt 10 Einwohner (`regeln.json`, `stufen[1].einwohner`). **Zurück auf 10, sobald neue Leute dazukommen können.**
- Holz und Stein werden rund um die Basis gesammelt, 1 je Stunde statt 4 (`taetigkeiten.csv`). Mit der Karte prüfen.
- Bretter von Hand in der Werkstatt, halb so schnell wie im Sägewerk (Rezept `bretter_hand`)
- Regen deckt einen festen Teil des Feldwassers, bis es Wetter gibt (`regeln.json`, `regenanteil`)
- Ohne Wasser nach etwa 3, ohne Nahrung nach etwa 10 Tagen tödlich

**Selbst entschieden**
- Die Siedlung rechnet in festen Schritten von 15 Spielminuten statt mit vorausberechneten Raten (Abweichung von 2.1). Einfacher, unabhängig von der Vorspulweise und schnell genug.
- Sammeln lässt 25 % des Lagers frei, sonst verdrängen Holz und Stein Wasser und Ernte.
- Trinkwasser geht vor Feldern und Produktion. Der Brunnen fördert bei 8 Arbeitsstunden 100 l und speichert 300 l Schmutzwasser je Stufe-1-Brunnen.
- Leistung eines Feldes gilt für zwei Personen mit je 8 Stunden am Tag.
- Höchstens 4 Leute je Baustelle, Baustellen nacheinander. Abriss geht sofort.
- Strombedarf und Unfälle werden noch nicht berechnet. Fähigkeiten steigen noch nicht.
- Rezepte haben jetzt eine Kennung, Gebäude eine Spalte `werte`. Zahlen liegen in `regeln.json`, `start.json`, `taetigkeiten.csv`, `anbau.csv`, `startleute.csv`.

**Vom Auftraggeber gewünscht und ins Konzept übernommen (3.3)**
- Allgemeines Lager als Gebäude: Etappe 3
- Speziallager (Vorratshaus, Wasserlager, Materiallager, Ausrüstungskammer, Stromspeicher) mit Vorteilen je Stufe: Etappe 8. Erst dann `gebaeude.csv` anpassen, das Kühlhaus wird zum Vorratshaus (alte Spielstände beachten).

**Nach dem ersten Handytest geändert**
- Rohe Lebensmittel heißen „Rohnahrung“ (Kennung bleibt `nahrung`)
- Kopfzeile zeigt Nahrung, Wasser und Strom mit Bestand und Änderung der letzten 24 Stunden, Einzelheiten als Tabelle. Strom steht bis zu den Generatoren auf 0.
- Die Uhr zählt jede Spielminute einzeln (ab x60 in Zweierschritten)

**Paket A nach dem Handytest: Übersicht und Infos**
- Leute: Reiter Einwohner, Arbeit (Stationen, Automatik, Höchstzahl, Schichtplan) und Pinnwand; Essensregeln für alle und einzeln
- Produktion: Reiter Produktion, Welt (leer bis Etappe 3) und Projekte; das Lager steht jetzt im Hauptgebäude und unter „Mehr“
- Waren, Rezepte, Werte und Fähigkeiten sind antippbar, Texte in `infos.csv`
- Neue Daten: `schichten.csv`, `pinnwand.csv`, `infos.csv`. Spielstand-Version 3, ältere Stände werden umgewandelt.
- Selbst entschieden: vier Schichten zu je 8 Stunden, nachts im Freien 70 % Tempo, Rationen 100/75/50 %. Zettel der Pinnwand entstehen aus der Lage und werden nicht gespeichert.
- Kassenbuch (`engine/buch.ts`): Jede Zu- und Abnahme im Lager trägt ihre Herkunft. Sichtbar je Ware nach Station, Rezept, Bauplatz und Person, für 24 Stunden, gestern oder im Schnitt von 7 Tagen. Ältere Spielstände schreiben ab dem Laden mit.
- Alle Fenster (Ware, Rezept, Person, Aufgabe, Gebäude, Tempo) sind miteinander verbunden, siehe `ui/Fenster.tsx`

**Offen**
- Fehlende Vorprodukte automatisch mitbestellen: Etappe 8
- Balancing: Ein Feld ernährt 5 Leute sehr reichlich. Nach dem Spieltest prüfen.

## Pixeloptik – fertig und online
- Basis leicht schräg von oben, auf Wunsch statt senkrecht (`Basis.tsx`, `karte.ts`, `bauten.ts`): Gelände mit Zaun, Wegen, Feuerstelle, Straße und Ruinen, Tageslicht, Jahreszeiten, Lichter bei Nacht
- Betrieb sichtbar: Rauch, Funken, Wasser, Leute auf Feld und Baustelle. Freie Leute laufen über die Wege (`figuren.ts`, `wege.ts`) und lassen sich antippen.
- Lageplan je Gebiet in `gebiet.json`, geprüft für alle 24 Bauplätze. Ohne eigenen Plan gilt der des ersten Gebiets.
- Hintergrundlandschaft (`Szene.tsx`), Symbole, Rahmen, Knöpfe und App-Symbol in Pixeln
- Neue Abhängigkeit `@fontsource/jersey-10`: freie Pixelschrift für Überschriften, Knöpfe und große Zahlen, offline dabei. Kleine Texte bleiben zur Lesbarkeit in normaler Schrift.
- Neue Abhängigkeit `@fontsource/vt323` (freie Lizenz): nur für die Ziffern, weil 2 und 5 in Jersey 10 kaum zu unterscheiden sind.
- Bewegungen sind reine Zierde und stehen mit der Uhr. Gezeichnet wird etwa 12-mal je Sekunde, das spart Akku.
- Offen: eigene Bilder für spätere Gebäude (bis dahin allgemeines Haus)

## Überarbeitung der Menüs (nach Paket A) – fertig und online
- Fensterkopf mit Pfeil (zurück) und X (alles schließen)
- Änderungen gelten „pro Tag“: Die Logik rechnet einen Tag mit den echten Regeln voraus (`src/engine/prognose.ts`). Ernten zählen anteilig, die nächste Ernte steht dabei.
- Steckbriefe mit Porträt und Geschichte (Daten in `startleute.csv`), alle Fähigkeiten in der Einwohnerliste
- Arbeitsfenster: was gerade läuft, wer wann wo arbeitet, Ertrag pro Tag
- Pixelsymbole (`src/ui/Pixel.tsx`) und Farbfamilien für Abschnitte
- Zettel der Pinnwand werden angenommen. Spielstand-Version 4, ältere werden umgewandelt.
- Bereich „Produktion“ heißt jetzt „Betrieb“, sein erster Reiter „Herstellung“. Er zeigt nur, was gerade läuft. Aufträge aller Stationen liegen hinter einem Knopf.
- Selbst entschieden: Nicht angenommene verschwinden still.

## Etappe 1: Gerüst und Zeit – Funktionen vom Auftraggeber auf dem Handy bestätigt, neue Optik ist online

**Fertig**
- Inhaltslisten in `src/content/` (`basis/`, `gebiet-01/`, `gebiet-02/`) mit automatischer Prüfung
- Uhr, Kalender, Geschwindigkeiten, Vorspulen (bis Ereignis oder Tage), Warteschlange, wiederholbarer Zufall
- 3 Speicherplätze, ein automatischer Platz, Sichern und Laden als Datei, Versionsnummer mit Umwandlungsschritten
- Kopfzeile, fünf Bereiche, installierbar, offline spielbar
- Licht und Farben folgen Tages- und Jahreszeit (`src/ui/stimmung.ts`)
- Tempoauswahl fährt beim Antippen zur Seite aus

**„Fertig, wenn“**
- 28 Tage vorspulen unter 1 Sekunde: durch Test abgesichert
- Vorspulen und normales Laufen gleich: durch Test abgesichert (minutenweise, unregelmäßig, am Stück)
- Spielstand übersteht Neuladen: im Browser im Handyformat geprüft

**Offen**
- Items ohne Quelle sind nur ein Hinweis, bis Anbau und Fundorte umgesetzt sind

## Paket B und Reiter „Ereignisse“ – gebaut, Handytest offen
- Aufträge mit Dringlichkeit (`dringlichkeit.csv`): 0, 2, 4 oder 6 Überstunden, Unfälle, Moral. Überstunden nur, solange der Auftrag laufen kann und die Person nicht zu müde ist. Dringend gibt einen Helferplatz mehr und zieht Leute von Arbeit ab, die nicht `wichtig` ist (`taetigkeiten.csv`).
- Privates Abteil (`siedlung.privat`): zählt zum Lagergewicht, Essen verdirbt auch dort, Leute, Bau und Herstellung greifen nicht zu. Umlagern im Fenster der Ware.
- Anführerplatz in Gebäuden mit `anfuehrerplatz=1`: ohne Schicht bis Energie 0, dann Schlaf bis 90, dann weiter.
- Moral (`engine/moral.ts`, `moralgruende.csv`): Gründe sammeln sich, geändert wird nur im Wochenbericht. Unter 40 und 20 langsamer, zwei Berichte unter 20: Person geht, nie der Anführer.
- Feste, gemeinsames Essen, Ruhetag, Lernabend, Kalender (`engine/feste.ts`, `anlaesse.csv`, `aufwand.csv`, `belohnungen.csv`, `aktionen.csv`)
- Spielstand-Version 5, ältere Stände werden umgewandelt.
- Selbst entschieden: Einmalige Aufträge gehen zunächst ins private Abteil, „Vorrat halten“ und „Dauernd“ ins allgemeine Lager, damit niemand vor vollem Abteil hungert. Beides umstellbar.
- Selbst entschieden: Unfälle kosten 15 bis 35 Gesundheit und sind allein nie tödlich. Jahreszeitenfeste gehen an jedem Tag ihrer Jahreszeit, nicht nur am Stichtag aus `docs/05`. Zwischen zwei Festen liegen 14 Tage.
- Bestätigt: Große Feste brauchen das Gemeinschaftshaus (kommt später), seltene Items als Gastgeschenke erst mit den Händlern.
- Offen für Etappe 7: Beziehungen, Werte, Sicherheit und Lieblingsessen in der Moral, persönliche Ziele, freie Schichtlängen

## Entscheidungen des Auftraggebers
- Pixelgrafik gilt für das ganze Spiel, nicht nur für die Basis.
- Das Projekt wird öffentlich, Veröffentlichung über GitHub Pages.
- Die Zeit steht, wenn die App geschlossen oder verlassen wird.
- Die Optik passt sich Tages- und Jahreszeit an, das Tempo ist ein ausfahrendes Menü.
- 3 eigene Speicherplätze plus ein automatischer.
- Wirkungen in den Listen bleiben vorerst Text und werden in der jeweiligen Etappe zu Bausteinen.

## Selbst entschieden
- `daten/` ist aufgelöst, die Listen liegen nur noch in `src/content/`. Alle Zeilen wurden unverändert übernommen.
- Einträge mit Gebiet 2 und Rezepte, die davon abhängen, liegen in `gebiet-02/`, der Plündererchef in `gebiet-01/`, alles andere in `basis/`.
- Beim Start werden alle Ordner geladen, damit Forschung und Ausrüstung zwischen Gebieten mitreisen können.
- Zeitregeln stehen in `basis/zeit.json`.
- `gebiet-01/testereignisse.csv` enthält nur Platzhalter zum Prüfen der Uhr und entfällt mit den echten Ereignissen.
- Automatisch gespeichert wird zum Tageswechsel, bei Entscheidungen, beim Verlassen und alle 30 Sekunden bei laufender Uhr.
- Ein nicht ladbarer Spielstand wird nie von selbst überschrieben.
- Zusätzliche Abhängigkeit `vite-plugin-pwa`: sorgt für Installation und Offline-Betrieb. `npm audit` meldet dafür mittlere Hinweise, sie betreffen nur das Bauen, nicht das fertige Spiel.

- Blätter, Schnee und Staub im Hintergrund sind reine Zierde und kein Wetter. Sie stehen still, wenn die Zeit steht.
- Farben der Szene liegen in `src/ui/stimmung.ts`, nicht in den Inhaltslisten, weil sie keine Spielregeln sind.
- Zusätzliche Abhängigkeit `@fontsource/barlow-condensed`: freie Schrift, wird mitgeliefert und funktioniert offline.
- Das Spiel erscheint über GitHub Pages (`.github/workflows/pages.yml`) bei jeder Änderung an `main`. Schlägt das fehl, einen neuen Durchlauf starten, nicht den alten wiederholen.

## Befehle
`npm run dev` Entwicklung · `npm test` Tests · `npm run typen` Typprüfung · `npm run inhalte` Inhaltsprüfung · `npm run pruefen` alles
