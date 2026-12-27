import type { Eintrag, Inhalte } from '../content/schema';
import { MINUTEN_PRO_TAG } from './kalender';

export type Mengen = Record<string, number>;

/** Was und wie viel gegessen und getrunken werden darf. */
export type Essensregel = {
  essen: string[];
  trinken: string[];
  /** Höchstmenge je Person und Tag. Ohne Eintrag unbegrenzt, 0 = nie. */
  grenzen: Mengen;
  /** Anteil des Tagesbedarfs, 1 = bis man satt ist */
  rationNahrung: number;
  rationWasser: number;
};

export type Person = {
  id: string;
  name: string;
  alter: number;
  anfuehrer: boolean;
  /** Persönlicher Verbrauch, 1 = Durchschnitt */
  verbrauch: number;
  faehigkeiten: Mengen;
  gesundheit: number;
  nahrung: number;
  wasser: number;
  energie: number;
  /** Fest zugewiesene Tätigkeit, sonst verteilt sich die Person selbst */
  fest: string | null;
  schicht: string;
  /** Eigene Essensregel, sonst gilt die allgemeine */
  regel: Essensregel | null;
  /** Heute und gestern gegessen und getrunken */
  gegessen: Mengen;
  gestern: Mengen;
  /** Was die Person gerade tut: Kennung einer Tätigkeit oder eine der Pausen */
  taetigkeit: string;
  /** Nur Anführer: bis zu dieser Minute ausgefallen */
  ausfallBis: number | null;
};
export const PAUSEN = ['schlaf', 'frei', 'bettlaegerig', 'ausgefallen'] as const;

export type Bauwerk = {
  art: string;
  /** 0 = wird gerade erst errichtet */
  stufe: number;
  bau: { nr: number; erledigt: number; material: Mengen } | null;
  /** Nur Felder */
  anbau: { sorte: string; fortschritt: number } | null;
  /** Begonnenes Rezept. Die Zutaten sind schon verbraucht. */
  werk: { rezept: string; auftrag: number; rest: number } | null;
};

export type Auftrag = {
  nr: number;
  rezept: string;
  /** menge: einmalig, vorrat: immer so viel auf Lager, dauer: ohne Ende */
  art: 'menge' | 'vorrat' | 'dauer';
  menge: number;
  erledigt: number;
};

/** `verbraucht` enthält auch Zutaten, `gegessen` nur, was Leute gegessen oder getrunken haben. */
export type Tageswerte = { erzeugt: Mengen; verbraucht: Mengen; verdorben: Mengen; gegessen: Mengen; buch: Buch };
/** Ware → Quelle → Änderung, siehe buch.ts */
export type Buch = Record<string, Mengen>;
export type Bericht = Tageswerte & { tag: number; leute: number; vorrat: { nahrung: number; wasser: number } };

export type Siedlung = {
  lager: Mengen;
  laschen: number;
  personen: Person[];
  bauplaetze: (Bauwerk | null)[];
  /** 0 = aus, 3 = hoch */
  prioritaeten: Mengen;
  auftraege: Auftrag[];
  naechsteNr: number;
  regel: Essensregel;
  /** Verteilen sich Leute ohne feste Aufgabe von selbst? */
  automatik: boolean;
  /** Höchstens so viele Leute je Tätigkeit, ohne Eintrag unbegrenzt */
  hoechstens: Mengen;
  /** So viel Trinkwasser wird gefiltert vorgehalten, der Rest geht an Felder und Produktion. */
  trinkwasserZiel: number;
  heute: Tageswerte;
  berichte: Bericht[];
  gewarnt: { nahrung: boolean; wasser: boolean };
  verloren: boolean;
};

export const LEERER_TAG: Tageswerte = { erzeugt: {}, verbraucht: {}, verdorben: {}, gegessen: {}, buch: {} };

