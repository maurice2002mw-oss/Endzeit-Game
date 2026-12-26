import type { Inhalte } from '../content/schema';
import type { Zustand } from './spiel';
import {
  gebaeude, hauptstufe, item, menge, neuesBauwerk, platzFrei, rezept, sorte, type Auftrag, type Bauwerk, type Mengen, type Siedlung,
} from './siedlung';

// Alles, was der Spieler anordnen kann. Jeder Befehl liefert einen neuen Zustand oder wirft einen Fehler.

export type Bauhindernis =
  | { art: 'maxstufe' | 'hauptgebaeude' | 'im_bau' | 'forschung' }
  | { art: 'einwohner'; noetig: number }
  | { art: 'material'; fehlt: Mengen };

const mit = (z: Zustand, teil: Partial<Siedlung>): Zustand => ({ ...z, siedlung: { ...z.siedlung, ...teil } });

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

const ersetze = (s: Siedlung, platz: number, b: Bauwerk | null) => s.bauplaetze.map((alt, i) => (i === platz ? b : alt));
function bezahle(s: Siedlung, kosten: Mengen): Mengen {
  const lager = { ...s.lager };
  for (const [id, n] of Object.entries(kosten)) lager[id] = lager[id]! - n;
  return lager;
}

function beginne(z: Zustand, inhalte: Inhalte, platz: number, b: Bauwerk): Zustand {
  const s = z.siedlung;
  const material = baukosten(inhalte, b.art, b.stufe + 1);
  return mit(z, {
    lager: bezahle(s, material), naechsteNr: s.naechsteNr + 1,
    bauplaetze: ersetze(s, platz, { ...b, bau: { nr: s.naechsteNr, erledigt: 0, material } }),
  });
}

export function baue(z: Zustand, inhalte: Inhalte, platz: number, art: string): Zustand {
  const s = z.siedlung;
  if (s.bauplaetze[platz] !== null) throw new Error('Dieser Bauplatz ist nicht frei.');
  if (!inhalte.regeln.bau.verfuegbar.includes(art)) throw new Error('Dieses Gebäude kannst du noch nicht bauen.');
  if (bauhindernis(s, inhalte, art)) throw new Error('Das kannst du gerade nicht bauen.');
  return beginne(z, inhalte, platz, neuesBauwerk(inhalte, art, 0));
}

function bauwerk(z: Zustand, platz: number): Bauwerk {
  const b = z.siedlung.bauplaetze[platz];
  if (!b) throw new Error('Hier steht kein Gebäude.');
  return b;
}

export function baueAus(z: Zustand, inhalte: Inhalte, platz: number): Zustand {
  const b = bauwerk(z, platz);
  if (bauhindernis(z.siedlung, inhalte, b.art, b)) throw new Error('Das kannst du gerade nicht ausbauen.');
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

function gibZurueck(s: Siedlung, inhalte: Inhalte, m: Mengen): Mengen {
  const lager = { ...s.lager };
  let platz = Math.max(0, platzFrei(s, inhalte));
  for (const [id, n] of Object.entries(m)) {
    const kg = item(inhalte, id).gewicht_kg;
    const passt = kg > 0 ? Math.min(n, Math.floor(platz / kg)) : n;
    lager[id] = (lager[id] ?? 0) + passt;
    platz -= passt * kg;
  }
  return lager;
}

export function reisseAb(z: Zustand, inhalte: Inhalte, platz: number): Zustand {
  const b = bauwerk(z, platz);
  const s = z.siedlung;
  if (b.art === inhalte.regeln.bau.hauptgebaeude) throw new Error('Das Hauptgebäude lässt sich nicht abreißen.');
  const danach = { ...s, bauplaetze: ersetze(s, platz, null) };
  return mit(z, { bauplaetze: danach.bauplaetze, lager: gibZurueck(danach, inhalte, abrissErtrag(s, inhalte, b)) });
}

/** Bricht einen Ausbau ab. Bei einem Neubau verschwindet die Baustelle. */
export function brichBauAb(z: Zustand, inhalte: Inhalte, platz: number): Zustand {
  const b = bauwerk(z, platz);
  if (!b.bau) throw new Error('Hier wird nicht gebaut.');
  if (b.stufe === 0) return reisseAb(z, inhalte, platz);
  const s = z.siedlung;
  return mit(z, {
    lager: gibZurueck(s, inhalte, abrissErtrag(s, inhalte, { ...b, stufe: 0 })),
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

export function gibAuftrag(z: Zustand, inhalte: Inhalte, id: string, art: Auftrag['art'], anzahl: number): Zustand {
  rezept(inhalte, id);
  if (art !== 'dauer' && !(Number.isInteger(anzahl) && anzahl > 0)) throw new Error('Bitte eine Menge ab 1 angeben.');
  const s = z.siedlung;
  return mit(z, {
    naechsteNr: s.naechsteNr + 1,
    auftraege: [...s.auftraege, { nr: s.naechsteNr, rezept: id, art, menge: art === 'dauer' ? 0 : anzahl, erledigt: 0 }],
  });
}

/** Ein bereits begonnenes Stück wird noch fertig. */
export const loescheAuftrag = (z: Zustand, nr: number): Zustand =>
  mit(z, { auftraege: z.siedlung.auftraege.filter((a) => a.nr !== nr) });

function nachVorn<T>(liste: T[], i: number): T[] {
  if (i < 1) return liste;
  const neu = [...liste];
  [neu[i - 1], neu[i]] = [neu[i]!, neu[i - 1]!];
  return neu;
}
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
export const isstFrueher = (z: Zustand, id: string): Zustand => mit(z, { essen: nachVorn(z.siedlung.essen, z.siedlung.essen.indexOf(id)) });

export function setzeTrinkwasserZiel(z: Zustand, liter: number): Zustand {
  if (!(liter >= 0)) throw new Error('Ungültige Menge.');
  return mit(z, { trinkwasserZiel: liter });
}


export function wirfWeg(z: Zustand, id: string, anzahl: number): Zustand {
  if (!(anzahl > 0)) throw new Error('Ungültige Menge.');
  return mit(z, { lager: { ...z.siedlung.lager, [id]: Math.max(0, menge(z.siedlung, id) - anzahl) } });
}
