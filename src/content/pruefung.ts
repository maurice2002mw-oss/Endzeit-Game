import { BEDINGUNGEN, BEREICHE, MORALGRUENDE } from './bausteine';
import type { Inhalte } from './schema';
import type { Pruefbericht } from './laden';

/** Prüft Zusammenhänge zwischen den Listen. Fehler verhindern den Start, Hinweise nicht. */
export function pruefeInhalte(inhalte: Inhalte): Pruefbericht {
  const fehler: string[] = [];
  const hinweise: string[] = [];

  // Doppelte Kennungen
  for (const name of ['items', 'rezepte', 'anbau', 'taetigkeiten', 'startleute', 'schichten', 'pinnwand', 'infos', 'beschreibungen', 'dringlichkeit', 'moralgruende', 'anlaesse', 'aufwand', 'belohnungen', 'aktionen', 'zier', 'zierstufen', 'gebaeude', 'forschung', 'gegner', 'orte', 'ereignisse', 'testereignisse'] as const) {
    const gesehen = new Set<string>();
    for (const { id, herkunft } of inhalte[name]) {
      if (gesehen.has(id)) fehler.push(`${herkunft}/${name}: Kennung „${id}“ ist doppelt`);
      gesehen.add(id);
    }
  }
  const nummern = inhalte.gebiete.map((g) => g.nr);
  if (new Set(nummern).size !== nummern.length) fehler.push('Zwei Gebiete haben dieselbe Nummer');

  // Eintrag im Gebietsordner muss zu dessen Nummer passen
  const meiste = Math.max(...inhalte.regeln.bau.stufen.map((x) => x.bauplaetze));
  for (const g of inhalte.gebiete) {
    if (g.gelaende && g.gelaende.plaetze.length < meiste) fehler.push(`${g.ordner}: Lageplan hat nur ${g.gelaende.plaetze.length} von ${meiste} Bauplätzen`);
  }
  if (!inhalte.gebiete[0]?.gelaende) fehler.push('Das erste Gebiet braucht einen Lageplan (gelaende)');
  const nrVon = new Map(inhalte.gebiete.map((g) => [g.ordner, g.nr]));
  for (const name of ['items', 'forschung', 'gegner'] as const) {
    for (const e of inhalte[name]) {
      const nr = nrVon.get(e.herkunft);
      if (nr !== undefined && nr !== e.gebiet) {
        fehler.push(`${e.herkunft}/${name}: „${e.id}“ trägt Gebiet ${e.gebiet}, liegt aber im Ordner von Gebiet ${nr}`);
      }
    }
  }

  // Verweise
  const items = new Set(inhalte.items.map((i) => i.id));
  const gebaeude = new Set(inhalte.gebaeude.map((g) => g.id));
  const forschung = new Map(inhalte.forschung.map((f) => [f.id, f]));
  const faehigkeiten = new Set(inhalte.skills_anfuehrer.map((s) => s.faehigkeit).filter((f) => f !== 'kombi'));
  const verweis = (bestand: { has(id: string): boolean }, id: string | null, wo: string, art: string) => {
    if (id !== null && !bestand.has(id)) fehler.push(`${wo}: ${art} „${id}“ gibt es nicht`);
  };
  const zierarten = new Set(inhalte.zier.map((x) => x.id));
  for (const b of inhalte.beschreibungen) if (!items.has(b.id) && !inhalte.gebaeude.some((g) => g.id === b.id) && !inhalte.rezepte.some((r) => r.id === b.id) && !zierarten.has(b.id) && !inhalte.zierstufen.some((x) => x.id === b.id)) fehler.push(`Beschreibung „${b.id}“: Kennung gehört zu nichts`);
  for (const i of inhalte.items) {
    if (typeof i.werte.munition === 'string') verweis(items, i.werte.munition, `Item ${i.id}`, 'Munition');
  }
  for (const r of inhalte.rezepte) {
    const wo = `Rezept ${r.ergebnis}`;
    verweis(items, r.ergebnis, wo, 'Item');
    for (const id of Object.keys(r.zutaten)) verweis(items, id, wo, 'Zutat');
    verweis(gebaeude, r.station, wo, 'Station');
    verweis(forschung, r.forschung, wo, 'Forschung');
    if (r.arbeitsstunden <= 0) fehler.push(`${wo}: Arbeitsstunden müssen größer als 0 sein`);
    if (r.menge < 1) fehler.push(`${wo}: Menge muss mindestens 1 sein`);
  }
  for (const g of inhalte.gebaeude) {
    const wo = `Gebäude ${g.id}`;
    for (const id of Object.keys(g.kosten_stufe1)) verweis(items, id, wo, 'Item');
    verweis(forschung, g.forschung, wo, 'Forschung');
    for (const f of [g.haupt, ...g.neben]) verweis(faehigkeiten, f, wo, 'Fähigkeit');
  }

  // Versorgung, Arbeit und Start
  const { regeln, start, zeit } = inhalte;
  const { bau } = regeln;
  for (const id of [...regeln.essen, ...regeln.trinken, ...Object.keys(regeln.verderbProTag)]) verweis(items, id, 'regeln.json', 'Item');
  for (const id of ['wasser', 'schmutzwasser', 'nahrung']) verweis(items, id, 'Spiellogik', 'Item');
  for (const id of [...bau.verfuegbar, bau.hauptgebaeude]) verweis(gebaeude, id, 'regeln.json', 'Gebäude');
  if (bau.maxStufe > bau.stufen.length) fehler.push('regeln.json: maxStufe ist höher als die Liste der Stufen');
  if (regeln.jahreszeiten.length !== zeit.jahreszeiten.length) fehler.push('regeln.json: Jahreszeiten passen nicht zu zeit.json');
  if (1440 % regeln.schrittMinuten !== 0) fehler.push('regeln.json: schrittMinuten muss einen Tag glatt teilen');
  for (const id of Object.keys(start.vorrat)) verweis(items, id, 'start.json', 'Item');
  for (const id of start.gebaeude) verweis(gebaeude, id, 'start.json', 'Gebäude');
  if (!start.gebaeude.includes(bau.hauptgebaeude)) fehler.push('start.json: Das Hauptgebäude fehlt');
  if (start.gebaeude.length > bau.stufen[0]!.bauplaetze) fehler.push('start.json: mehr Gebäude als Bauplätze');
  for (const p of inhalte.startleute) for (const f of Object.keys(p.faehigkeiten)) verweis(faehigkeiten, f, `Startleute ${p.id}`, 'Fähigkeit');
  if (inhalte.startleute.filter((p) => p.anfuehrer).length !== 1) fehler.push('startleute: Es braucht genau einen Anführer');
  // Bereiche und Verschönern
  const zierorte = new Set<string>();
  for (const { ordner, gelaende: g } of inhalte.gebiete) {
    if (!g) continue;
    if (g.bereiche.length !== g.plaetze.length) fehler.push(`${ordner}: ${g.plaetze.length} Bauplätze, aber ${g.bereiche.length} Bereiche`);
    for (const b of g.bereiche) if (b !== 'frei' && !(BEREICHE as readonly string[]).includes(b)) verweis(gebaeude, b, `${ordner}: Bereich`, 'Gebäude');
    start.gebaeude.forEach((art, i) => {
      const b = g.bereiche[i];
      if (b !== 'frei' && b !== art && b !== inhalte.gebaeude.find((x) => x.id === art)?.bereich) fehler.push(`${ordner}: Startgebäude „${art}“ passt nicht auf Bauplatz ${i + 1}`);
    });
    for (const x of g.zier) {
      verweis(zierarten, x.art, `${ordner}: ${x.id}`, 'Zier');
      if (zierorte.has(x.id)) fehler.push(`${ordner}: Zier „${x.id}“ ist doppelt`);
      zierorte.add(x.id);
    }
  }
  for (const x of inhalte.zierstufen) {
    verweis(zierarten, x.zier, `Zierstufe ${x.id}`, 'Zier');
    for (const id of [...Object.keys(x.material), ...Object.keys(x.ertrag)]) verweis(items, id, `Zierstufe ${x.id}`, 'Item');
    if (x.stunden <= 0) fehler.push(`Zierstufe ${x.id}: Stunden müssen größer als 0 sein`);
  }
  for (const art of zierarten) {
    const stufen = inhalte.zierstufen.filter((x) => x.zier === art);
    const hoechste = Math.max(0, ...stufen.map((x) => x.stufe));
    if (hoechste === 0) fehler.push(`Zier ${art}: keine Stufen`);
    for (let n = 1; n <= hoechste; n++) {
      const anzahl = stufen.filter((x) => x.stufe === n).length;
      if (anzahl === 0) fehler.push(`Zier ${art}: Stufe ${n} fehlt`);
      if (anzahl > 1 && n < hoechste) fehler.push(`Zier ${art}: Auswahl nur auf der letzten Stufe`);
    }
  }
  for (const t of inhalte.taetigkeiten) {
    const wo = `Tätigkeit ${t.id}`;
    if (t.art === 'station' && t.gebaeude === null) fehler.push(`${wo}: Gebäude fehlt`);
    verweis(gebaeude, t.gebaeude, wo, 'Gebäude');
    for (const f of [t.haupt, ...t.neben]) verweis(faehigkeiten, f, wo, 'Fähigkeit');
    for (const id of Object.keys(t.ertrag_h)) verweis(items, id, wo, 'Item');
    if (t.art === 'sammeln' && Object.keys(t.ertrag_h).length !== 1) fehler.push(`${wo}: braucht genau einen Ertrag`);
  }
  for (const a of inhalte.anbau) if (a.tage <= 0) fehler.push(`Anbau ${a.id}: Dauer muss größer als 0 sein`);
  if (inhalte.schichten.length === 0) fehler.push('schichten: keine Schicht vorhanden');
  for (const x of inhalte.schichten) if (x.arbeit.length === 0 || x.schlaf.length === 0) fehler.push(`Schicht ${x.id}: Arbeit oder Schlaf fehlt`);
  for (const p of inhalte.pinnwand) {
    const [art, wert] = p.bedingung.split(':');
    if (!(BEDINGUNGEN as readonly string[]).includes(art!)) fehler.push(`Pinnwand ${p.id}: Bedingung „${art}“ gibt es nicht`);
    if (art === 'gebaeude_fehlt' || art === 'ohne_auftrag') verweis(gebaeude, wert ?? '', `Pinnwand ${p.id}`, 'Gebäude');
  }
  for (const id of MORALGRUENDE) if (!inhalte.moralgruende.some((g) => g.id === id)) fehler.push(`moralgruende: „${id}“ fehlt`);
  for (const name of ['dringlichkeit', 'anlaesse', 'aufwand', 'belohnungen'] as const) if (inhalte[name].length === 0) fehler.push(`${name}: Liste ist leer`);
  for (const a of inhalte.anlaesse) {
    for (const id of Object.keys(a.speisen)) verweis(items, id, `Anlass ${a.id}`, 'Item');
    if (a.jahreszeit > zeit.jahreszeiten.length) fehler.push(`Anlass ${a.id}: Jahreszeit ${a.jahreszeit} gibt es nicht`);
  }
  for (const a of inhalte.aufwand) {
    verweis(gebaeude, a.gebaeude, `Aufwand ${a.id}`, 'Gebäude');
    for (const id of Object.keys(a.material)) verweis(items, id, `Aufwand ${a.id}`, 'Item');
  }
  for (const b of inhalte.belohnungen) for (const id of Object.keys(b.waren)) verweis(items, id, `Belohnung ${b.id}`, 'Item');
  for (const a of inhalte.aktionen) for (const id of Object.keys(a.kosten)) verweis(items, id, `Aktion ${a.id}`, 'Item');
  if (regeln.feier.noten[0]!.ab !== 0 || regeln.feier.noten.some((n, i, l) => i > 0 && n.ab <= l[i - 1]!.ab)) fehler.push('regeln.json: noten müssen bei 0 beginnen und aufsteigen');
  if (inhalte.anbau.length === 0) fehler.push('anbau: keine Sorte vorhanden');

  // Forschung: Verweise, Reihenfolge der Gebiete, Kreise
  for (const f of inhalte.forschung) {
    for (const v of f.voraussetzungen) {
      verweis(forschung, v, `Forschung ${f.id}`, 'Voraussetzung');
      const davor = forschung.get(v);
      if (davor && davor.gebiet > f.gebiet) {
        fehler.push(`Forschung ${f.id}: in Gebiet ${f.gebiet} unerreichbar, „${v}“ kommt erst in Gebiet ${davor.gebiet}`);
      }
    }
  }
  const fertig = new Set<string>();
  const besuche = (id: string, weg: string[]): void => {
    if (weg.includes(id)) {
      fehler.push(`Forschung: Kreis ${[...weg.slice(weg.indexOf(id)), id].join(' → ')}`);
      return;
    }
    if (fertig.has(id)) return;
    for (const v of forschung.get(id)?.voraussetzungen ?? []) besuche(v, [...weg, id]);
    fertig.add(id);
  };
  for (const id of forschung.keys()) besuche(id, []);

  // Orte und Ereignisse
  const raumwahl = new Map<string, string>();
  for (const o of inhalte.orte) {
    const schluessel = [...o.raeume_spezifisch].sort().join('|');
    const anderer = raumwahl.get(schluessel);
    if (anderer) fehler.push(`Ort ${o.id}: gleiche Raumauswahl wie ${anderer}`);
    raumwahl.set(schluessel, o.id);
  }
  for (const e of inhalte.ereignisse) {
    if (e.aktionen.length === 0) fehler.push(`Ereignis ${e.id}: keine Aktion`);
  }
  for (const e of inhalte.testereignisse) {
    if (e.unterbricht && e.aktionen.length === 0) fehler.push(`Testereignis ${e.id}: unterbricht, hat aber keine Aktion`);
    if (e.abstand_min_h < 1 || e.abstand_min_h > e.abstand_max_h) fehler.push(`Testereignis ${e.id}: ungültiger Abstand`);
  }

  // Items ohne Quelle: bis Fundorte und Anbau umgesetzt sind, nur ein Hinweis
  const herstellbar = new Set(inhalte.rezepte.map((r) => r.ergebnis));
  const ohne = inhalte.items.filter((i) => !herstellbar.has(i.id)).map((i) => i.id);
  if (ohne.length > 0) hinweise.push(`${ohne.length} Items noch ohne Quelle: ${ohne.join(', ')}`);

  return { fehler, hinweise };
}
