import type { Inhalte } from '../content/schema';
import { baustellen } from './arbeit';
import { buche, buchKopie, quelle } from './buch';
import { pinnwand } from './pinnwand';
import type { Zustand } from './spiel';
import { gelaende } from './zier';
import {
  gebaeude, hatAnfuehrerplatz, hauptstufe, item, menge, neuesBauwerk, platzFrei, rezept, sorte, type Ablage, type Auftrag, type Bauort, type Bauwerk, type Essensregel, type Mengen, type Person, type Siedlung,
} from './siedlung';

// Alles, was der Spieler anordnen kann. Jeder Befehl liefert einen neuen Zustand oder wirft einen Fehler.

export type Bauhindernis =
  | { art: 'maxstufe' | 'hauptgebaeude' | 'im_bau' | 'forschung' }
  | { art: 'einwohner'; noetig: number }
  | { art: 'material'; fehlt: Mengen };

export const mit = (z: Zustand, teil: Partial<Siedlung>): Zustand => ({ ...z, siedlung: { ...z.siedlung, ...teil } });

export function baukosten(inhalte: Inhalte, art: string, stufe: number): Mengen {
  const faktor = inhalte.regeln.bau.stufen[stufe - 1]!.material;
  return Object.fromEntries(Object.entries(gebaeude(inhalte, art).kosten_stufe1).map(([id, n]) => [id, Math.ceil(n * faktor)]));
}

/** Was dem Bau (stufe 1) oder Ausbau im Weg steht, sonst null. */
export function bauhindernis(s: Siedlung, inhalte: Inhalte, art: string, b: Bauwerk | null = null): Bauhindernis | null {
  const { bau } = inhalte.regeln;
  const ziel = (b?.stufe ?? 0) + 1;
  if (b?.bau) return { art: 'im_bau' };
  if (ziel > bau.maxStufe) return { art: 'maxstufe' };
  if (gebaeude(inhalte, art).forschung) return { art: 'forschung' };
  if (art === bau.hauptgebaeude) {
    const noetig = bau.stufen[ziel - 1]!.einwohner;
    if (s.personen.length < noetig) return { art: 'einwohner', noetig };
  } else if (ziel > hauptstufe(s, inhalte)) return { art: 'hauptgebaeude' };
  const fehlt: Mengen = {};
  for (const [id, n] of Object.entries(baukosten(inhalte, art, ziel))) if (menge(s, id) < n) fehlt[id] = n - Math.floor(menge(s, id));
  return Object.keys(fehlt).length > 0 ? { art: 'material', fehlt } : null;
}

/** Passt ein Gebäude auf einen Bauplatz? `bereich` ist ein Bereich, `frei` oder ein bestimmtes Gebäude. */
export const passtIn = (inhalte: Inhalte, bereich: string, art: string) => bereich === 'frei' || bereich === art || bereich === gebaeude(inhalte, art).bereich;

const ersetze = (s: Siedlung, platz: number, b: Bauwerk | null) => s.bauplaetze.map((alt, i) => (i === platz ? b : alt));
/** Ändert das Lager und schreibt die Änderung mit Herkunft in das Buch des Tages. */
export function verbuche(s: Siedlung, aenderung: Mengen, woher: string): Pick<Siedlung, 'lager' | 'heute'> {
  const lager = { ...s.lager };
  const heute = { ...s.heute, erzeugt: { ...s.heute.erzeugt }, verbraucht: { ...s.heute.verbraucht }, buch: buchKopie(s.heute.buch) };
  for (const [id, n] of Object.entries(aenderung)) {
    lager[id] = Math.max(0, (lager[id] ?? 0) + n);
    const seite = n > 0 ? heute.erzeugt : heute.verbraucht;
    seite[id] = (seite[id] ?? 0) + Math.abs(n);
    buche(heute.buch, id, woher, n);
  }
  return { lager, heute };
}
export const negativ = (m: Mengen): Mengen => Object.fromEntries(Object.entries(m).map(([id, n]) => [id, -n]));