export function neueSiedlung(inhalte: Inhalte): Siedlung {
  const { start, regeln } = inhalte;
  const bauplaetze: Siedlung['bauplaetze'] = Array.from({ length: regeln.bau.stufen[0]!.bauplaetze }, () => null);
  start.gebaeude.forEach((art, i) => (bauplaetze[i] = neuesBauwerk(inhalte, art, 1)));
  return {
    lager: { ...start.vorrat },
    laschen: start.laschen,
    personen: inhalte.startleute.map(({ herkunft: _, ...p }) => ({
      ...p, gesundheit: 100, nahrung: 100, wasser: 100, energie: 100, fest: null, schicht: inhalte.schichten[0]!.id, regel: null, gegessen: {}, gestern: {}, taetigkeit: 'frei', ausfallBis: null,
    })),
    bauplaetze,
    prioritaeten: Object.fromEntries(inhalte.taetigkeiten.map((t) => [t.id, t.prioritaet])),
    auftraege: [],
    naechsteNr: 1,
    regel: { essen: [...regeln.essen], trinken: [...regeln.trinken], grenzen: {}, rationNahrung: 1, rationWasser: 1 },
    automatik: true,
    hoechstens: {},
    trinkwasserZiel: start.trinkwasserZiel,
    heute: LEERER_TAG,
    berichte: [],
    gewarnt: { nahrung: false, wasser: false },
    verloren: false,
  };
}

export function neuesBauwerk(inhalte: Inhalte, art: string, stufe: number): Bauwerk {
  const istFeld = typeof gebaeude(inhalte, art).werte.flaeche_m2 === 'number';
  return { art, stufe, bau: null, anbau: istFeld ? { sorte: inhalte.anbau[0]!.id, fortschritt: 0 } : null, werk: null };
}

// ---------- Nachschlagen ----------

function finde<T>(liste: readonly T[], passt: (e: T) => boolean, was: string): T {
  const e = liste.find(passt);
  if (!e) throw new Error(`${was} gibt es nicht`);
  return e;
}
export const gebaeude = (i: Inhalte, id: string): Eintrag<'gebaeude'> => finde(i.gebaeude, (g) => g.id === id, `Gebäude „${id}“`);
export const rezept = (i: Inhalte, id: string): Eintrag<'rezepte'> => finde(i.rezepte, (r) => r.id === id, `Rezept „${id}“`);
export const item = (i: Inhalte, id: string): Eintrag<'items'> => finde(i.items, (e) => e.id === id, `Item „${id}“`);
export const sorte = (i: Inhalte, id: string): Eintrag<'anbau'> => finde(i.anbau, (e) => e.id === id, `Sorte „${id}“`);

const zahl = (w: number | string | undefined) => (typeof w === 'number' ? w : 0);

/** Wert eines Gebäudes auf einer Stufe. Listen wie `6/9/12` nennen jede Stufe, Zahlen wachsen mit der Leistung. */
export function gebaeudewert(inhalte: Inhalte, art: string, stufe: number, name: string): number {
  if (stufe < 1) return 0;
  const w = gebaeude(inhalte, art).werte[name];
  if (typeof w === 'string') return Number(w.split('/')[stufe - 1] ?? 0);
  return zahl(w) * inhalte.regeln.bau.stufen[stufe - 1]!.leistung;
}

const summeWert = (s: Siedlung, inhalte: Inhalte, name: string) =>
  s.bauplaetze.reduce((n, b) => n + (b ? gebaeudewert(inhalte, b.art, b.stufe, name) : 0), 0);

export const betten = (s: Siedlung, inhalte: Inhalte) => summeWert(s, inhalte, 'betten');
export const kapazitaet = (s: Siedlung, inhalte: Inhalte) => summeWert(s, inhalte, 'lager_kg');
export const tank = (s: Siedlung, inhalte: Inhalte) => summeWert(s, inhalte, 'tank_l');

export const menge = (s: Siedlung, id: string) => s.lager[id] ?? 0;
export function gewicht(m: Mengen, inhalte: Inhalte): number {
  let kg = 0;
  for (const i of inhalte.items) kg += (m[i.id] ?? 0) * i.gewicht_kg;
  return kg;
}
export const platzFrei = (s: Siedlung, inhalte: Inhalte) => kapazitaet(s, inhalte) - gewicht(s.lager, inhalte);

export function hauptstufe(s: Siedlung, inhalte: Inhalte): number {
  return s.bauplaetze.find((b) => b?.art === inhalte.regeln.bau.hauptgebaeude)?.stufe ?? 0;
}

/** Füllwert eines Lebensmittels für Menschen. */
export function fuellwert(inhalte: Inhalte, id: string, art: 'nahrung' | 'wasser'): number {
  const { werte } = item(inhalte, id);
  return art === 'wasser' ? zahl(werte.fuellt_wasser) : zahl(werte.fuellt_nahrung) || zahl(werte.fuellt_mensch);
}
export const zusatzEnergie = (inhalte: Inhalte, id: string) => zahl(item(inhalte, id).werte.energie);