function beginne(z: Zustand, inhalte: Inhalte, platz: number, b: Bauwerk): Zustand {
  const s = z.siedlung;
  const material = baukosten(inhalte, b.art, b.stufe + 1);
  return mit(z, {
    ...verbuche(s, negativ(material), quelle('bau', b.art, platz)), naechsteNr: s.naechsteNr + 1,
    bauplaetze: ersetze(s, platz, { ...b, bau: { nr: s.naechsteNr, erledigt: 0, material } }),
  });
}

export function baue(z: Zustand, inhalte: Inhalte, platz: number, art: string): Zustand {
  const s = z.siedlung;
  if (s.bauplaetze[platz] !== null) throw new Error('Bauplatz belegt.');
  if (!inhalte.regeln.bau.verfuegbar.includes(art)) throw new Error('Gebäude noch nicht verfügbar.');
  if (!passtIn(inhalte, gelaende(inhalte, z.gebiet).bereiche[platz]!, art)) throw new Error('Gebäude passt nicht in diesen Bereich.');
  if (bauhindernis(s, inhalte, art)) throw new Error('Bau derzeit nicht möglich.');
  return beginne(z, inhalte, platz, neuesBauwerk(inhalte, art, 0));
}

function bauwerk(z: Zustand, platz: number): Bauwerk {
  const b = z.siedlung.bauplaetze[platz];
  if (!b) throw new Error('Kein Gebäude auf diesem Bauplatz.');
  return b;
}

export function baueAus(z: Zustand, inhalte: Inhalte, platz: number): Zustand {
  const b = bauwerk(z, platz);
  if (bauhindernis(z.siedlung, inhalte, b.art, b)) throw new Error('Ausbau derzeit nicht möglich.');
  return beginne(z, inhalte, platz, b);
}

/** Material, das ein Abriss zurückgibt. Hängt vom besten Handwerk der Siedlung ab. */
export function abrissErtrag(s: Siedlung, inhalte: Inhalte, b: Bauwerk): Mengen {
  const { bau } = inhalte.regeln;
  const handwerk = Math.max(0, ...s.personen.map((p) => p.faehigkeiten.handwerk ?? 0));
  const anteil = Math.min(bau.abrissMax, bau.abrissGrund + bau.abrissProHandwerk * handwerk);
  const summe: Mengen = {};
  const plus = (m: Mengen, f: number) => { for (const [id, n] of Object.entries(m)) summe[id] = (summe[id] ?? 0) + n * f; };
  for (let stufe = 1; stufe <= b.stufe; stufe++) plus(baukosten(inhalte, b.art, stufe), anteil);
  // Unberührtes Baumaterial kommt ganz zurück.
  if (b.bau) plus(b.bau.material, b.bau.erledigt === 0 ? 1 : anteil);
  return Object.fromEntries(Object.entries(summe).map(([id, n]) => [id, Math.floor(n)]).filter(([, n]) => (n as number) > 0));
}

export function gibZurueck(s: Siedlung, inhalte: Inhalte, m: Mengen, woher: string): Pick<Siedlung, 'lager' | 'heute'> {
  const zurueck: Mengen = {};
  let platz = Math.max(0, platzFrei(s, inhalte));
  for (const [id, n] of Object.entries(m)) {
    const kg = item(inhalte, id).gewicht_kg;
    const passt = kg > 0 ? Math.min(n, Math.floor(platz / kg)) : n;
    if (passt > 0) zurueck[id] = passt;
    platz -= passt * kg;
  }
  return verbuche(s, zurueck, woher);
}

export function reisseAb(z: Zustand, inhalte: Inhalte, platz: number): Zustand {
  const b = bauwerk(z, platz);
  const s = z.siedlung;
  if (b.art === inhalte.regeln.bau.hauptgebaeude) throw new Error('Das Hauptgebäude lässt sich nicht abreißen.');
  const danach = { ...s, bauplaetze: ersetze(s, platz, null) };
  if (s.eigenarbeit?.platz === platz) return reisseAb(beendeEigenarbeit(z, inhalte), inhalte, platz);
  return mit(z, { bauplaetze: danach.bauplaetze, ...gibZurueck(danach, inhalte, abrissErtrag(s, inhalte, b), quelle('abriss', b.art)) });
}

/** Bricht einen Ausbau ab. Bei einem Neubau verschwindet die Baustelle. */
export function brichBauAb(z: Zustand, inhalte: Inhalte, platz: number): Zustand {
  const b = bauwerk(z, platz);
  if (!b.bau) throw new Error('Keine Baustelle.');
  if (b.stufe === 0) return reisseAb(z, inhalte, platz);
  const s = z.siedlung;
  return mit(z, {
    ...gibZurueck(s, inhalte, abrissErtrag(s, inhalte, { ...b, stufe: 0 }), quelle('abriss', b.art)),
    bauplaetze: ersetze(s, platz, { ...b, bau: null }),
  });
}

export function waehleSorte(z: Zustand, inhalte: Inhalte, platz: number, id: string): Zustand {
  const b = bauwerk(z, platz);
  sorte(inhalte, id);
  if (!b.anbau) throw new Error('Das ist kein Feld.');
  if (b.anbau.sorte === id) return z;
  return mit(z, { bauplaetze: ersetze(z.siedlung, platz, { ...b, anbau: { sorte: id, fortschritt: 0 } }) });
}

export function setzePrioritaet(z: Zustand, inhalte: Inhalte, id: string, prio: number): Zustand {
  if (!inhalte.taetigkeiten.some((t) => t.id === id) || ![0, 1, 2, 3].includes(prio)) throw new Error('Ungültige Priorität.');
  return mit(z, { prioritaeten: { ...z.siedlung.prioritaeten, [id]: prio } });
}

export function weiseZu(z: Zustand, inhalte: Inhalte, person: string, taetigkeit: string | null): Zustand {
  if (taetigkeit !== null && !inhalte.taetigkeiten.some((t) => t.id === taetigkeit)) throw new Error('Diese Tätigkeit gibt es nicht.');
  return mit(z, { personen: z.siedlung.personen.map((p) => (p.id === person ? { ...p, fest: taetigkeit } : p)) });
}

/** Teilt jemanden fest für eine Tätigkeit in einer bestimmten Schicht ein. */
export const teileEin = (z: Zustand, inhalte: Inhalte, person: string, taetigkeit: string, schicht: string): Zustand =>
  setzeSchicht(weiseZu(z, inhalte, person, taetigkeit), inhalte, person, schicht);

function pruefeDringlichkeit(inhalte: Inhalte, id: string): void {
  if (!inhalte.dringlichkeit.some((d) => d.id === id)) throw new Error('Diese Dringlichkeit gibt es nicht.');
}
/** Ändert Dringlichkeit oder Ablage eines laufenden Auftrags. */
export function aendereAuftrag(z: Zustand, inhalte: Inhalte, nr: number, teil: Partial<Pick<Auftrag, 'dringlichkeit' | 'ablage'>>): Zustand {
  if (teil.dringlichkeit !== undefined) pruefeDringlichkeit(inhalte, teil.dringlichkeit);
  return mit(z, { auftraege: z.siedlung.auftraege.map((a) => (a.nr === nr ? { ...a, ...teil } : a)) });
}

export function gibAuftrag(z: Zustand, inhalte: Inhalte, id: string, art: Auftrag['art'], anzahl: number, dringlichkeit = inhalte.dringlichkeit[0]!.id, ablage: Ablage = 'lager'): Zustand {
  pruefeDringlichkeit(inhalte, dringlichkeit);
  rezept(inhalte, id);
  if (art !== 'dauer' && !(Number.isInteger(anzahl) && anzahl > 0)) throw new Error('Menge ab 1 nötig.');
  const s = z.siedlung;
  return mit(z, {
    naechsteNr: s.naechsteNr + 1,
    auftraege: [...s.auftraege, { nr: s.naechsteNr, rezept: id, art, menge: art === 'dauer' ? 0 : anzahl, erledigt: 0, dringlichkeit, ablage }],
  });
}