export const schicht = (i: Inhalte, id: string): Eintrag<'schichten'> => i.schichten.find((e) => e.id === id) ?? i.schichten[0]!;
/** Liegt die Uhrzeit in einer der Spannen? `21-1` geht über Mitternacht. */
export const inSpanne = (stunde: number, spannen: readonly (readonly [number, number])[]) =>
  spannen.some(([von, bis]) => (von < bis ? stunde >= von && stunde < bis : stunde >= von || stunde < bis));

export const jahreszeitNr = (minute: number, { zeit }: Inhalte) =>
  Math.floor(minute / MINUTEN_PRO_TAG / zeit.tageProJahreszeit) % zeit.jahreszeiten.length;
export const jahreszeitregeln = (minute: number, inhalte: Inhalte) => inhalte.regeln.jahreszeiten[jahreszeitNr(minute, inhalte)]!;

export type Posten = { id: string; menge: number; fuellt: number; mengeAenderung: number; fuelltAenderung: number };
export type Versorgung = {
  posten: Posten[];
  /** Füllwerte der letzten 24 Stunden. Kochen zählt als Gewinn, weil Gerichte mehr füllen als ihre Zutaten. */
  gewinn: number;
  verbrauch: number;
  /** Summe der Füllwerte im Lager */
  vorrat: number;
  bedarfProTag: number;
  tage: number;
};

/** Heute plus der noch nicht vergangene Teil von gestern, also ungefähr die letzten 24 Stunden. */
function letzte24h(s: Siedlung, minute: number, was: 'erzeugt' | 'verbraucht' | 'verdorben' | 'gegessen', id: string): number {
  const rest = 1 - (minute % MINUTEN_PRO_TAG) / MINUTEN_PRO_TAG;
  return (s.heute[was][id] ?? 0) + (s.berichte.at(-1)?.[was][id] ?? 0) * rest;
}

/** Wie sich der Bestand in ungefähr den letzten 24 Stunden geändert hat. */
export const aenderung24h = (s: Siedlung, minute: number, id: string) =>
  letzte24h(s, minute, 'erzeugt', id) - letzte24h(s, minute, 'verbraucht', id) - letzte24h(s, minute, 'verdorben', id);

/** Vorrat an Essen oder Trinken und wie lange er bei leichter Belastung reicht. Zuwachs ist nicht eingerechnet. */
export function versorgung(s: Siedlung, inhalte: Inhalte, art: 'nahrung' | 'wasser', minute: number): Versorgung {
  const { regeln } = inhalte;
  let weg = 0;
  const posten = (art === 'nahrung' ? s.regel.essen : s.regel.trinken)
    .map((id): Posten => {
      const fuellt = fuellwert(inhalte, id, art);
      const plus = aenderung24h(s, minute, id);
      const rest = 1 - (minute % MINUTEN_PRO_TAG) / MINUTEN_PRO_TAG;
      const weggeworfen = -(s.heute.buch[id]?.['weggeworfen::'] ?? 0) - (s.berichte.at(-1)?.buch[id]?.['weggeworfen::'] ?? 0) * rest;
      weg += (letzte24h(s, minute, 'gegessen', id) + letzte24h(s, minute, 'verdorben', id) + weggeworfen) * fuellt;
      return { id, menge: menge(s, id), fuellt: menge(s, id) * fuellt, mengeAenderung: plus, fuelltAenderung: plus * fuellt };
    });
  const vorrat = posten.reduce((n, p) => n + p.fuellt, 0);
  const jeTag = art === 'nahrung' ? regeln.bedarf.nahrungProTag : regeln.bedarf.wasserProTag * jahreszeitregeln(minute, inhalte).wasserbedarf;
  const bedarfProTag = s.personen.reduce((n, p) => n + (p.ausfallBis === null ? p.verbrauch * jeTag : 0), 0);
  const gewinn = Math.max(0, posten.reduce((n, p) => n + p.fuelltAenderung, 0) + weg);
  return { posten, gewinn, verbrauch: weg, vorrat, bedarfProTag, tage: bedarfProTag > 0 ? vorrat / bedarfProTag : Infinity };
}