/** Ein bereits begonnenes Stück wird noch fertig. */
export const loescheAuftrag = (z: Zustand, nr: number): Zustand =>
  mit(z, { auftraege: z.siedlung.auftraege.filter((a) => a.nr !== nr) });

/** Tauscht mit dem vorherigen Auftrag derselben Station. */
export function ziehAuftragVor(z: Zustand, inhalte: Inhalte, nr: number): Zustand {
  const { auftraege } = z.siedlung;
  const i = auftraege.findIndex((a) => a.nr === nr);
  if (i < 0) return z;
  const station = (a: Auftrag) => rezept(inhalte, a.rezept).station;
  const j = auftraege.findLastIndex((a, k) => k < i && station(a) === station(auftraege[i]!));
  if (j < 0) return z;
  const neu = [...auftraege];
  [neu[j], neu[i]] = [neu[i]!, neu[j]!];
  return mit(z, { auftraege: neu });
}

const person = (z: Zustand, id: string, teil: Partial<Person>): Zustand =>
  mit(z, { personen: z.siedlung.personen.map((p) => (p.id === id ? { ...p, ...teil } : p)) });

export function setzeSchicht(z: Zustand, inhalte: Inhalte, id: string, schicht: string): Zustand {
  if (!inhalte.schichten.some((x) => x.id === schicht)) throw new Error('Diese Schicht gibt es nicht.');
  return person(z, id, { schicht });
}
export const setzeAutomatik = (z: Zustand, automatik: boolean): Zustand => mit(z, { automatik });

/** Begrenzt, wie viele Leute eine Tätigkeit höchstens bekommt. `null` hebt die Grenze auf. */
export function setzeHoechstens(z: Zustand, inhalte: Inhalte, id: string, anzahl: number | null): Zustand {
  if (!inhalte.taetigkeiten.some((t) => t.id === id) || (anzahl !== null && !(Number.isInteger(anzahl) && anzahl >= 0))) throw new Error('Ungültige Anzahl.');
  const { [id]: _, ...rest } = z.siedlung.hoechstens;
  return mit(z, { hoechstens: anzahl === null ? rest : { ...rest, [id]: anzahl } });
}

/** Ändert die allgemeine Essensregel (`wer` = null) oder die einer Person. Eine eigene Regel beginnt als Kopie der allgemeinen. */
export function aendereEssensregel(z: Zustand, wer: string | null, teil: Partial<Essensregel>): Zustand {
  if (wer === null) return mit(z, { regel: { ...z.siedlung.regel, ...teil } });
  const p = z.siedlung.personen.find((x) => x.id === wer);
  return p ? person(z, wer, { regel: { ...(p.regel ?? z.siedlung.regel), ...teil } }) : z;
}
export const loescheEssensregel = (z: Zustand, wer: string): Zustand => person(z, wer, { regel: null });
export const nachVorn = <T>(liste: T[], e: T): T[] => {
  const i = liste.indexOf(e);
  if (i < 1) return liste;
  const neu = [...liste];
  [neu[i - 1], neu[i]] = [neu[i]!, neu[i - 1]!];
  return neu;
};

export function nimmAn(z: Zustand, inhalte: Inhalte, zettel: string, wer: string | null): Zustand {
  const x = pinnwand(z, inhalte).find((e) => e.eintrag.id === zettel && (e.person?.id ?? null) === wer);
  if (!x) throw new Error('Eintrag nicht mehr vorhanden.');
  return x.angenommen ? z : mit(z, { angenommen: [...z.siedlung.angenommen, { zettel, person: wer, seit: z.minute }] });
}
export const legeAb = (z: Zustand, zettel: string, wer: string | null): Zustand =>
  mit(z, { angenommen: z.siedlung.angenommen.filter((a) => a.zettel !== zettel || a.person !== wer) });

/** Diese Baustelle kommt als nächste dran. */
export function baueZuerst(z: Zustand, ort: Bauort): Zustand {
  const s = z.siedlung;
  const reihe = baustellen(s);
  if (!reihe.some((x) => x.ort === ort)) throw new Error('Keine Baustelle.');
  // Alle anderen rücken eine Stelle nach hinten.
  const neu = new Map([ort, ...reihe.map((x) => x.ort).filter((x) => x !== ort)].map((x, n) => [x, reihe[n]!.nr]));
  const mitNr = <T extends { nr: number }>(x: Bauort, bau: T | null) => bau && { ...bau, nr: neu.get(x)! };
  return mit(z, {
    bauplaetze: s.bauplaetze.map((b, i) => b && { ...b, bau: mitNr(i, b.bau) }),
    zier: Object.fromEntries(Object.entries(s.zier).map(([id, x]) => [id, { ...x, bau: mitNr(id, x.bau) }])),
  });
}

export function setzeTrinkwasserZiel(z: Zustand, liter: number): Zustand {
  if (!(liter >= 0)) throw new Error('Ungültige Menge.');
  return mit(z, { trinkwasserZiel: liter });
}


/** Verschiebt Ware ins private Abteil (`anzahl` > 0) oder zurück ins allgemeine Lager (`anzahl` < 0). */
export function lagereUm(z: Zustand, id: string, anzahl: number): Zustand {
  const s = z.siedlung;
  const da = s.privat[id] ?? 0;
  const n = Math.max(-da, Math.min(anzahl, menge(s, id)));
  if (!(Math.abs(n) > 0)) return z;
  const heute = { ...s.heute, buch: buchKopie(s.heute.buch) };
  buche(heute.buch, id, quelle('privat'), -n);
  return mit(z, { lager: { ...s.lager, [id]: menge(s, id) - n }, privat: { ...s.privat, [id]: da + n }, heute });
}

/** Der Anführer stellt an seinem eigenen Platz etwas her. `anzahl` 0 = ohne Ende. */
export function beginneEigenarbeit(z: Zustand, inhalte: Inhalte, platz: number, id: string, anzahl: number, ablage: Ablage): Zustand {
  const b = bauwerk(z, platz);
  const r = rezept(inhalte, id);
  if (!hatAnfuehrerplatz(inhalte, b.art) || r.station !== b.art || r.groesse > b.stufe || r.forschung) throw new Error('Rezept am Anführerplatz nicht möglich.');
  if (!(Number.isInteger(anzahl) && anzahl >= 0)) throw new Error('Ungültige Menge.');
  return mit(beendeEigenarbeit(z, inhalte), { eigenarbeit: { platz, rezept: id, menge: anzahl, erledigt: 0, ablage, rest: null, ruht: false } });
}
/** Zutaten eines begonnenen Stücks kommen zurück. */
export function beendeEigenarbeit(z: Zustand, inhalte: Inhalte): Zustand {
  const e = z.siedlung.eigenarbeit;
  if (!e) return z;
  const r = rezept(inhalte, e.rezept);
  const zurueck = e.rest === null ? {} : { ...r.zutaten, ...(r.wasser_l > 0 ? { schmutzwasser: r.wasser_l } : {}) };
  return mit(z, { ...verbuche(z.siedlung, zurueck, quelle('rezept', r.id, e.platz)), eigenarbeit: null });
}

export function wirfWeg(z: Zustand, id: string, anzahl: number): Zustand {
  if (!(anzahl > 0)) throw new Error('Ungültige Menge.');
  return mit(z, verbuche(z.siedlung, { [id]: -Math.min(anzahl, menge(z.siedlung, id)) }, quelle('weggeworfen')));
}
